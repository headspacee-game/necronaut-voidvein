'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const dir of ['web','docs']){
 const marks=[],saved=[];
 const ctx={globalAlpha:1,fillStyle:'',save(){saved.push([this.globalAlpha,this.fillStyle])},restore(){[this.globalAlpha,this.fillStyle]=saved.pop()},
 beginPath(){},clip(){marks.push(['clip'])},rect(...a){marks.push(['boundary',...a])},translate(...a){marks.push(['origin',...a])},rotate(){},
 fillRect(...a){marks.push(['rect',...a,this.globalAlpha,this.fillStyle])}};
 const paths=[{a:0,dx:1,dy:0,start:18,length:123,r:5},{a:.24,dx:.97,dy:.24,start:18,length:18,r:5}];
 const env=vm.createContext({ctx,Math,R:15,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),enemyAttackPaths:()=>paths,marks});
 env.rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 vm.runInContext(fs.readFileSync(dir+'/fx.js','utf8'),env);
 vm.runInContext('fxSprite=(key,x,y,size,angle,pal,alpha)=>marks.push(["motif",key,alpha]);',env);
 const run=s=>vm.runInContext(s,env);
 run("drawEnemyWarning({x:100,y:120,wind:.7,windTotal:.8,special:'spitter'},{});");
 assert.deepEqual(marks.filter(m=>m[0]==='boundary'),[['boundary',0,-20,105,40]],'only nonempty true collision lane is clipped/drawn');
 assert.deepEqual(marks.filter(m=>m[0]==='origin'),[['origin',118,120]],'warning begins at actual projectile origin');
 assert.ok(marks.some(m=>m[0]==='motif'&&m[1]==='spit'));
 assert.ok(marks.some(m=>m[0]==='rect'&&m[4]===3),'visible interior edge');
 assert.equal(ctx.globalAlpha,1,'warning opacity restored');
 marks.length=0;run("drawEnemyWarning({x:100,y:120,wind:.1,windTotal:.75,special:'charger'},{});");
 assert.ok(marks.some(m=>m[0]==='motif'&&m[1]==='warning'),'charge has distinct arrow motif');
 assert.ok(!marks.some(m=>m[0]==='motif'&&m[1]==='spit'));
 const f={kind:'shotgun',angle:0,x:100,y:100,color:'#e5ad68'};env.f=f;
 marks.length=0;run('drawHitAccent(f,.1)');const initial=marks.filter(m=>m[0]==='rect');
 assert.ok(initial.some(m=>m[4]===4&&m[3]===6),'large readable debris pixels');
 marks.length=0;run('drawHitAccent(f,.8)');const late=marks.filter(m=>m[0]==='rect');
 assert.ok(late.every(m=>m[5]<initial[0][5]),'impact opacity fades continuously');
 assert.ok(late.some(m=>m[1]>initial[0][1]),'debris travels along incoming hit direction');
 marks.length=0;run('drawHitAccent(f,1)');assert.equal(marks.length,0,'no persistent effect past impact lifetime');
 assert.equal(ctx.globalAlpha,1,'impact opacity restored');
}
console.log('Combat readability: path clipping, distinct motifs, edge thickness and fading impact accents verified in web/docs');
