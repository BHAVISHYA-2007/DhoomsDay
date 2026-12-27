import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import handler from "./api/intelligence.mjs";
const test = JSON.parse(execFileSync("python",["-c",`
from engine import *
rows=np.random.default_rng(32).normal(mean,std*2,(48,8)).clip(0).tolist()
rows += [(mean + std * e * 12).tolist() for e in np.eye(8)]
print(json.dumps(dict(rows=rows,scores=[score(Event(values=r))["score"] for r in rows])))`],{encoding:"utf8"}));
function run(body) {
  return handler({method:"POST",body},{setHeader(){},status(n){this.code=n;return this},json(data){return {code:this.code||200,...data}}});
}
const response=await run({rows:test.rows,explain:true});
assert.equal(response.results.length,test.rows.length);
response.results.forEach((result,i)=>assert.ok(Math.abs(result.score-test.scores[i])<1e-10));
assert.equal((await run({rows:[[1]]})).code,400);
console.log(test.rows.length,"scores match Python. Invalid input rejected.");
