import test from "node:test";
import assert from "node:assert/strict";
import {reviewDns} from "../public/review.js";
import {SAMPLE_BEFORE,SAMPLE_AFTER} from "../public/dns.js";
import {seed,evolve} from "../public/lineage.js";
import {callTool} from "../public/portfolio-tools.js";
test("review includes lineage, fixtures, actual inventory checks and rollback evidence",()=>{
 const r=reviewDns("example.test",SAMPLE_BEFORE,SAMPLE_AFTER);
 assert.equal(r.status,"REVIEW_REQUIRED");assert.equal(r.fixtures.passed,14);assert.equal(r.fixtures.total,14);
 assert.equal(r.plan.changes.length,2);assert.equal(r.plan.rollback.length,2);assert.equal(r.failures.length,0);
 assert.equal(r.skill.lineage.at(-1).id,"dns-preflight@4");assert.deepEqual(r.baseline,SAMPLE_BEFORE);
});
test("no change remains distinct from review and invalid baseline blocks",()=>{
 assert.equal(reviewDns("example.test",SAMPLE_BEFORE,SAMPLE_BEFORE).status,"NO_CHANGE");
 const bad=[{...SAMPLE_BEFORE[0],value:"invalid"}];
 assert.equal(reviewDns("example.test",bad,SAMPLE_AFTER).status,"BLOCKED");
 assert.equal(reviewDns("example.test",SAMPLE_BEFORE,bad).status,"BLOCKED");
});
test("TTL policy warnings require review, not hard-block; custom policy failure blocks",()=>{
 const short=[{...SAMPLE_BEFORE[0],ttl:60}];
 const r=reviewDns("example.test",short,short);
 assert.equal(r.status,"REVIEW_REQUIRED");assert.ok(r.warningCount);assert.equal(r.failures[0].severity,"warning");
 const n=evolve(seed,{name:"Provider policy",context:"Require provider metadata",parentIds:["dns-preflight@4"],extraCaps:["provider"]},"custom");
 const b=reviewDns("example.test",SAMPLE_BEFORE,SAMPLE_AFTER,n.id,[...seed,n]);
 assert.equal(b.status,"BLOCKED");assert.ok(b.failures.some(f=>f.capability==="provider"));
});
test("MCP uses same review and rejects unknown skill or omitted inputs",()=>{
 const a={zone:"example.test",before:JSON.stringify(SAMPLE_BEFORE),after:JSON.stringify(SAMPLE_AFTER)};
 assert.equal(callTool("review_dns_change",a).status,"REVIEW_REQUIRED");
 assert.throws(()=>callTool("review_dns_change",{...a,skillId:"unknown"}),/Unknown/);
 assert.throws(()=>callTool("review_dns_change",{zone:"example.test"}),/Missing/);
});
