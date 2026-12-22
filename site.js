import {boot} from "./runtime/index.js";
try{
 const base=new URL("./",import.meta.url).href;
 const {engine}=await boot("#agent-app",{originUrl:base,sandboxWorkerUrl:new URL("runtime/sandbox-worker.js",base).href});
 document.querySelector("#assistant-status").textContent=engine.byokKey?"Reference agent runtime connected.":"Reference runtime ready. Configure your own model and key in AI model settings.";
}catch(e){document.querySelector("#assistant-status").textContent="Agent runtime could not load; manual skill workflows remain available.";console.error(e)}
