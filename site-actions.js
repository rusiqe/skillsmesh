import {registry} from "./state.js";
export const registerActions=actions=>{
 const register=(name,description,effect,properties,required,execute)=>actions.register({name,description,effect,inputSchema:{type:"object",properties,required,additionalProperties:false},execute:args=>{try{const result=execute(args);if(typeof window!=="undefined")window.dispatchEvent(new Event("skillmesh-change"));return {ok:true,result}}catch(e){return {ok:false,reason:e.message}}}});
 const id={type:"string",minLength:1,maxLength:100};
 register("search_skills","Search actual catalog by task words and tags. Use before suggesting an existing skill.","read",{query:{type:"string",maxLength:500}},["query"],a=>registry.search(a.query));
 register("inspect_lineage","Read actual ancestors and observed test evidence for an exact version ID.","read",{id},["id"],a=>registry.inspect(a.id));
 register("verify_skill","Run inherited and new deterministic test fixtures for a skill. Results are not security certification.","read",{id},["id"],a=>registry.check(a.id));
 register("run_skill","Execute selected skill against labelled synthetic DNS records; no production DNS changes.","read",{id},["id"],a=>registry.run(a.id));
 register("publish_evolution","Create a persistent local version after visitor confirmation, using existing exact parent IDs and optional executable capabilities. No public publication.","irreversible",{name:{type:"string",minLength:1,maxLength:80},context:{type:"string",minLength:1,maxLength:600},parentIds:{type:"array",minItems:1,maxItems:3,items:id},extraCaps:{type:"array",items:{type:"string",enum:["syntax","ipv4","provider","dnssec"]}}},["name","context","parentIds","extraCaps"],a=>registry.propose(a));
};
