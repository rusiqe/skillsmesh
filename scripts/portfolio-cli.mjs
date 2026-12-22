import {readFile} from "node:fs/promises";
import {auditPortfolio,planPortfolio,planBulkDns,integrations} from "../public/portfolio.js";
const [cmd,...args]=process.argv.slice(2);
try{
 const read=path=>readFile(path,"utf8");let r;
 if(cmd==="audit")r=auditPortfolio(await read(args[0]),args[1]);
 else if(cmd==="plan")r=planPortfolio(await read(args[0]),await read(args[1]));
 else if(cmd==="dns")r=planBulkDns(await read(args[0]));
 else if(cmd==="integrations")r=integrations;
 else throw Error("Usage: portfolio audit inventory.csv|json [YYYY-MM-DD] | plan inventory.json patches.json | dns zones.json | integrations");
 console.log(JSON.stringify(r,null,2));if(r.status==="BLOCKED")process.exitCode=1;
}catch(err){console.error(err.message);process.exitCode=2}
