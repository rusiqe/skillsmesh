import {hostname,ipv4,ipv6,rdata,ttl,recommendedTTL} from "./dns.js";
// SkillMesh: immutable skill versions, executable capabilities and inherited evidence.
export const capabilities = Object.freeze({
  syntax:{name:"Record syntax",description:"Validate DNS record type and hostname."},
  ipv4:{name:"IPv4 address",description:"Validate IPv4 A record values."},
  provider:{name:"Provider coverage",description:"Check supported provider labels."},
  dnssec:{name:"DNSSEC policy",description:"Check declared DNSSEC status in sample records (not cryptographic proof)."},
  ipv6:{name:"IPv6 address",description:"Validate AAAA values including compressed IPv6."},
  rdata:{name:"Record data",description:"Validate supported record-type data including MX, SRV and CAA."},
  ttl:{name:"TTL validity",description:"Check DNS TTL integer bounds."},
  ttlPolicy:{name:"TTL operational policy",description:"Flag TTLs outside 300–86400 seconds; configurable in a future release."}
});
const fixtures = Object.freeze([
  {id:"syntax-valid",cap:"syntax",record:{name:"api.example.test",type:"A",value:"192.0.2.1"},expected:true},
  {id:"syntax-invalid",cap:"syntax",record:{name:"bad name!",type:"A",value:"192.0.2.1"},expected:false},
  {id:"ipv4-valid",cap:"ipv4",record:{type:"A",value:"192.0.2.1"},expected:true},
  {id:"ipv4-invalid",cap:"ipv4",record:{type:"A",value:"999.2.3.4"},expected:false},
  {id:"provider-valid",cap:"provider",record:{provider:"Cloudflare"},expected:true},
  {id:"provider-invalid",cap:"provider",record:{provider:"Unknown"},expected:false},
  {id:"dnssec-valid",cap:"dnssec",record:{dnssec:"enabled"},expected:true},
  {id:"dnssec-invalid",cap:"dnssec",record:{dnssec:"disabled"},expected:false},
  {id:"ipv6-valid",cap:"ipv6",record:{type:"AAAA",value:"2001:db8::1"},expected:true},
  {id:"ipv6-invalid",cap:"ipv6",record:{type:"AAAA",value:"2001::db8::1"},expected:false},
  {id:"rdata-mx-valid",cap:"rdata",record:{type:"MX",value:"10 mail.example.test."},expected:true},
  {id:"rdata-mx-invalid",cap:"rdata",record:{type:"MX",value:"99999 mail.example.test"},expected:false},
  {id:"rdata-srv-valid",cap:"rdata",record:{type:"SRV",value:"0 5 443 api.example.test."},expected:true},
  {id:"rdata-caa-invalid",cap:"rdata",record:{type:"CAA",value:"999 issue \"example.test\""},expected:false},
  {id:"ttl-valid",cap:"ttl",record:{ttl:3600},expected:true},
  {id:"ttl-invalid",cap:"ttl",record:{ttl:-1},expected:false},
  {id:"ttl-policy-valid",cap:"ttlPolicy",record:{ttl:300},expected:true},
  {id:"ttl-policy-warning",cap:"ttlPolicy",record:{ttl:60},expected:false}
]);
export const seed = [
  {id:"dns-validator@1",name:"DNS Validator",version:"1.0.0",origin:"dns-validator@1",parents:[],caps:["syntax","ipv4"],summary:"Validate hostname syntax and IPv4 records before deployment.",context:"Infrastructure engineers need to catch invalid DNS records early.",tags:["DNS","Validation","Infrastructure"],author:"SkillMesh demo",created:"2026-12-22"},
  {id:"dns-provider@2",name:"Multi-provider DNS",version:"2.0.0",origin:"dns-validator@1",parents:["dns-validator@1"],caps:["syntax","ipv4","provider"],summary:"Extend baseline validation with provider coverage for Cloudflare and Namecheap.",context:"Avoid maintaining separate validation pipelines for each provider.",tags:["DNS","Cloudflare","Namecheap"],author:"SkillMesh demo",created:"2026-12-22"},
  {id:"dnssec-policy@2",name:"DNSSEC Policy",version:"2.0.0",origin:"dns-validator@1",parents:["dns-validator@1"],caps:["syntax","ipv4","dnssec"],summary:"Extend the validator with declared DNSSEC policy checks.",context:"Audit DNSSEC configuration status in inventory records.",tags:["DNS","Security","DNSSEC"],author:"SkillMesh demo",created:"2026-12-22"}
];
const addSeed=(id,name,parents,caps,summary,tags)=>({id,name,version:id.endsWith("@4")?"4.0.0":id.endsWith("@3")?"3.0.0":"2.0.0",origin:"dns-validator@1",parents,caps,summary,context:summary,tags,author:"SkillMesh",created:"2026-12-22"});
seed.push(
 addSeed("dns-dualstack@2","Dual-stack Validator",["dns-validator@1"],["syntax","ipv4","ipv6"],"Validate IPv4 and IPv6 records before dual-stack rollout.",["DNS","AAAA","IPv6"]),
 addSeed("dns-rdata@3","Record Data Linter",["dns-dualstack@2"],["syntax","ipv4","ipv6","rdata"],"Check supported MX, CAA, TXT, SRV and address record data.",["DNS","MX","CAA","SRV","TXT"]),
 addSeed("dns-ttl@2","TTL Policy",["dns-validator@1"],["syntax","ipv4","ttl","ttlPolicy"],"Check TTL bounds and operational cache policy before migrations.",["DNS","TTL","Migration"]),
 addSeed("dns-preflight@4","Change Preflight",["dns-rdata@3","dns-ttl@2"],["syntax","ipv4","ipv6","rdata","ttl","ttlPolicy"],"Compose record data and TTL checks for safe change review.",["DNS","preflight","migration","change review"])
);
export const exampleRecords=[
  {name:"api.example.test",type:"A",value:"192.0.2.22",provider:"Cloudflare",dnssec:"enabled",ttl:3600},
  {name:"mail.example.test",type:"A",value:"198.51.100.8",provider:"Namecheap",dnssec:"disabled",ttl:300},
  {name:"bad name!",type:"A",value:"999.1.2.3",provider:"Unknown",dnssec:"unknown",ttl:-1}
];
export function check(cap, r) {
  switch(cap) {
    case "syntax":return hostname(r.name,{owner:true}) && ["A","AAAA","CNAME","TXT","MX","NS","CAA","SRV","PTR"].includes(r.type);
    case "ipv4":return r.type!=="A" || ipv4(r.value);
    case "ipv6":return r.type!=="AAAA" || ipv6(r.value);
    case "rdata":return rdata(r);
    case "ttl":return ttl(r);
    case "ttlPolicy":return recommendedTTL(r);
    case "provider":return ["Cloudflare","Namecheap"].includes(r.provider);
    case "dnssec":return r.dnssec==="enabled";
    default:throw Error("Unknown capability");
  }
}
export function ancestors(nodes,id){
  const map=new Map(nodes.map(n=>[n.id,n])),seen=new Set(),active=new Set(),out=[];
  function walk(key){if(active.has(key))throw Error("Lineage cycle");if(seen.has(key))return;const n=map.get(key);if(!n)throw Error("Unknown parent "+key);active.add(key);for(const parent of n.parents)walk(parent);active.delete(key);seen.add(key);out.push(n)}
  walk(id);return out;
}
export function validateGraph(nodes){
  if(!Array.isArray(nodes)||nodes.length>100)throw Error("Invalid registry");
  if(new Set(nodes.map(n=>n.id)).size!==nodes.length)throw Error("Duplicate version ID");
  for(const n of nodes){if(typeof n.id!=="string"||typeof n.name!=="string"||!Array.isArray(n.parents)||!Array.isArray(n.caps)||!n.caps.length||n.caps.some(c=>!Object.hasOwn(capabilities,c)))throw Error("Invalid version");
    const lineage=ancestors(nodes,n.id);if(!lineage.some(a=>a.id===n.origin&&a.parents.length===0))throw Error("Invalid origin");
    for(const a of lineage.slice(0,-1)){if(a.caps.some(c=>!n.caps.includes(c)))throw Error("Inherited capability omitted")}
  }
  return true;
}
export function evolve(nodes,{name,parentIds,context,extraCaps=[]},id){
  if(typeof name!=="string"||!name.trim()||name.trim().length>80)throw Error("Enter a skill name, up to 80 characters");
  if(typeof context!=="string"||!context.trim()||context.length>600)throw Error("Enter the specific use case, up to 600 characters");
  if(!Array.isArray(parentIds)||!parentIds.length||parentIds.length>3||new Set(parentIds).size!==parentIds.length)throw Error("Select one to three distinct parents");
  const parents=parentIds.map(p=>nodes.find(n=>n.id===p));if(parents.some(p=>!p))throw Error("Unknown parent");
  if(new Set(parents.map(p=>p.origin)).size!==1)throw Error("MVP only merges within a single skill family");
  if(!Array.isArray(extraCaps)||extraCaps.some(c=>!Object.hasOwn(capabilities,c)))throw Error("Unknown capability");
  const caps=[...new Set([...parents.flatMap(p=>p.caps),...extraCaps])];
  if(parents.some(p=>p.caps.length===caps.length))throw Error("Add a new capability or compose complementary versions");
  const version=Math.max(...parents.map(p=>Number(p.version.split(".")[0])))+1;
  const node={id:id||"skill-"+crypto.randomUUID(),name:name.trim(),version:version+".0.0",origin:parents[0].origin,parents:[...parentIds],caps,summary:context.trim(),context:context.trim(),tags:["DNS","Evolution"],author:"Local contributor",created:new Date().toISOString().slice(0,10)};
  validateGraph([...nodes,node]);return node;
}
export function verify(nodes,id){
  const chain=ancestors(nodes,id),node=chain.at(-1),inherited=new Set(chain.slice(0,-1).flatMap(n=>n.caps));
  const tests=fixtures.filter(t=>node.caps.includes(t.cap)).map(t=>({id:t.id,cap:t.cap,inherited:inherited.has(t.cap),expected:t.expected,actual:check(t.cap,t.record),ok:check(t.cap,t.record)===t.expected}));
  return {versionId:id,scope:"Synthetic behaviour fixtures; not security certification",passed:tests.filter(t=>t.ok).length,total:tests.length,tests,checkedAt:new Date().toISOString()};
}
export function execute(nodes,id,records=exampleRecords){
  const n=nodes.find(x=>x.id===id);if(!n)throw Error("Unknown skill");
  if(!Array.isArray(records)||records.length>250)throw Error("At most 250 records");
  return records.map(r=>({name:r.name,checks:n.caps.map(cap=>({cap,ok:check(cap,r)}))}));
}
export function search(nodes,query){
  const words=[...new Set(String(query).toLowerCase().match(/[a-z0-9]+/g)||[])].filter(w=>!["a","the","i","to","and","for","of","with","across","need","want","check","audit","an","my"].includes(w));
  const rank=n=>words.filter(w=>([n.name,n.summary,n.context,...n.tags,...n.caps].join(" ").toLowerCase()).includes(w)).length;
  return nodes.map(n=>({...n,match:rank(n)})).filter(n=>!words.length||n.match>0).sort((a,b)=>b.match-a.match||b.caps.length-a.caps.length);
}
