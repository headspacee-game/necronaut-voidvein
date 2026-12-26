'use strict';
const ranking={
  nick:'',playerId:'',result:null,
  init(){try{this.nick=localStorage.getItem('vv-nickname')||'';this.playerId=localStorage.getItem('vv-player')||''}catch{}if(!this.playerId){this.playerId=crypto.randomUUID();try{localStorage.setItem('vv-player',this.playerId)}catch{}}},
  valid(s){return /^[\p{L}\p{M}\p{N} _-]{2,20}$/u.test(s.trim().normalize('NFC'))},
  save(s){if(!this.valid(s))return false;this.nick=s.trim().normalize('NFC');try{localStorage.setItem('vv-nickname',this.nick)}catch{}return true},
  score(seconds,kills,won){return kills*100+seconds+(won?1000:0)},
  scenario(id){return ['standard','quarantine','power'].includes(id)?id:'standard'},
  async get(id='standard'){id=this.scenario(id);if(id!=='standard'){const rows=JSON.parse(localStorage.getItem('vv-local-scenario-best-019')||'[]');return rows.filter(e=>this.scenario(e.scenarioId)===id).sort((a,b)=>b.score-a.score).slice(0,100)}const res=await fetch('/api/leaderboard',{cache:'no-store'});if(!res.ok)throw Error('Рейтинг недоступен');return(await res.json()).entries},
  async submit(r){const id=this.scenario(r.scenarioId);if(id!=='standard'){const rows=JSON.parse(localStorage.getItem('vv-local-scenario-best-019')||'[]');const score=this.score(r.seconds,r.kills,r.won),index=rows.findIndex(e=>e.playerId===r.playerId&&this.scenario(e.scenarioId)===id),old=rows[index],recordUpdated=!old||score>old.score,best=recordUpdated?{...r,score}:old;if(recordUpdated){if(index<0)rows.push(best);else rows[index]=best;localStorage.setItem('vv-local-scenario-best-019',JSON.stringify(rows))}return {score,best,recordUpdated}}const res=await fetch('/api/leaderboard',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...r,scenarioId:undefined,build:'0.19.0-dev.1-escape'})});if(res.status===409){const e=Error('Сборка устарела');e.code='BUILD_OUTDATED';throw e}if(!res.ok)throw Error('Результат не сохранён');return await res.json()}
};ranking.init();
