import {hostname,normalizeName,planChange} from "./dns.js";
const SOURCES=["namecheap","cloudflare","sedo","manual"];
export const integrations=[
 {id:"namecheap",name:"Namecheap",role:"Registrar",status:"Local API adapter",abilities:["Import registered domains","Expiry, lock and renewal inventory"],docs:"https://www.namecheap.com/support/api/methods/domains/get-list/"},
 {id:"cloudflare",name:"Cloudflare",role:"DNS provider",status:"Local API adapter",abilities:["Import zones","Read DNS record inventories"],docs:"https://developers.cloudflare.com/api/zones/methods/list/"},
 {id:"sedo",name:"Sedo",role:"Marketplace",status:"Local API adapter",abilities:["Import listings and asking prices"],docs:"https://api.sedo.com/apidocs/v1/Basic/functions/sedoapi_DomainList.html"},
 {id:"manual",name:"CSV / JSON",role:"Any provider",status:"Local import",abilities:["Normalize snapshots","Preview bulk updates"]},
 {id:"mcp",name:"MCP",role:"Developer tools",status:"Local stdio tools",abilities:["Audit portfolios","Preview bulk plans","DNS checks"]},
 {id:"afternic",name:"Afternic / GoDaddy",role:"Marketplace",status:"Planned",abilities:["Listing sync pending API access verification"]},
 {id:"dynadot",name:"Dynadot",role:"Registrar / marketplace",status:"Planned",abilities:["Portfolio sync pending API access verification"]}
];
const date=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const domain=s=>{if(!hostname(s)||!normalizeName(s).includes("."))throw Error("Invalid ASCII domain");return normalizeName(s)};
const alias=s=>{if(typeof s!=="string"||!/^[a-zA-Z0-9_-]{1,60}$/.test(s))throw Error("Invalid account alias");return s};
const bool=v=>{if(typeof v!=="boolean")throw Error("Expected boolean");return v};
const price=v=>{if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>1000000000||Math.abs(v*100-Math.round(v*100))>0.00001)throw Error("Price must be a nonnegative amount with at most two decimals");return v};
const currency=v=>{if(!["USD","EUR","GBP"].includes(v))throw Error("Currency must be USD, EUR or GBP");return v};
const ns=v=>{if(!Array.isArray(v)||v.length<2||v.length>13)throw Error("Provide 2–13 nameservers");const a=[...new Set(v.map(domain))].sort();if(a.length!==v.length)throw Error("Duplicate nameservers");return a};
const fields={expires:v=>{if(!date(v))throw Error("Invalid expiry date");return v},autoRenew:bool,locked:bool,nameservers:ns,listed:bool,price,currency,zoneId:v=>{if(typeof v!=="string"||!/^[a-f0-9]{32}$/i.test(v))throw Error("Invalid zone ID");return v}};
const allowed={namecheap:["autoRenew","nameservers"],cloudflare:[],sedo:["listed","price","currency"],manual:["autoRenew","nameservers","listed","price","currency"]};
const key=r=>[r.domain,r.source,r.account].join("|");
function object(v){return v&&typeof v==="object"&&!Array.isArray(v)}
function json(raw){if(typeof raw==="string"){if(raw.length>4_000_000)throw Error("Input exceeds 4 MB");return JSON.parse(raw)}return raw}
export function csvRows(raw){
 if(raw.length>4_000_000)throw Error("Input exceeds 4 MB");
 let rows=[],row=[],cell="",quoted=false,closed=false;
 for(let i=0;i<raw.length;i++){const c=raw[i];if(quoted){if(c==='"'&&raw[i+1]==='"'){cell+='"';i++}else if(c==='"'){quoted=false;closed=true}else cell+=c;continue}
 if(closed&&![",","\r","\n"].includes(c))throw Error("Unexpected text after CSV quote");
 if(c==='"'){if(cell.length)throw Error("Invalid CSV quote");quoted=true;continue}
 if(c===","){row.push(cell);cell="";closed=false;continue}
 if(c==="\r"||c==="\n"){if(c==="\r"&&raw[i+1]==="\n")i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell="";closed=false;continue}cell+=c}
 if(quoted)throw Error("Unterminated CSV quote");row.push(cell);if(row.some(Boolean))rows.push(row);
 const headers=rows.shift()?.map(s=>s.trim());if(!headers||new Set(headers).size!==headers.length||!headers.includes("domain")||!headers.includes("source"))throw Error("CSV requires domain and source headers");
 return rows.map((r,i)=>{if(r.length!==headers.length)throw Error("CSV column mismatch at row "+(i+2));let out={};headers.forEach((h,j)=>{let v=r[j].trim();if(!v)return;if(["autoRenew","locked","listed"].includes(h)){if(!["true","false"].includes(v))throw Error("Boolean CSV value must be true or false");v=v==="true"}else if(h==="price"){v=Number(v)}else if(h==="nameservers")v=v.split(/\s*;\s*/);out[h]=v});return out})
}
export function parsePortfolio(raw){
 let rows=typeof raw==="string"&&!raw.trimStart().startsWith("[")?csvRows(raw):json(raw);
 if(!Array.isArray(rows)||rows.length>5000)throw Error("Expected up to 5,000 portfolio rows");
 let seen=new Set();return rows.map(r=>{if(!object(r)||!SOURCES.includes(r.source))throw Error("Unknown portfolio source");const normalized={domain:domain(r.domain),source:r.source,account:alias(r.account??"default")};for(const [f,v] of Object.entries(fields))if(Object.hasOwn(r,f)&&r[f]!==null)normalized[f]=v(r[f]);if(seen.has(key(normalized)))throw Error("Duplicate domain/source/account: "+key(normalized));seen.add(key(normalized));return normalized})
}
export function auditPortfolio(raw,asOf=new Date().toISOString().slice(0,10)){
 if(!date(asOf))throw Error("Invalid audit date");const rows=parsePortfolio(raw),issues=[],domains=new Set(rows.map(r=>r.domain));
 for(const r of rows){const days=r.expires===undefined?null:Math.round((Date.parse(r.expires)-Date.parse(asOf))/86400000);
 if(days!==null&&days<=30)issues.push({domain:r.domain,source:r.source,code:days<0?"EXPIRED":"RENEWAL_DUE",severity:days<0?"error":"warning",days});
 if(days!==null&&days<=30&&r.autoRenew===false)issues.push({domain:r.domain,source:r.source,code:"AUTO_RENEW_OFF",severity:"warning"});
 if(r.listed===true&&!(r.price>0&&r.currency))issues.push({domain:r.domain,source:r.source,code:"LISTING_PRICE_UNKNOWN",severity:"warning"});
 }
 return {domains:domains.size,rows:rows.length,asOf,issues,bySource:Object.fromEntries(SOURCES.map(s=>[s,rows.filter(r=>r.source===s).length]))}
}
export function planPortfolio(raw,patches){
 const rows=parsePortfolio(raw),changes=json(patches),index=new Map(rows.map(r=>[key(r),r])),ops=[],blocked=[],seen=new Set();
 if(!Array.isArray(changes)||changes.length>5000)throw Error("Expected up to 5,000 explicit target patches");
 for(const p of changes){
 if(!object(p)||!object(p.set)||!SOURCES.includes(p.source))throw Error("Each patch requires domain, source, account and set object");
 const target={domain:domain(p.domain),source:p.source,account:alias(p.account??"default")},k=key(target),old=index.get(k);
 if(seen.has(k))throw Error("Duplicate patch target "+k);seen.add(k);
 if(!old){blocked.push({target,reason:"Target not present in inventory"});continue}
 const before={},after={};
 try{for(const [f,v] of Object.entries(p.set)){if(!allowed[p.source].includes(f))throw Error("Field is not supported for this source: "+f);if(!Object.hasOwn(old,f))throw Error("Baseline missing "+f+"; refresh snapshot");const parsed=fields[f](v);if(JSON.stringify(parsed)!==JSON.stringify(old[f])){before[f]=old[f];after[f]=parsed}}
 const proposed={...old,...after};if(Object.keys(after).some(f=>["listed","price","currency"].includes(f))&&proposed.listed===true&&!(proposed.price>0&&proposed.currency))throw Error("An active listing requires explicit positive price and currency");
 if(Object.hasOwn(after,"currency")&&(!Object.hasOwn(p.set,"price")))throw Error("Currency changes require an explicit price");
 if(Object.keys(after).length)ops.push({target,before,after,risk:"operator-review",rollback:{set:before}});
 }catch(e){blocked.push({target,reason:e.message})}
 }
 return {status:blocked.length?"BLOCKED":ops.length?"REVIEW":"NO_CHANGE",targetCount:changes.length,operations:ops,blocked,scope:"Advisory only. No listing, renewal, purchase, transfer or nameserver changes are executed."};
}
export function planBulkDns(raw){
 const rows=json(raw);if(!Array.isArray(rows)||rows.length>100)throw Error("Expected up to 100 explicit DNS zone plans");let seen=new Set(),zones=[];
 for(const r of rows){if(!object(r)||!SOURCES.includes(r.source)||!Array.isArray(r.before)||!Array.isArray(r.after))throw Error("Each zone requires source, zone, before and after inventories");const target={domain:domain(r.zone),source:r.source,account:alias(r.account??"default")};if(seen.has(key(target)))throw Error("Duplicate zone target");seen.add(key(target));zones.push({target,plan:planChange(r.before,r.after,target.domain)})}
 return {status:zones.some(z=>z.plan.status==="BLOCKED")?"BLOCKED":zones.some(z=>z.plan.status==="REVIEW")?"REVIEW":"NO_CHANGE",zones,scope:"Per-zone RRset review only; provider-specific DNS execution is not implemented."}
}
export const PORTFOLIO_SAMPLE=[{domain:"atlas.example",source:"namecheap",account:"demo",expires:"2027-01-03",autoRenew:false,locked:true,nameservers:["ns1.example.net","ns2.example.net"]},{domain:"atlas.example",source:"sedo",account:"demo",listed:true,price:1500,currency:"USD"},{domain:"beacon.example",source:"sedo",account:"demo",listed:true,price:2500,currency:"USD"}];
export const PATCH_SAMPLE=[{domain:"atlas.example",source:"namecheap",account:"demo",set:{autoRenew:true}},{domain:"atlas.example",source:"sedo",account:"demo",set:{price:1750}},{domain:"beacon.example",source:"sedo",account:"demo",set:{listed:false}}];
