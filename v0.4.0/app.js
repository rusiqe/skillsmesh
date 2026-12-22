import {registry} from "./state.js";
import {capabilities,ancestors} from "./lineage.js";
const $=s=>document.querySelector(s),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
let active="dns-provider@2",query="",lastRun=null;
function button(text,cls,fn){const b=el("button",cls,text);b.type="button";b.onclick=fn;return b}
function render(){
 const {nodes,evidence}=registry.getState(),match=registry.search(query),verified=Object.values(evidence).filter(x=>x.passed===x.total).length;
 $("#stats").replaceChildren(...[["Skill versions",nodes.length],["Evolution links",nodes.reduce((n,x)=>n+x.parents.length,0)],["Tested versions",verified]].map(([label,val])=>{const s=el("div","stat");s.append(el("small","",label),el("strong","",String(val)));return s}));
 $("#results").textContent=match.length+" results";const list=$("#skills");list.replaceChildren();
 const table=el("table","data-grid skill-grid");table.setAttribute("aria-label","Skill registry");const head=el("thead"),trh=el("tr");for(const v of ["Skill","Version","Checks"])trh.append(el("th","",v));head.append(trh);table.append(head);const tbody=el("tbody");
 for(const n of match){const tr=el("tr",active===n.id?"selected":""),td=el("td");const b=button(n.name,"grid-link",()=>{active=n.id;lastRun=null;render()});b.setAttribute("aria-pressed",String(active===n.id));td.append(b,el("small","skill-summary",n.summary));tr.append(td,el("td","numeric",n.version),el("td","numeric",String(n.caps.length)));tbody.append(tr)}
 table.append(tbody);list.append(table);
 if(!match.length)list.append(el("p","notice","No matching skills. Try DNS or describe a different task."));
 if(!nodes.some(n=>n.id===active))active=nodes[0].id;
 const n=nodes.find(x=>x.id===active),d=$("#detail");d.replaceChildren();
 const h=el("div","detail-head");h.append(el("span","pill",n.parents.length?"Derived version":"Origin version"),el("span","pill",evidence[n.id]?"Test evidence available":"Not tested"));d.append(h,el("h2","",n.name),el("p","",n.summary));
 const tags=el("div");n.caps.forEach(c=>tags.append(el("span","tag",capabilities[c].name)));d.append(tags,el("hr"),el("h3","","Evolution lineage"));
 const graph=el("div","graph");const family=ancestors(nodes,n.id);for(const node of family){const row=el("div","graph-row");if(node.parents.length)row.append(el("span","graph-arrow","↳ "+node.parents.map(p=>nodes.find(x=>x.id===p).name).join(" + ")+" →"));row.append(button(node.name+" · v"+node.version,"graph-node"+(node.id===n.id?" focus":""),()=>{active=node.id;lastRun=null;render()}));graph.append(row)}d.append(graph,el("p","",n.context),el("hr"));
 const section=el("div");section.id="evidence";section.append(el("h3","","Verification & execution"));
 const controls=el("div","controls");controls.append(button("Run inherited tests","primary",()=>{registry.check(n.id);render()}),button("Execute sample records","secondary",()=>{lastRun={id:n.id,results:registry.run(n.id)};render()}),button("Extend this skill","secondary",()=>openEvolution(n.id)),button("Use in DNS review","secondary",()=>{const select=$("#lab-skill");select.value=n.id;select.dispatchEvent(new Event("input"));location.hash="lab"}));section.append(controls);
 if(evidence[n.id]){const e=evidence[n.id],box=el("div","checks");const top=el("div");top.append(el("strong","",e.passed+"/"+e.total+" fixtures passed"),el("span","pass","Observed"));box.append(top);for(const t of e.tests){const r=el("div");r.append(el("span","",t.id+(t.inherited?" · inherited":" · local")),el("span",t.ok?"pass":"fail",t.ok?"PASS":"FAIL"));box.append(r)}section.append(box,el("p","",e.scope))}
 else section.append(el("p","","No verification evidence recorded. Run the tests to inspect inherited and new behaviours."));
 if(lastRun?.id===n.id){const box=el("div","checks");for(const r of lastRun.results){const row=el("div");row.append(el("span","",r.name),el("span",r.checks.every(c=>c.ok)?"pass":"fail",r.checks.filter(c=>c.ok).length+"/"+r.checks.length+" checks"));box.append(row);for(const c of r.checks){let rr=el("div");rr.append(el("span","",capabilities[c.cap].name),el("span",c.ok?"pass":"fail",c.ok?"PASS":"FAIL"));box.append(rr)}}section.append(el("h3","","Synthetic record results"),box)}
 d.append(section);

}
function openEvolution(id){const form=$("#evolve-form");form.reset();$("#form-error").textContent="";const parents=$("#parent-choices"),caps=$("#cap-choices");parents.replaceChildren();caps.replaceChildren();for(const n of registry.nodes){let label=el("label"),c=el("input");c.type="checkbox";c.name="parents";c.value=n.id;c.checked=n.id===id;label.append(c,document.createTextNode(n.name+" · v"+n.version));parents.append(label)}for(const [key,c] of Object.entries(capabilities)){let label=el("label"),i=el("input");i.type="checkbox";i.name="caps";i.value=key;label.append(i,document.createTextNode(c.name));caps.append(label)}$("#evolve-dialog").showModal()}
$("#evolve-form").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);try{const n=registry.propose({name:f.get("name"),context:f.get("context"),parentIds:f.getAll("parents"),extraCaps:f.getAll("caps")});active=n.id;query="";$("#query").value="";lastRun=null;$("#evolve-dialog").close();window.dispatchEvent(new Event("skillmesh-change"));render()}catch(error){$("#form-error").textContent=error.message}};
$("#new-top").onclick=()=>openEvolution(active);$("#close-dialog").onclick=$("#cancel-dialog").onclick=()=>$("#evolve-dialog").close();
$("#search-form").onsubmit=e=>{e.preventDefault();query=$("#query").value;const first=registry.search(query)[0];if(first)active=first.id;lastRun=null;render()};
$("#clear-search").onclick=()=>{query="";$("#query").value="";render()};
document.querySelectorAll("[data-query]").forEach(b=>b.onclick=()=>{$("#query").value=b.dataset.query;$("#search-form").requestSubmit()});
window.addEventListener("skillmesh-change",()=>render());render();
