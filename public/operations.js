// Session-only metadata. Reports remain in their originating tools until exported.
import {auditPortfolio} from "./portfolio.js";
const $=s=>document.querySelector(s),el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n};
const history=[];
export function recordOperation({workflow,target,status,summary,page,origin}){
 history.unshift({workflow,target,status,summary,page,origin,time:new Date().toISOString()});
 if(history.length>50)history.pop();
 renderOperations();
}
export function renderOperations(){
 const rows=$("#operation-history");if(!rows)return;
 try{
  const a=auditPortfolio($("#portfolio-inventory").value);
  $("#overview-domains").textContent=a.domains;$("#overview-records").textContent=a.rows;
  $("#overview-issues").textContent=a.issues.length;$("#overview-issues").className=a.issues.length?"warn":"";
  $("#overview-origin").textContent=$("#portfolio-origin").textContent.replace(/^·\s*/,"");
 }catch{
  for(const id of ["#overview-domains","#overview-records","#overview-issues"])$(id).textContent="—";
  $("#overview-origin").textContent="Invalid inventory";
 }
 $("#overview-reviews").textContent=history.length;
 rows.replaceChildren();
 for(const h of history){const tr=el("tr"),link=el("a",h.workflow);link.href="#"+h.page;
  const td=el("td");td.append(link);tr.append(el("td",new Date(h.time).toLocaleTimeString()),td,el("td",h.target),el("td",h.status,h.status==="BLOCKED"?"fail":h.status==="NO_CHANGE"?"pass":"warn"),el("td",h.summary),el("td",h.origin||"Local input"));rows.append(tr)}
 $("#operation-empty").hidden=history.length>0;
}
document.querySelector("#clear-history").onclick=()=>{history.length=0;renderOperations()};
window.addEventListener("hashchange",renderOperations);
window.addEventListener("portfolio-updated",renderOperations);
