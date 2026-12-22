import {audit,planChange,parseInventory,SAMPLE_BEFORE,SAMPLE_AFTER,TYPES} from "./dns.js";
import {registry} from "./state.js";
import {resolvePublic} from "./resolver.js";
const $=s=>document.querySelector(s),e=(tag,text,cls)=>{let n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
let report=null;
const output=$("#lab-results");
function card(root,title,cls){let box=e("div",undefined,"report-card");box.append(e("h3",title,cls));root.append(box);return box}
function issueReport(root,r,title){
 const b=card(root,title+" · "+r.errors+" errors · "+r.warnings+" warnings",r.errors?"fail":r.warnings?"warn":"pass");
 if(!r.issues.length)b.append(e("p","No issues in supported checks."));
 for(const i of r.issues)b.append(e("p",i.severity.toUpperCase()+" · "+i.code+" · "+i.owner+" — "+i.message,i.severity==="error"?"fail":"warn"));
}
function run(fn){output.replaceChildren();report=null;$("#export-report").disabled=true;try{report=fn();$("#export-report").disabled=false}catch(err){card(output,err.message,"fail")}}
function samples(){$("#zone").value="example.test";$("#before").value=JSON.stringify(SAMPLE_BEFORE,null,2);$("#after").value=JSON.stringify(SAMPLE_AFTER,null,2);output.replaceChildren();report=null;$("#export-report").disabled=true}
function skills(){const select=$("#lab-skill"),selected=select.value||"dns-preflight@4";select.replaceChildren(...registry.nodes.map(n=>{const o=e("option",n.name+" · v"+n.version);o.value=n.id;return o}));if(registry.nodes.some(n=>n.id===selected))select.value=selected}
$("#load-example").onclick=samples;samples();skills();window.addEventListener("skillmesh-change",skills);
for(const id of ["#zone","#before","#after","#lab-skill"])$(id).addEventListener("input",()=>{report=null;$("#export-report").disabled=true;output.replaceChildren()});
$("#audit-zone").onclick=()=>run(()=>{const r=audit($("#after").value,$("#zone").value);issueReport(output,r,"Proposed inventory");return r});
$("#plan-zone").onclick=()=>run(()=>{const r=planChange($("#before").value,$("#after").value,$("#zone").value);let b=card(output,r.status+" · "+r.changes.length+" changed RRsets",r.status==="BLOCKED"?"fail":"pass");b.append(e("p",r.scope));issueReport(output,r.baseline,"Baseline");issueReport(output,r.proposed,"Proposed");
 for(const c of r.changes){const b=card(output,c.type+" · "+c.rrset,c.risk==="review"?"warn":"");b.append(e("pre","BEFORE\n"+JSON.stringify(c.before,null,2)+"\nAFTER\n"+JSON.stringify(c.after,null,2)))}const rollback=card(output,"Rollback preview");rollback.append(e("pre",JSON.stringify(r.rollback,null,2)));return r});
$("#run-inventory").onclick=()=>run(()=>{const id=$("#lab-skill").value,records=parseInventory($("#after").value),results=registry.run(id,records);let b=card(output,"Skill execution · "+id);for(const r of results){b.append(e("p",r.name+" · "+r.checks.filter(c=>c.ok).length+"/"+r.checks.length+" checks",r.checks.every(c=>c.ok)?"pass":"fail"));b.append(e("p",r.checks.map(c=>c.cap+": "+(c.ok?"PASS":"FAIL")).join(" · ")))}return {skill:id,results,scope:"Deterministic inventory checks"}});
$("#export-report").onclick=()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify({generatedAt:new Date().toISOString(),report},null,2)],{type:"application/json"})),a=e("a");a.href=url;a.download="skillmesh-dns-report.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
$("#lookup-type").replaceChildren(...TYPES.map(t=>{const o=e("option",t);o.value=t;return o}));
$("#lookup-form").onsubmit=async ev=>{ev.preventDefault();const root=$("#lookup-results"),button=ev.target.querySelector("button");button.disabled=true;root.replaceChildren(e("p","Querying public resolvers…"));try{const r=await resolvePublic($("#lookup-name").value,$("#lookup-type").value);root.replaceChildren();card(root,r.comparison+" · "+r.name+" · "+r.type,r.comparison==="MATCH"?"pass":"warn").append(e("p",r.scope));for(const res of r.results){const b=card(root,res.resolver);if(res.error)b.append(e("p",res.error,"fail"));else{b.append(e("p","DNS status: "+res.status+" · AD: "+res.authenticated+" · Truncated: "+res.truncated));for(const a of res.answers)b.append(e("pre",a.name+"  "+a.ttl+"  TYPE"+a.type+"  "+a.data));if(!res.answers.length)b.append(e("p","No answer records."))}}}catch(err){root.replaceChildren(e("p",err.message,"fail"))}finally{button.disabled=false}};
