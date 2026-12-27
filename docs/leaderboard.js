'use strict';
const ranking={
  nick:'',playerId:'',result:null,
  init(){try{this.nick=localStorage.getItem('vv-nickname')||'';this.playerId=localStorage.getItem('vv-player')||''}catch{}if(!this.playerId){this.playerId=crypto.randomUUID();try{localStorage.setItem('vv-player',this.playerId)}catch{}}},
  valid(s){return /^[\p{L}\p{M}\p{N} _-]{2,20}$/u.test(s.trim().normalize('NFC'))},
  save(s){if(!this.valid(s))return false;this.nick=s.trim().normalize('NFC');try{localStorage.setItem('vv-nickname',this.nick)}catch{}return true},
  score(seconds,kills,won){return kills*100+seconds+(won?1000:0)},
  validResult(r){const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;return !!r&&r.playerId===this.playerId&&typeof r.nickname==='string'&&this.valid(r.nickname)&&int(r.seconds,0,21600)&&int(r.kills,0,20000)&&int(r.level,1,1000)&&typeof r.won==='boolean'&&(!r.won||r.seconds>=180)},
  rows(){const data=localStorage.getItem('vv-pages-best-019'),rows=data===null?[]:JSON.parse(data);if(!Array.isArray(rows))throw Error('Некорректное локальное хранилище');return rows},
  won(r){return r?.won===true||r?.won===1},
  async get(){return this.rows().sort((a,b)=>Number(this.won(b))-Number(this.won(a))||b.score-a.score).slice(0,100)},
  async submit(r){if(!this.validResult(r)){const e=Error('Некорректные данные результата');e.code='INVALID_RESULT';throw e}const rows=this.rows(),score=this.score(r.seconds,r.kills,r.won),index=rows.findIndex(e=>e.playerId===r.playerId),old=rows[index],win=this.won(old);const recordUpdated=!old||r.won&&!win||r.won===win&&score>old.score;const best=recordUpdated?{...r,score}:old;if(recordUpdated){if(index<0)rows.push(best);else rows[index]=best;localStorage.setItem('vv-pages-best-019',JSON.stringify(rows))}return {score,best,recordUpdated}}
};ranking.init();
