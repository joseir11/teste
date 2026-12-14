// Executar com node motor/testes.cjs 100
const assert=require('node:assert/strict');
require('./regras.js');
require('./motor.js');
const count=Number(process.argv[2]||10);
const totals={},scores=new Set(),results=[0,0,0];
let tackles=0,dist=0;
for(let seed=0;seed<count;seed++){
 const input=[{ovr:+process.argv[3]||72},{ovr:+process.argv[4]||72}];
 const m=Farofa.simular(seed,input),last=m.frames.at(-1);
 assert(m.end>=360&&m.end<=409);assert.equal(m.frames.length,Math.round(m.end*20)+1);
 if(!seed)assert.deepEqual(m.frames,Farofa.simular(seed,input).frames);
 for(let i=0;i<m.frames.length;i++){
   const {b,owner}=m.frames[i];
   assert(b.every(Number.isFinite));
   if(owner){
     const p=m.tracks[owner][i];
     assert(!p[7]);
     const d=Math.hypot(b[0]-p[0],b[1]-p[1]);
     if(!['FALTA','LATERAL','TIRO DE META','IMPEDIMENTO','PÊNALTI'].includes(m.frames[i].notice))assert(d<1.41,JSON.stringify({seed,i,owner,d}));dist=Math.max(dist,d);
   }
 }
 for(const e of m.logs){
   totals[e.s]=(totals[e.s]||0)+1;
   if(e.s==='CARRINHO'){
     const i=Math.round(e.t*20)-1,p=m.tracks[e.player][i],b=m.frames[i].b;
     assert(Math.hypot(b[0]-p[0],b[1]-p[1])<1.46);tackles++;
   }
 }
 const [a,b]=last.scores;
 assert.equal(a+b,m.logs.filter(e=>e.s==='GOL!').length);
 results[1+Math.sign(b-a)]++;
 scores.add(a+'-'+b);
}
console.log({count,results,placares:scores.size,dist,tackles,totals});
