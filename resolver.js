import {hostname,normalizeName,TYPES,canonicalValue} from "./dns.js";
const endpoints=[["Google","https://dns.google/resolve"],["Cloudflare","https://cloudflare-dns.com/dns-query"]];
export const normalizeResponse=(data)=>{
 if(!Number.isInteger(data.Status))throw Error("Unexpected resolver response");
 const answers=(Array.isArray(data.Answer)?data.Answer:[]).slice(0,250).map(a=>({name:String(a.name),type:a.type,ttl:a.TTL,data:String(a.data)}));
 return {status:data.Status,authenticated:data.AD===true,truncated:data.TC===true,answers};
};
export function compareResponses(results){
 if(results.some(r=>r.error||r.truncated))return "INCONCLUSIVE";
 const names={1:"A",28:"AAAA",5:"CNAME",16:"TXT",15:"MX",2:"NS",257:"CAA",33:"SRV",12:"PTR"};
 // Signatures may legitimately differ between validating resolvers; compare the data RRsets.
 const signature=r=>JSON.stringify([r.status,[...new Set(r.answers.filter(a=>a.type!==46).map(a=>JSON.stringify([normalizeName(a.name),a.type,canonicalValue({type:names[a.type],value:a.data})])))].sort()]);
 return signature(results[0])===signature(results[1])?"MATCH":"DIFFER";
}
export async function resolvePublic(name,type,fetcher=fetch){
 if(!hostname(name,{owner:true})||name.includes("*")||!TYPES.includes(type))throw Error("Enter a public ASCII DNS owner and supported record type");
 const results=await Promise.all(endpoints.map(async ([resolver,endpoint])=>{
  const url=new URL(endpoint);url.searchParams.set("name",normalizeName(name));url.searchParams.set("type",type);url.searchParams.set("do","true");if(resolver==="Google")url.searchParams.set("edns_client_subnet","0.0.0.0/0");
  try{const response=await fetcher(url,{headers:{Accept:"application/dns-json"},signal:AbortSignal.timeout(10000),credentials:"omit",referrerPolicy:"no-referrer"});if(!response.ok)throw Error("HTTP "+response.status);return {resolver,...normalizeResponse(await response.json())};}
  catch(e){return {resolver,error:e.name==="TimeoutError"?"Request timed out":String(e.message).slice(0,200)}}
 }));
 return {name:normalizeName(name),type,results,comparison:compareResponses(results),checkedAt:new Date().toISOString(),scope:"Public recursive resolver snapshots; compares data RRsets, ignoring TTL, answer order and RRSIG; disagreement can be normal; AD is resolver-reported, not local validation."};
}
