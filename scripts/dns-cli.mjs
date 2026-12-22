#!/usr/bin/env node
import {reviewDns} from "../public/review.js";
import {readFile} from "node:fs/promises";
import {audit,planChange,parseInventory} from "../public/dns.js";
import {seed,verify,execute} from "../public/lineage.js";
const usage="Usage: node scripts/dns-cli.mjs audit ZONE inventory.json | plan ZONE before.json after.json | review ZONE before.json after.json [SKILL_ID] | verify SKILL_ID | run SKILL_ID inventory.json";
const [command,...args]=process.argv.slice(2);
const read=async file=>{if(!file)throw Error(usage);return readFile(file,"utf8")};
try{
 let result,failed=false;
 switch(command){
 case "audit":result=audit(await read(args[1]),args[0]);failed=result.errors>0;break;
 case "plan":result=planChange(await read(args[1]),await read(args[2]),args[0]);failed=result.status==="BLOCKED";break;
 case "review":result=reviewDns(args[0],await read(args[1]),await read(args[2]),args[3]);failed=result.status==="BLOCKED";break;
 case "verify":result=verify(seed,args[0]);failed=result.passed!==result.total;break;
 case "run":result=execute(seed,args[0],parseInventory(await read(args[1])));failed=result.some(r=>r.checks.some(c=>!c.ok));break;
 default:throw Error(usage);
 }
 console.log(JSON.stringify({engine:"skillmesh-dns/0.4.0",result},null,2));process.exitCode=failed?1:0;
}catch(err){console.error(err.message);process.exitCode=2}
