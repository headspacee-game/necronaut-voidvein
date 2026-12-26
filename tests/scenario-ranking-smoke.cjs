'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
 for(const dir of ['docs','web']){
  const old={playerId:'test',nickname:'Old',score:1200,seconds:100,kills:11,won:false};
  const storage=new Map([['vv-player','test'],['vv-pages-best-019',JSON.stringify([old])]]),requests=[];
  const env={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))},fetch:async(url,options)=>{requests.push([url,options]);return {ok:true,json:async()=>({entries:[old],score:100,best:old,recordUpdated:false})}},crypto:{randomUUID:()=> 'test'}};
  vm.createContext(env);vm.runInContext(fs.readFileSync(dir+'/leaderboard.js','utf8'),env);
  const run=s=>vm.runInContext(s,env);
  assert.equal((await run('ranking.get()')).length,1);assert.equal((await run('ranking.get("quarantine")')).length,0);
  const data={playerId:'test',nickname:'Test',seconds:100,kills:20,won:false};
  for(const id of ['quarantine','power'])assert.equal((await run('ranking.submit('+JSON.stringify({...data,scenarioId:id})+')')).recordUpdated,true);
  assert.equal((await run('ranking.get("quarantine")'))[0].scenarioId,'quarantine');
  assert.equal((await run('ranking.get("power")'))[0].scenarioId,'power');
  assert.equal((await run('ranking.get("unknown")'))[0].score,1200);
  if(dir==='docs')assert.equal(JSON.parse(storage.get('vv-pages-best-019')).length,3);
  else {assert.equal(requests.length,2);await run('ranking.submit('+JSON.stringify({...data,scenarioId:'standard'})+')');const payload=JSON.parse(requests.at(-1)[1].body);assert.equal(payload.scenarioId,undefined);assert.equal(payload.build,'0.19.0-dev.1-escape');assert.deepEqual(JSON.parse(storage.get('vv-pages-best-019')),[old])}
 }
 console.log('Scenario records isolated; legacy standard history and server payload preserved');
})().catch(err=>{console.error(err);process.exitCode=1});
