import {parseInventory,planChange} from "./dns.js";
import {seed,ancestors,verify,execute} from "./lineage.js";

export const DEFAULT_SKILL="dns-preflight@4";
// One deterministic review engine shared by the console, CLI and stdio MCP.
export function reviewDns(zone,before,after,skillId=DEFAULT_SKILL,nodes=seed){
 const baseline=parseInventory(before),proposed=parseInventory(after);
 const plan=planChange(baseline,proposed,zone);
 const chain=ancestors(nodes,skillId),skill=chain.at(-1),fixtures=verify(nodes,skillId);
 const execution=execute(nodes,skillId,proposed);
 const failures=execution.flatMap((r,index)=>r.checks.filter(c=>!c.ok).map(c=>({
  record:index+1,owner:r.name,capability:c.cap,severity:c.cap==="ttlPolicy"?"warning":"error"
 })));
 const blocked=plan.status==="BLOCKED"||fixtures.total===0||fixtures.passed!==fixtures.total||failures.some(f=>f.severity==="error");
 const warningCount=plan.baseline.warnings+plan.proposed.warnings+failures.filter(f=>f.severity==="warning").length;
 const status=blocked?"BLOCKED":plan.changes.length||warningCount?"REVIEW_REQUIRED":"NO_CHANGE";
 return {schema:"skillmesh.dns-review/v1",engine:"0.4.0",reviewedAt:fixtures.checkedAt,zone:plan.zone,status,
  skill:{id:skill.id,name:skill.name,version:skill.version,capabilities:[...skill.caps],lineage:chain.map(n=>({id:n.id,name:n.name,version:n.version,parents:[...n.parents]}))},
  fixtures,execution,failures,warningCount,plan,baseline,proposed,
  scope:"Advisory partial-inventory review only. Fixtures are synthetic, not security certification. No provider writes, live DNS validation, approval or rollback guarantee. Missing provider or DNSSEC metadata fails corresponding selected skill checks."};
}
