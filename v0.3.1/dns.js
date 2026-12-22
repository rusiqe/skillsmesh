// Deterministic DNS inventory checks. No provider credentials or write operations.
export const TYPES=["A","AAAA","CNAME","TXT","MX","NS","CAA","SRV","PTR"];
const label=/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
export const normalizeName=s=>String(s).trim().replace(/\.$/,"").toLowerCase();
export function hostname(s,{owner=false}={}){
 if(typeof s!=="string"||s!==s.trim())return false;
 const n=normalizeName(s);
 return n.length>0&&n.length<=253&&n.split(".").every((l,i)=>label.test(l)||(owner&&((i===0&&l==="*")||/^_[a-z0-9](?:[a-z0-9-]{0,60}[a-z0-9])?$/i.test(l))));
}
export const ipv4=s=>typeof s==="string"&&/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(s)&&s.split(".").every(n=>+n<=255);
export function ipv6(s){
 if(typeof s!=="string"||!/^[0-9a-f:.]+$/i.test(s)||!s.includes(":"))return false;
 let v=s;
 if(v.includes(".")){const i=v.lastIndexOf(":");if(!ipv4(v.slice(i+1)))return false;v=v.slice(0,i+1)+"0:0";}
 if(v.includes("::")){if(v.indexOf("::")!==v.lastIndexOf("::"))return false;const [a,b]=v.split("::"),parts=[...(a?a.split(":"):[]),...(b?b.split(":"):[])];return parts.length<8&&parts.every(x=>/^[0-9a-f]{1,4}$/i.test(x));}
 const parts=v.split(":");return parts.length===8&&parts.every(x=>/^[0-9a-f]{1,4}$/i.test(x));
}
const uint=(s,max)=>/^\d+$/.test(s)&&Number(s)<=max;
export function rdata(r){
 if(typeof r.value!=="string"||!r.value.length)return false;
 const v=r.value, p=v.trim().split(/\s+/);
 switch(r.type){
 case "A":return ipv4(v);
 case "AAAA":return ipv6(v);
 case "CNAME":case "NS":case "PTR":return hostname(v);
 case "MX":return p.length===2&&uint(p[0],65535)&&(hostname(p[1])||(p[0]==="0"&&p[1]==="."));
 case "SRV":return p.length===4&&p.slice(0,3).every(n=>uint(n,65535))&&(hostname(p[3])||p[3]===".");
 case "CAA":return /^\d{1,3}\s+[a-z0-9]+\s+"[^"\r\n]+"$/i.test(v)&&uint(p[0],255);
 case "TXT":return !/[\r\n\0]/.test(v)&&new TextEncoder().encode(v).length<=255;
 default:return false;
 }
}
export const ttl=r=>Number.isInteger(r.ttl)&&r.ttl>=0&&r.ttl<=2147483647;
export const recommendedTTL=r=>ttl(r)&&r.ttl>=300&&r.ttl<=86400;
export function parseInventory(raw){
 if(typeof raw==="string"&&raw.length>200000)throw Error("Inventory exceeds 200 KB");
 let records=typeof raw==="string"?JSON.parse(raw):raw;
 if(!Array.isArray(records)||records.length>250)throw Error("Expected an array of up to 250 records");
 return records.map((r,i)=>{
  if(!r||typeof r!=="object"||Array.isArray(r)||typeof r.name!=="string"||typeof r.type!=="string"||typeof r.value!=="string")throw Error("Record "+(i+1)+" requires string name, type and value");
  if(r.name.length>254||r.value.length>4096)throw Error("Record "+(i+1)+" exceeds size limits");
  return {name:r.name,type:r.type.toUpperCase(),value:r.value,ttl:r.ttl,...(typeof r.provider==="string"?{provider:r.provider}:{}),...(typeof r.dnssec==="string"?{dnssec:r.dnssec}:{})};
 });
}
const key=r=>normalizeName(r.name)+"|"+r.type;
export const canonicalValue=r=>{
 if(["CNAME","NS","PTR"].includes(r.type))return normalizeName(r.value);
 if(["MX","SRV"].includes(r.type)){const p=r.value.trim().split(/\s+/);p[p.length-1]=p.at(-1)==="."?".":normalizeName(p.at(-1));return p.join(" ");}
 if(r.type==="AAAA"&&ipv6(r.value)){let v=r.value.toLowerCase();if(v.includes(".")){const i=v.lastIndexOf(":"),a=v.slice(i+1).split(".").map(Number);v=v.slice(0,i+1)+(a[0]*256+a[1]).toString(16)+":"+(a[2]*256+a[3]).toString(16)}const halves=v.split("::"),left=halves[0]?halves[0].split(":"):[],right=halves[1]?halves[1].split(":"):[];return [...left,...(halves.length===2?Array(8-left.length-right.length).fill("0"):[]),...right].map(n=>parseInt(n,16).toString(16)).join(":");}
 return r.value;
};
export function audit(raw,zone){
 const records=parseInventory(raw),issues=[],owners=new Map(),sets=new Map();
 if(!hostname(zone))throw Error("Enter a valid ASCII zone (e.g. example.test)");
 zone=normalizeName(zone);
 const add=(severity,code,owner,message)=>issues.push({severity,code,owner,message});
 for(const r of records){
  const n=normalizeName(r.name);
  if(!hostname(r.name,{owner:true}))add("error","OWNER",r.name,"Invalid ASCII record owner");
  if(n!==zone&&!n.endsWith("."+zone))add("error","OUTSIDE_ZONE",r.name,"Owner is outside the selected zone");
  if(!rdata(r))add("error","RDATA",r.name,"Invalid or unsupported "+r.type+" data");
  if(!ttl(r))add("error","TTL",r.name,"TTL must be an integer from 0 to 2147483647");
  else if(!recommendedTTL(r))add("warning","TTL_POLICY",r.name,"Outside demo operational policy (300–86400 seconds)");
  if(!owners.has(n))owners.set(n,[]);owners.get(n).push(r);
  if(!sets.has(key(r)))sets.set(key(r),[]);sets.get(key(r)).push(r);
 }
 for(const [owner,rs] of owners){
  const aliases=rs.filter(r=>r.type==="CNAME");
  if(aliases.length&&rs.some(r=>r.type!=="CNAME"))add("error","CNAME_CONFLICT",owner,"CNAME coexists with other supported data");
  if(aliases.length>1&&new Set(aliases.map(canonicalValue)).size>1)add("error","CNAME_MULTIPLE",owner,"CNAME has multiple targets");
  if(aliases.length&&owner===zone)add("error","APEX_CNAME",owner,"A zone apex cannot use a standard CNAME");
  for(const r of aliases){let seen=new Set([owner]),target=canonicalValue(r);while(owners.has(target)){if(seen.has(target)){add("error","CNAME_LOOP",owner,"CNAME cycle within this inventory");break}seen.add(target);const next=owners.get(target).find(x=>x.type==="CNAME");if(!next)break;target=canonicalValue(next)}}
 }
 for(const [k,rs] of sets){
  if(new Set(rs.map(r=>r.ttl)).size>1)add("error","RRSET_TTL",rs[0].name,"Records in the same RRset have inconsistent TTLs");
  if(new Set(rs.map(canonicalValue)).size<rs.length)add("warning","DUPLICATE",rs[0].name,"Duplicate record in "+k);
  if(rs[0].type==="MX"&&rs.some(r=>r.value.trim()==="0 .")&&rs.length>1)add("error","NULL_MX",rs[0].name,"Null MX must not coexist with other MX records");
 }
 return {zone,records:records.length,errors:issues.filter(i=>i.severity==="error").length,warnings:issues.filter(i=>i.severity==="warning").length,issues};
}
function rrsets(records){
 const m=new Map();for(const r of records){const k=key(r);if(!m.has(k))m.set(k,[]);m.get(k).push({name:normalizeName(r.name),type:r.type,value:canonicalValue(r),ttl:r.ttl});}
 for(const [k,rs] of m)m.set(k,rs.sort((a,b)=>a.value.localeCompare(b.value)||a.ttl-b.ttl));return m;
}
export function planChange(before,after,zone){
 const a=parseInventory(before),b=parseInventory(after),baseline=audit(a,zone),proposed=audit(b,zone);
 const old=rrsets(a),next=rrsets(b),changes=[];
 for(const k of [...new Set([...old.keys(),...next.keys()])].sort()){
  const from=old.get(k)||[],to=next.get(k)||[];
  if(JSON.stringify(from)===JSON.stringify(to))continue;
  const type=!from.length?"ADD":!to.length?"DELETE":"REPLACE";
  changes.push({rrset:k,type,before:from,after:to,risk:type==="DELETE"||["MX","NS","CNAME"].includes((from[0]||to[0]).type)?"review":"normal"});
 }
 return {zone:proposed.zone,baseline,proposed,status:baseline.errors||proposed.errors?"BLOCKED":changes.length?"REVIEW":"NO_CHANGE",changes,rollback:changes.slice().reverse().map(c=>({rrset:c.rrset,type:c.type==="ADD"?"DELETE":c.type==="DELETE"?"ADD":"REPLACE",before:c.after,after:c.before})),scope:"Inventory-only plan; no provider write, propagation or rollback guarantee. Provider and DNSSEC inventory metadata are excluded from wire-record diffs."};
}
export const SAMPLE_BEFORE=[{name:"example.test",type:"A",value:"192.0.2.10",ttl:3600},{name:"www.example.test",type:"CNAME",value:"example.test.",ttl:3600},{name:"example.test",type:"MX",value:"10 mail.example.test.",ttl:3600},{name:"mail.example.test",type:"A",value:"192.0.2.20",ttl:3600}];
export const SAMPLE_AFTER=[{...SAMPLE_BEFORE[0],value:"192.0.2.11",ttl:300},...SAMPLE_BEFORE.slice(1),{name:"api.example.test",type:"AAAA",value:"2001:db8::10",ttl:300}];
