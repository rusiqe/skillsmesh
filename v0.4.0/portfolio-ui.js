import {recordOperation,renderOperations} from "./operations.js";
import {PORTFOLIO_SAMPLE,PATCH_SAMPLE,parsePortfolio,auditPortfolio,planPortfolio,planBulkDns,integrations} from "./portfolio.js";
import {SAMPLE_BEFORE,SAMPLE_AFTER} from "./dns.js";
const $=s=>document.querySelector(s),el=(tag,text,cls)=>{let n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const pretty=v=>JSON.stringify(v,null,2);let report;
const root=$("#portfolio-results");
function box(title,cls){const node=el("div",undefined,"report-card");node.append(el("h3",title,cls));root.append(node);return node}
function reset(){report=null;$("#portfolio-export").disabled=true;root.replaceChildren(el("p","No report selected. Run an audit or preview a change set.","empty-state"))}
function show(fn){reset();root.replaceChildren();try{report=fn();$("#portfolio-export").disabled=false}catch(err){box(err.message,"fail")}}
function sample(){$("#portfolio-origin").textContent="· Example inventory";$("#portfolio-inventory").value=pretty(PORTFOLIO_SAMPLE);$("#portfolio-patches").value=pretty(PATCH_SAMPLE);$("#bulk-zone-input").value=pretty([{zone:"example.test",source:"manual",account:"demo",before:SAMPLE_BEFORE,after:SAMPLE_AFTER}]);reset()}
const display={namecheap:"Namecheap",cloudflare:"Cloudflare",sedo:"Sedo",manual:"Manual"};
let page=0,sort="domain",direction=1;const pageSize=25;
function renderGrid(){renderOperations();
 const body=$("#portfolio-rows"),count=$("#portfolio-count");body.replaceChildren();
 let rows;
 try{rows=parsePortfolio($("#portfolio-inventory").value)}catch(err){const tr=el("tr"),td=el("td",err.message,"fail");td.colSpan=7;tr.append(td);body.append(tr);count.textContent="Invalid inventory";renderOperations();$("#portfolio-prev").disabled=$("#portfolio-next").disabled=true;return}
 const q=$("#portfolio-filter").value.trim().toLowerCase(),provider=$("#source-filter").value;
 const filtered=rows.filter(r=>(!provider||r.source===provider)&&(!q||[r.domain,r.account,r.source].some(x=>x.toLowerCase().includes(q))));
 filtered.sort((a,b)=>{let x=a[sort],y=b[sort];if(x===undefined)return y===undefined?0:1;if(y===undefined)return -1;return direction*(typeof x==="number"?x-y:String(x).localeCompare(String(y)))});
 page=Math.min(page,Math.max(0,Math.ceil(filtered.length/pageSize)-1));
 const yesNo=(val,on,off)=>val===undefined?"—":val?on:off;
 for(const r of filtered.slice(page*pageSize,(page+1)*pageSize)){const tr=el("tr");const money=r.price===undefined?"—":(r.currency?r.currency+" ":"")+r.price.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});for(const [v,cls] of [[r.domain,"domain-cell"],[display[r.source]||r.source],[r.account],[r.expires||"—"],[yesNo(r.autoRenew,"Enabled","Off"),r.autoRenew===false?"warn":""],[yesNo(r.listed,"Listed","Not listed"),r.listed===true?"pass":""],[money,"numeric"]])tr.append(el("td",v,cls));body.append(tr)}
 if(!filtered.length){const tr=el("tr"),td=el("td","No matching records","empty-state");td.colSpan=7;tr.append(td);body.append(tr)}
 count.textContent=filtered.length?((page*pageSize+1)+"–"+Math.min((page+1)*pageSize,filtered.length)+" of "+filtered.length+" records"):"0 records";
 $("#portfolio-prev").disabled=page===0;$("#portfolio-next").disabled=(page+1)*pageSize>=filtered.length;
 for(const b of document.querySelectorAll("[data-sort]")){const active=b.dataset.sort===sort;b.closest("th").setAttribute("aria-sort",active?(direction===1?"ascending":"descending"):"none");b.querySelector("span").textContent=active?(direction===1?"↑":"↓"):"↕"}
}
for(const i of integrations){const tr=el("tr");tr.append(el("td",i.name,"domain-cell"),el("td",i.role),el("td",i.status,i.status==="Planned"?"muted":"pass"),el("td",i.abilities.join(" · ")));const td=el("td");if(i.docs){const a=el("a","API docs ↗");a.href=i.docs;a.target="_blank";a.rel="noopener noreferrer";td.append(a)}else td.textContent="—";tr.append(td);$("#integration-cards").append(tr)}
$("#portfolio-example").onclick=()=>{sample();page=0;renderGrid()};sample();renderGrid();
for(const id of ["#portfolio-inventory","#portfolio-patches","#bulk-zone-input"])$(id).addEventListener("input",()=>{reset();if(id==="#portfolio-inventory"){$("#portfolio-origin").textContent="· Edited inventory";page=0;renderGrid()}});
$("#portfolio-file").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;reset();if(f.size>4000000){box("Import exceeds 4 MB","fail");return}$("#portfolio-inventory").value=await f.text();$("#portfolio-origin").textContent="· Imported inventory";page=0;renderGrid()});
$("#portfolio-filter").oninput=$("#source-filter").onchange=()=>{page=0;renderGrid()};
$("#portfolio-prev").onclick=()=>{page--;renderGrid()};$("#portfolio-next").onclick=()=>{page++;renderGrid()};
for(const b of document.querySelectorAll("[data-sort]"))b.onclick=()=>{if(sort===b.dataset.sort)direction*=-1;else{sort=b.dataset.sort;direction=1}page=0;renderGrid()};
function reportTable(headers,rows){
 const wrap=el("div",undefined,"grid-scroll report-grid"),table=el("table",undefined,"data-grid"),thead=el("thead"),tr=el("tr");
 for(const h of headers)tr.append(el("th",h));thead.append(tr);table.append(thead);const body=el("tbody");
 for(const row of rows){const r=el("tr");for(const value of row){const cell=el("td",typeof value==="string"?value:JSON.stringify(value));r.append(cell)}body.append(r)}
 table.append(body);wrap.append(table);root.append(wrap)
}
$("#portfolio-audit").onclick=()=>show(()=>{const r=auditPortfolio($("#portfolio-inventory").value);const b=box(r.domains+" domains · "+r.rows+" source records · "+r.issues.length+" issues");b.append(el("p",Object.entries(r.bySource).map(([k,v])=>k+": "+v).join(" · ")));recordOperation({workflow:"Portfolio audit",target:r.domains+" domains",status:r.issues.length?"REVIEW_REQUIRED":"NO_ISSUES",summary:r.issues.length+" issues",page:"portfolio",origin:$("#portfolio-origin").textContent});if(r.issues.length)reportTable(["Domain","Provider","Issue","Severity","Days"],r.issues.map(i=>[i.domain,display[i.source]||i.source,i.code,i.severity,i.days===undefined?"—":String(i.days)]));return r});
$("#portfolio-plan").onclick=()=>show(()=>{const r=planPortfolio($("#portfolio-inventory").value,$("#portfolio-patches").value);box(r.status+" · "+r.operations.length+" proposed operations · "+r.blocked.length+" blocked",r.blocked.length?"fail":"pass").append(el("p",r.scope));recordOperation({workflow:"Portfolio change plan",target:r.targetCount+" targets",status:r.status,summary:r.operations.length+" operations · "+r.blocked.length+" blocked",page:"portfolio",origin:$("#portfolio-origin").textContent});if(r.blocked.length)reportTable(["Domain","Provider / account","Blocking reason"],r.blocked.map(b=>[b.target.domain,b.target.source+" / "+b.target.account,b.reason]));if(r.operations.length)reportTable(["Domain","Provider / account","Before","After","Inverse"],r.operations.map(o=>[o.target.domain,o.target.source+" / "+o.target.account,o.before,o.after,o.rollback.set]));return r});
$("#bulk-dns-plan").onclick=()=>show(()=>{const r=planBulkDns($("#bulk-zone-input").value);box(r.status+" · "+r.zones.length+" zones",r.status==="BLOCKED"?"fail":"pass").append(el("p",r.scope));recordOperation({workflow:"Multi-zone DNS plan",target:r.zones.length+" zones",status:r.status,summary:r.zones.reduce((sum,z)=>sum+z.plan.changes.length,0)+" RRsets",page:"portfolio",origin:"Local zone targets"});for(const z of r.zones)box(z.target.domain+" · "+z.plan.status).append(el("pre",pretty({changes:z.plan.changes,issues:z.plan.proposed.issues,rollback:z.plan.rollback})));return r});
$("#portfolio-export").onclick=()=>{if(!report)return;const u=URL.createObjectURL(new Blob([pretty(report)],{type:"application/json"})),a=el("a");a.href=u;a.download="skillmesh-portfolio-review.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
