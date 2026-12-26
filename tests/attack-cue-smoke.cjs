'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
for(const dir of ['web','docs']){
 const el=()=>({style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},append(){},insertAdjacentHTML(){},
  addEventListener(){},getBoundingClientRect(){return {left:0,top:0,width:900,height:700}},setPointerCapture(){},
  offsetWidth:116,querySelector(){return el()},getContext(){return {setTransform(){}}},clientWidth:900,clientHeight:700});
 const els=new Map(),env={performance:{now:()=>0},console,Math,Set,Map,navigator:{maxTouchPoints:0},
  matchMedia:()=>({matches:false}),localStorage:{getItem(){return null},setItem(){}},
  document:{getElementById(id){if(!els.has(id))els.set(id,el());return els.get(id)},createElement(){return el()},addEventListener(){}},
  addEventListener(){},requestAnimationFrame(){}};
 env.window=env;vm.createContext(env);
 const run=s=>vm.runInContext(s,env);
 for(const f of ['audio','ink','ship-world'])run(fs.readFileSync(dir+'/'+f+'.js','utf8'));
 run('const ranking={nick:"QA",playerId:"test",save:()=>true,score:()=>0};');
 run(fs.readFileSync(dir+'/game.js','utf8'));
 run("globalThis.cues=[];gameAudio.attackCue=(kind,d)=>cues.push({kind,d});start('ship');");
 run("globalThis.e={x:600,y:570,r:17,hp:300,cd:0,kind:'charger',special:'charger',state:'chase',dir:0};specialEnemy(e,game,.025)");
 assert.equal(run("e.state"),'windup');assert.equal(run('e.windTotal'),.75);
 assert.equal(run('cues.length'),1);assert.equal(run('cues[0].kind'),'charge');
 run('specialEnemy(e,game,.024);specialEnemy(e,game,.024)');assert.equal(run('cues.length'),1);
 run('specialEnemy(e,game,.8)');assert.equal(run('e.state'),'charge');assert.equal(run('e.chargeLeft'),.6);assert.equal(run('cues.length'),1);
 run("e={x:600,y:570,r:17,hp:300,cd:0,kind:'spitter',special:'spitter',state:'chase',dir:0};specialEnemy(e,game,.025)");
 assert.equal(run('e.state'),'windup');assert.equal(run('e.windTotal'),.68);assert.equal(run('cues.length'),2);assert.equal(run('cues[1].kind'),'spit');
 run('specialEnemy(e,game,.03);specialEnemy(e,game,.70)');assert.equal(run('cues.length'),2);
 assert.equal(run('game.hostileShots.length'),1);assert.equal(run('game.hostileShots[0].damage'),16);assert.equal(run('game.hostileShots[0].life'),1.8);assert.equal(run('e.cd'),2.1);
 run("e={x:680,y:570,r:17,hp:300,cd:0,kind:'shellback',state:'chase',dir:0};shellbackStep(e,game.p,.025)");
 assert.equal(run('e.state'),'windup');assert.equal(run('e.windTotal'),.82);assert.equal(run('cues.length'),3);assert.equal(run('cues[2].kind'),'charge');
 run('shellbackStep(e,game.p,.02);shellbackStep(e,game.p,.9)');assert.equal(run('cues.length'),3);assert.equal(run('e.chargeLeft'),.38);
 run("start('ship')");assert.equal(run('cues.length'),3,'new run does not replay a pending warning');
}
console.log('Attack cue once per committed windup; charge, shellback and spit gameplay unchanged in web/docs');
