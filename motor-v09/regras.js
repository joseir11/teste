'use strict';
globalThis.Farofa = (() => {
 const config={
   desgaste:.115, mando:1.6, variacao:5, pressao:1, riscoCarrinho:.29, falta:.48,
   amarelo:.39, vermelho:.029, vantagem:.45, defesa:.51, erroChute:.11,
   planos:{
     equilibrado:[0,1,1,1], pressao:[5,1.22,1.17,1.05],
     posse:[-1,.95,.75,.85], contra:[-5,.90,1.28,.92],
     alas:[1,1,1.05,1.36], bloco:[-7,.84,.8,.76]
   }
 };
 const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
 function clubes(state){
   return ['Paysandu','Remo'].map(name=>{
     const c=state?.teams?.find(t=>t.name===name);
     if(!c)return {};
     const titulares=c.line.map(id=>c.roster.find(p=>p.id===id));
     if(titulares.length!==11||titulares.some(p=>!p))return {};
     const jogos=(state.management?.records||[]).filter(m=>m.s===state.season&&(m.i===c.i||m.j===c.i)).slice(-5);
     const pts=jogos.reduce((n,m)=>n+(m.x===m.y?1:(m.x>m.y)===(m.i===c.i)?3:0),0);
     const fila=titulares.slice();
     const elenco=['GOL','LAT','ZAG','ZAG','LAT','MEI','ATA','MEI','ATA','MEI','ATA'].map(role=>fila.splice(Math.max(0,fila.findIndex(p=>p.role===role)),1)[0]);
     return {elenco,chem:c.chem,mood:c.mood,aproveitamento:jogos.length?100*pts/(3*jogos.length):50};
   });
 }
 function equipe(c,id,random,r){
   const plano=c.plano&&Object.prototype.hasOwnProperty.call(r.planos,c.plano)?c.plano:Object.keys(r.planos)[Math.floor(random()*Object.keys(r.planos).length)];
   const [linha,pressao,vertical,largura]=r.planos[plano];
   const contexto=0;
   return {plano,linha,pressao,vertical,largura,contexto};
 }
 function atleta(p={},c,contexto,rand){
   const energia=clamp((p.fit??c.fit??92)/100,.25,1);
   const nivel=(p.ovr??c.ovr??72)+contexto+((p.morale??78)-78)*.1+Math.min(2,(p.games||0)*.04);
   return {energia,nivel,skill:p.skill||{},yellow:0,off:false,personalidade:{ousadia:rand(),paciencia:rand(),adaptacao:rand()},moral:p.morale??78,memoria:{}};
 }
 function nota(a,k){return clamp(a.nivel+(a.skill[k]||0)*1.8-(1-a.energia)*26,24,99)}
 function disciplina(a,severity,rand,r){
   if(severity>1-r.vermelho)return 'VERMELHO';
   if(severity>1-r.amarelo){a.yellow++;return a.yellow>1?'SEGUNDO AMARELO':'AMARELO'}
   return '';
 }
 function clima(rand,forced){
 const tipos=['seco','nublado','chuva leve','chuva forte','alagado'];
 const u=rand(), tipo=tipos.includes(forced)?forced:u<.43?tipos[0]:u<.75?tipos[1]:u<.91?tipos[2]:u<.985?tipos[3]:tipos[4];
 const perfis={seco:[1,1,1],nublado:[1,1,1],'chuva leve':[1.08,.96,1.15],'chuva forte':[.94,.88,1.35],alagado:[.67,.76,1.65]};
 const [bola,tracao,erro]=perfis[tipo];return {tipo,bola,tracao,erro};
 }
 function decidir(a,alternativas,rand){
  const validas=alternativas.filter(x=>Number.isFinite(x.valor));
  if(!validas.length)return null;
  return validas.map(x=>({...x,utilidade:x.valor+(a.personalidade.ousadia-.5)*(x.risco||0)+(rand()-.5)*.35})).sort((x,y)=>y.utilidade-x.utilidade)[0];
 }
 return {config,clubes,equipe,atleta,nota,disciplina,clima,decidir};
})();
