// Local, dependency-free legacy MCP stdio server. No HTTP listener or provider credentials.
import {createInterface} from "node:readline";
import {localTools,callTool} from "../public/portfolio-tools.js";
const rl=createInterface({input:process.stdin,crlfDelay:Infinity});
const send=v=>process.stdout.write(JSON.stringify(v)+"\n");
let initialized=false;
const versions=["2025-11-25","2025-06-18","2025-03-26","2024-11-05"];
for await(const line of rl){
 let msg;
 try{if(line.length>12_100_000)throw Error("Request too large");msg=JSON.parse(line)}catch{send({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}});continue}
 if(!msg||msg.jsonrpc!=="2.0"||typeof msg.method!=="string"){send({jsonrpc:"2.0",id:msg?.id??null,error:{code:-32600,message:"Invalid request"}});continue}
 if(!Object.hasOwn(msg,"id"))continue;
 const reply=result=>send({jsonrpc:"2.0",id:msg.id,result});
 const error=(code,message)=>send({jsonrpc:"2.0",id:msg.id,error:{code,message}});
 if(msg.method==="initialize"){initialized=true;reply({protocolVersion:versions.includes(msg.params?.protocolVersion)?msg.params.protocolVersion:versions[0],capabilities:{tools:{listChanged:false}},serverInfo:{name:"skillmesh-dns",version:"0.3.0"}})}
 else if(msg.method==="ping")reply({});
 else if(!initialized)error(-32002,"Initialize first");
 else if(msg.method==="tools/list")reply({tools:localTools.map(({name,description,inputSchema})=>({name,description,inputSchema,annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}}))});
 else if(msg.method==="tools/call"){try{const result=callTool(msg.params?.name,msg.params?.arguments??{});reply({content:[{type:"text",text:JSON.stringify(result)}]})}catch(e){reply({isError:true,content:[{type:"text",text:e.message}]})}}
 else error(-32601,"Method not found");
}
