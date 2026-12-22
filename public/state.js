import {seed,validateGraph,evolve,verify,execute,search,ancestors} from "./lineage.js";
const KEY="skillmesh.registry.v1";
export class Registry {
  constructor(storage){this.storage=storage;this.nodes=structuredClone(seed);this.evidence={};try{let s=JSON.parse(storage?.getItem(KEY)||"null");if(s){validateGraph(s.nodes);this.nodes=s.nodes}}catch{ /* reset invalid local cache */ }}
  getState(){return {nodes:structuredClone(this.nodes),evidence:structuredClone(this.evidence)}}
  search(query){return search(this.nodes,query)}
  inspect(id){return {lineage:ancestors(this.nodes,id),evidence:this.evidence[id]||null}}
  check(id){const result=verify(this.nodes,id);this.evidence[id]=result;return result}
  run(id){return execute(this.nodes,id)}
  propose(args){const node=evolve(this.nodes,args);const next=[...this.nodes,node];this.storage?.setItem(KEY,JSON.stringify({nodes:next}));this.nodes=next;return node}
}
export const registry=new Registry(typeof localStorage==="undefined"?null:localStorage);
