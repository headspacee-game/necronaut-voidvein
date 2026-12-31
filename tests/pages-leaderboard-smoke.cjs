'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const key='vv-pages-best-019',id='11111111-1111-1111-1111-111111111111';
const legacy=[{playerId:id,nickname:'Legacy Farm',seconds:1200,kills:100,level:40,won:false,score:11200},{playerId:'old2',nickname:'Old win',seconds:200,kills:5,level:9,won:1,score:1700},{playerId:'old3',nickname:'Historical',seconds:100,kills:90,score:9100}];
let storage=new Map([['vv-player',id],[key,JSON.stringify(legacy)]]);let requests=0;
const env=vm.createContext({localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))},crypto:{randomUUID:()=>id},fetch:()=>{requests++;throw Error('Pages ranking must not use API')}});vm.runInContext(fs.readFileSync('docs/leaderboard.js','utf8'),env);const r=vm.runInContext('ranking',env);
(async()=>{assert.equal((await r.get())[0].nickname,'Old win');assert.equal(storage.get(key),JSON.stringify(legacy));
 const loss={playerId:id,nickname:'Tester',seconds:80,kills:30,level:4,won:false};let saved=await r.submit(loss);assert.equal(saved.recordUpdated,false);assert.equal(saved.best.score,11200);
 const win={...loss,seconds:180,kills:1,won:true};saved=await r.submit(win);assert.equal(saved.recordUpdated,true);assert.equal(saved.best.score,1280);assert.equal(saved.best.won,true);assert.equal((await r.get())[0].nickname,'Old win');
 saved=await r.submit({...loss,kills:20000});assert.equal(saved.recordUpdated,false);assert.equal(saved.best.score,1280);
 saved=await r.submit({...win,seconds:181});assert.equal(saved.recordUpdated,true);assert.equal(saved.best.score,1281);
 const other=JSON.parse(storage.get(key));assert.deepEqual(other.slice(1),legacy.slice(1));
 for(const bad of [{...loss,seconds:21601},{...loss,kills:20001},{...loss,level:1001},{...win,seconds:179},{...loss,nickname:'<script>'},{...loss,playerId:'other'},{...loss,won:1}])await assert.rejects(r.submit(bad),e=>e.code==='INVALID_RESULT');
 assert.deepEqual(JSON.parse(storage.get(key)),other);const long={...loss,seconds:21600,kills:20000,level:1000,won:true};assert.equal((await r.submit(long)).best.score,2022600);
 storage.set(key,'broken-existing');await assert.rejects(r.submit(win));assert.equal(storage.get(key),'broken-existing');assert.equal(requests,0);
 const html=fs.readFileSync('docs/index.html','utf8'),sw=fs.readFileSync('docs/sw.js','utf8'),game=fs.readFileSync('docs/game.js','utf8');assert.doesNotMatch(html,/(?:src|href)="\//);assert.match(sw,/necronaut-pages-038stable/);assert.match(game,/0\.38\.0\s+·\s+PAGES/);assert.match(game,/Рекорд сохраняется только в этом браузере/);assert.match(game,/Лучшие результаты в этом браузере/);assert.doesNotMatch(html,/qa-(?:archon|ish)|\/api\//);assert.ok(html.includes('leaderboard.js?v=190d165pages137')&&sw.includes('leaderboard.js?v=190d165pages137'));
 for(const ref of sw.matchAll(/'\.\/([^']+)'/g))assert.ok(fs.existsSync('docs/'+ref[1].split('?')[0]),ref[1]);
 for(const [,ref] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(sw.includes("'./"+ref.replace(/^\.\//,'')+"'"),ref);
 for(const file of ['audio.js','power-loop.js','reward-vault.js','reward-vault.css','vault.wav','vault.png']){
  assert.ok(sw.includes("'./"+file+'?v='),file);
  assert.deepEqual(fs.readFileSync('docs/'+file),fs.readFileSync('web/'+file));
 }
 console.log('Pages ranking: legacy records, victory priority, per-player best, bounds, no API, malformed storage preservation, relative cache/labels verified');
})().catch(e=>{console.error(e);process.exitCode=1});
