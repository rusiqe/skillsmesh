import {reviewDns} from "./review.js";
import {auditPortfolio,planPortfolio,planBulkDns,integrations} from "./portfolio.js";
import {audit,planChange} from "./dns.js";
const text={type:"string",maxLength:4000000};
const schema=(properties,required)=>({type:"object",properties,required,additionalProperties:false});
export const portfolioTools=[
 {name:"list_integrations",description:"List configured adapter types and implementation status, not authenticated accounts.",inputSchema:schema({},[]),run:()=>integrations},
 {name:"audit_portfolio",description:"Audit supplied portfolio CSV or JSON for known expiry and listing issues. No live access.",inputSchema:schema({inventory:text,asOf:{type:"string",maxLength:10}},["inventory"]),run:a=>auditPortfolio(a.inventory,a.asOf)},
 {name:"plan_portfolio_changes",description:"Build advisory bulk change and inverse plans from provided inventory and explicit target patches. Never executes changes.",inputSchema:schema({inventory:text,patches:text},["inventory","patches"]),run:a=>planPortfolio(a.inventory,a.patches)},
 {name:"plan_bulk_dns",description:"Plan supplied baseline and desired DNS inventories across explicit zone targets. No DNS writes.",inputSchema:schema({zones:text},["zones"]),run:a=>planBulkDns(a.zones)}
];
export const localTools=[...portfolioTools,
 {name:"review_dns_change",description:"Run deterministic preflight, audit, diff and rollback with a seeded skill version. Advisory only.",inputSchema:schema({zone:{type:"string",maxLength:253},before:text,after:text,skillId:{type:"string",maxLength:100}},["zone","before","after"]),run:a=>reviewDns(a.zone,a.before,a.after,a.skillId)},
 {name:"audit_dns_inventory",description:"Audit supplied DNS zone inventory.",inputSchema:schema({zone:{type:"string",maxLength:253},inventory:text},["zone","inventory"]),run:a=>audit(a.inventory,a.zone)},
 {name:"plan_dns_change",description:"Review proposed DNS RRset changes.",inputSchema:schema({zone:{type:"string",maxLength:253},before:text,after:text},["zone","before","after"]),run:a=>planChange(a.before,a.after,a.zone)}
];
export function callTool(name,args={}){
 const tool=localTools.find(t=>t.name===name);if(!tool)throw Error("Unknown tool");
 if(!args||typeof args!=="object"||Array.isArray(args))throw Error("Invalid arguments");
 const schema=tool.inputSchema;
 if(schema.required.some(k=>!Object.hasOwn(args,k)))throw Error("Missing required argument");
 for(const [k,v] of Object.entries(args))if(!Object.hasOwn(schema.properties,k)||typeof v!=="string"||v.length>schema.properties[k].maxLength)throw Error("Invalid argument: "+k);
 return tool.run(args)
}
