/* Farofa Manager · Motor de partida baseado em agentes e posicionamento.
   Sem chamadas externas, modelos remotos ou dependências. A aleatoriedade é
   determinística por partida e só resolve incertezas de ações calculadas. */
(function(root){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const copy=a=>a.map(p=>p.slice());
 const rating=p=>Number(p&&p.ovr||60)*.76+Number(p&&p.fit||80)*.18;
 const roleValue=(p,action)=>{
  const r=p&&p.role||'MEI';
  const v={GOL:{finish:-22,pass:0,carry:-10,defend:7,header:-10},
   ZAG:{finish:-8,pass:2,carry:-1,defend:8,header:5},
   LAT:{finish:0,pass:4,carry:4,defend:4,header:-2},
   MEI:{finish:4,pass:9,carry:6,defend:2,header:0},
   ATA:{finish:12,pass:2,carry:5,defend:-2,header:6}};
  return (v[r]||v.MEI)[action]||0;
 };
 function rngFor(seed){
  let a=(Number(seed)||20261213)>>>0;
  return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
 }
 function rowsFor(form){
  if(form===1)return [[0],[1,2,3,4],[5,6,7,8],[9,10]];
  if(form===2)return [[0],[1,2,3],[4,5,6,7,8],[9,10]];
  return [[0],[1,2,3,4],[5,6,7],[8,9,10]];
 }
 function formationCoords(club){
  const rows=rowsFor(Number(club.form)||0),out=new Array(11);
  const depths=[89,65,39,13];
  rows.forEach((line,r)=>line.forEach((idx,k)=>out[idx]=[(k+1)*100/(line.length+1),depths[r]]));
  return out.map((p,i)=>p||[50,39]);
 }
 function closestPointOnSegment(p,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy||1;
  const t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d,0,1);
  return [a[0]+dx*t,a[1]+dy*t];
 }
 function create(home,away,options){
  options=options||{};
  const clubs=[home,away],players=clubs.map(c=>c.line.map(id=>c.roster.find(p=>p.id===id)).filter(Boolean));
  if(players.some(a=>a.length<11))throw new Error('Cada equipe precisa ter 11 titulares válidos.');
  const random=rngFor(options.seed||((home.i+1)*73856093^(away.i+1)*19349663^(options.round||1)*83492791));
  const plan=[clamp(Number(options.plan===undefined?1:options.plan),0,2),1];
  const state={
   minute:0,score:[0,0],shots:[0,0],possession:[0,0],saves:[0,0],passes:[0,0],tackles:[0,0],
   possessionTeam:0,carrier:6,ball:[50,50],positions:[],events:[],setPiece:null,
   pendingRestart:0,halfTime:false,finished:false,fouls:[0,0],cards:[{},{}],redCards:[[],[]],
   fatigue:[players[0].map(()=>0),players[1].map(()=>0)],plan
  };
  function direction(team,minute){return (team===0?1:-1)*(minute<=45?1:-1)}
  function linePositions(team,minute){
   const dir=direction(team,minute),ownX=dir===1?4.5:95.5,coords=formationCoords(clubs[team]);
   return coords.map((coord,i)=>{
    if(i===0)return [ownX,50];
    const advance=(89-coord[1])*.70+4;
    return [clamp(ownX+dir*advance,5,95),clamp(coord[0]*.80+10,8,92)];
   });
  }
  function allBase(minute){return [0,1].flatMap(t=>linePositions(t,minute))}
  function effectiveRating(p){for(let team=0;team<2;team++){const index=players[team].indexOf(p);if(index>=0)return Math.max(38,rating(p)-state.fatigue[team][index]*.52)}return rating(p)}
  function active(team,index){return !state.redCards[team].includes(index)}
  function tacticFor(team){
   if(team===0)return plan[0];
   const diff=state.score[1]-state.score[0];
   if(state.minute>65&&diff<0)return 2;
   if(state.minute>72&&diff>0)return 0;
   return 1;
  }
  function moveLimited(from,to,max){
   const d=dist(from,to);if(d<=max)return [clamp(to[0],3,97),clamp(to[1],3,97)];
   const f=max/d;return [clamp(from[0]+(to[0]-from[0])*f,3,97),clamp(from[1]+(to[1]-from[1])*f,3,97)];
  }
  function attackDepth(team,point){
   const d=direction(team,state.minute||1);
   return d===1?point[0]:100-point[0];
  }
  function targetPositions(team,ball,carrierIndex,minute){
   const base=[linePositions(0,minute),linePositions(1,minute)],all=copy(base[0]).concat(copy(base[1]));
   const attack=team,defend=1-team,dir=direction(attack,minute),depth=attackDepth(attack,ball),tactic=tacticFor(attack);
   for(let i=1;i<11;i++){
    if(!active(attack,i)){all[attack*11+i]=base[attack][i];continue}
    const p=players[attack][i],idx=attack*11+i;
    const advance=p.role==='ATA'?7:p.role==='MEI'?4:p.role==='LAT'?1:0;
    const lane=(i%3-1)*3;
    let tx=base[attack][i][0]+dir*(advance+(tactic===2?2:tactic===0?-2:0));
    let ty=base[attack][i][1]+(ball[1]-50)*.10+lane;
    if(p.role==='ATA')ty+=clamp((ball[1]-ty)*.12,-5,5);
    all[idx]=[clamp(tx,5,95),clamp(ty,6,94)];
   }
   const defDir=direction(defend,minute),retreat=clamp((depth-38)*.17,0,9);
   for(let i=1;i<11;i++){
    if(!active(defend,i)){all[defend*11+i]=base[defend][i];continue}
    const idx=defend*11+i,p=players[defend][i];
    let tx=base[defend][i][0]-dir*retreat;
    let ty=base[defend][i][1]+(ball[1]-base[defend][i][1])*.12;
    if(p.role==='ATA')tx+=defDir*2;
    all[idx]=[clamp(tx,5,95),clamp(ty,6,94)];
   }
   // Only the two closest defenders press. The rest keep their line and cover lanes.
   const press=[];
   for(let i=1;i<11;i++)if(active(defend,i))press.push({i,d:dist(state.positions[defend*11+i]||base[defend][i],ball)});
   press.sort((a,b)=>a.d-b.d);
   press.slice(0,2).forEach((v,n)=>{
    const idx=defend*11+v.i,from=state.positions[idx]||base[defend][v.i],amount=n===0?.43:.24;
    all[idx]=moveLimited(from,[from[0]+(ball[0]-from[0])*amount,from[1]+(ball[1]-from[1])*amount],n===0?7:4.5);
   });
   // Both goalkeepers remain anchored to their own goal line.
   all[0]=base[0][0];all[11]=base[1][0];
   if(carrierIndex!==null&&carrierIndex!==undefined){
    const idx=attack*11+carrierIndex;
    all[idx]=[clamp(ball[0]-dir*1.5,4,96),clamp(ball[1],5,95)];
   }
   // Players travel between tactical positions instead of snapping to a new line.
   for(let i=0;i<22;i++)if(i%11!==0)all[i]=moveLimited(state.positions[i]||all[i],all[i],8.5);
   all[0]=base[0][0];all[11]=base[1][0];
   return all;
  }
  function nearestOpponent(team,point,excludeKeeper){
   let best=null;
   for(let i=1;i<11;i++){
    if(!active(1-team,i))continue;
    const p=state.positions[(1-team)*11+i],d=dist(p,point);
    if(!best||d<best.distance)best={index:i,player:players[1-team][i],pos:p,distance:d};
   }
   return best;
  }
  function nearestKeeper(team){return players[1-team][0]}
  function chooseReceiver(team,carrier,targets,ball,dir){
   let best=null;
   for(let i=1;i<11;i++){
    if(i===carrier||!active(team,i))continue;
    const p=players[team][i],target=targets[team*11+i],advance=(target[0]-ball[0])*dir,d=dist(ball,target);
    if(d<5||d>43)continue;
    let open=35;
    for(let j=1;j<11;j++)if(active(1-team,j))open=Math.min(open,dist(target,state.positions[(1-team)*11+j]));
    const lanePoint=[];
    let laneRisk=0;
    for(let j=1;j<11;j++){
     if(!active(1-team,j))continue;
     const defender=state.positions[(1-team)*11+j],near=closestPointOnSegment(defender,ball,target),gap=dist(defender,near);
     if(gap<5.8)laneRisk=Math.max(laneRisk,5.8-gap);
    }
    const role=p.role==='ATA'&&advance>4?8:p.role==='MEI'?6:p.role==='LAT'?2:0;
    const score=advance*.58+Math.min(open,24)*.56+role+effectiveRating(p)*.08-d*.31-laneRisk*2.8;
    if(!best||score>best.score)best={index:i,player:p,target,score,distance:d,open,laneRisk};
   }
   return best;
  }
  function log(text,goalPlayer,team){
   if(goalPlayer)state.events.unshift([state.minute,text,goalPlayer.id,team]);
   else state.events.unshift([state.minute,text]);
   if(state.events.length>120)state.events.length=120;
  }
  function makeAction(from,to,ballFrom,ballTo,duration,event,extras){
   updateFatigue(from,to);state.positions=copy(to);state.ball=ballTo.slice();
   const result={
    minute:state.minute,from:copy(from),to:copy(to),ballFrom:ballFrom.slice(),ballTo:ballTo.slice(),
    duration:duration||1100,team:state.possessionTeam,carrier:state.carrier,
    score:state.score.slice(),shots:state.shots.slice(),possession:state.possession.slice(),
    saves:state.saves.slice(),passes:state.passes.slice(),tackles:state.tackles.slice(),
    events:state.events,event:event||null,setPiece:state.setPiece,shot:!!(extras&&extras.shot),
    finished:false
   };
   return result;
  }
  function eventData(team,kind,msg,actor){
   return {team,kind,msg,actor:actor||players[team][state.carrier]||players[team][6]};
  }
  function chooseKicker(team){
   let best={index:1,player:players[team][1],score:-1};
   for(let i=1;i<11;i++){
    if(!active(team,i))continue;
    const p=players[team][i],score=effectiveRating(p)+roleValue(p,'finish')*.75+(p.role==='MEI'?3:0);
    if(score>best.score)best={index:i,player:p,score};
   }
   return best;
  }
  function startSetPiece(type,team,spot,details,fromPositions,oldBall){
   const kicker=chooseKicker(team),dir=direction(team,state.minute);
   state.possessionTeam=team;state.carrier=kicker.index;state.ball=spot.slice();
   state.setPiece={type,stage:'whistle',side:team,kicker:kicker.index,spot:spot.slice(),dir,
    offender:details&&details.offender||null,card:details&&details.card||null,fromPositions:copy(fromPositions||state.positions),
    outcome:null,receiver:null,toPositions:null,ballTo:spot.slice()};
   const eventTeam=details&&details.offender?1-team:team;
   const ev=eventData(eventTeam,type==='penalty'?'Pênalti':type==='corner'?'Escanteio':'Falta',
    details&&details.msg|| (type==='penalty'?'Pênalti marcado.':type==='corner'?'Escanteio.':'Falta assinalada.'),details&&details.offender||players[team][state.carrier]);
   return makeAction(state.positions,state.positions,oldBall||spot,spot,type==='penalty'?900:800,ev);
  }
  function startFoul(team,duel,ball){
   const opponent=1-team,penalty=attackDepth(team,ball)>75&&ball[1]>20&&ball[1]<80;
   const dir=direction(team,state.minute);
   const spot=penalty?[dir===1?88:12,50]:[
    clamp((ball[0]+duel.pos[0])*.5,4,96),
    clamp((ball[1]+duel.pos[1])*.5,4,96)
   ];
   const severity=duel.distance<3.5;
   const prior=state.cards[opponent][duel.index]||0;
   let card=null;
   const discipline=effectiveRating(duel.player)-effectiveRating(players[team][state.carrier]);
   if(prior>=1&&random()<.12)card='Cartão vermelho';
   else if(!prior&&random()<clamp(.12+(5.8-duel.distance)*.045+discipline*.0015,.10,.34)){
    card='Cartão amarelo';state.cards[opponent][duel.index]=1;
   }
   if(card==='Cartão vermelho')state.redCards[opponent].push(duel.index);
   state.fouls[opponent]++;
   log('Falta de '+duel.player.name+' em '+players[team][state.carrier].name+(card?' · '+card:'')); 
   return startSetPiece(penalty?'penalty':'free-kick',team,spot,{offender:duel.player,card,
    msg:penalty?'Pênalti por falta de '+duel.player.name+'.':'Falta de '+duel.player.name+' em '+players[team][state.carrier].name+'.'},state.positions,ball);
  }
  function updateFatigue(from,to){
   for(let team=0;team<2;team++)for(let i=0;i<11;i++){
    const idx=team*11+i,travel=dist(from[idx],to[idx]);
    state.fatigue[team][i]=clamp(state.fatigue[team][i]+travel*.018,0,22);
   }
  }
  function resolveShot(team,shooter,ball,depth,pressure,from,to){
   state.shots[team]++;
   const keeper=players[1-team][0],finishing=effectiveRating(shooter)+roleValue(shooter,'finish'),keeping=effectiveRating(keeper)+roleValue(keeper,'defend')+7;
   const angle=Math.abs(ball[1]-50),planBonus=(tacticFor(team)-1)*.025;
   const probability=clamp(.18+(depth-68)*.010+(finishing-keeping)*.004+planBonus-pressure*.012-angle*.0028,.035,.56);
   const goal=random()<probability;
   const target=[direction(team,state.minute)===1?99:1,clamp(50+(ball[1]-50)*.18+(random()-.5)*10,42,58)];
   if(goal){
    state.score[team]++;state.pendingRestart=1-team;state.possessionTeam=1-team;state.carrier=6;
    log('GOL! '+shooter.name+' finaliza e marca.',shooter,team);
    const restart=allBase(state.minute);
    for(let i=0;i<22;i++)restart[i]=moveLimited(from[i],restart[i],18);
    restart[team*11+9]=moveLimited(from[team*11+9],[50-direction(team,state.minute)*2,50],18);
    return makeAction(from,restart,ball,target,1450,eventData(team,'Gol','Gol de '+shooter.name+'.',shooter),{shot:true});
   }
   const saved=random()<clamp(.48+(keeping-finishing)*.004-pressure*.005,.22,.82);
   if(saved){
    state.saves[1-team]++;state.possessionTeam=1-team;state.carrier=0;
    const keeperPos=linePositions(1-team,state.minute)[0];
    const toKeeper=copy(to);toKeeper[(1-team)*11]=[direction(1-team,state.minute)===1?5:95,clamp(target[1],43,57)];
    log('Defesa de '+keeper.name+' na finalização de '+shooter.name+'.');
    return makeAction(from,toKeeper,ball,target,1350,eventData(1-team,'Defesa',keeper.name+' defende a finalização.',keeper),{shot:true});
   }
   // A blocked attempt close to the goal may end in a corner, but only after a defender gets between ball and goal.
   const blocker=nearestOpponent(team,ball,false);
   if(depth>68&&blocker&&blocker.distance<10&&random()<.52){
    const corner=[direction(team,state.minute)===1?96:4,ball[1]<50?4:96];
    return startSetPiece('corner',team,corner,{msg:'A defesa desvia. Escanteio.'},from,ball);
   }
   state.possessionTeam=1-team;state.carrier=0;
   const goalKick=[direction(1-team,state.minute)===1?5:95,50];
   const toKick=allBase(state.minute);
   for(let i=0;i<22;i++)if(i%11!==0)toKick[i]=moveLimited(from[i],toKick[i],12);
   log('Finalização de '+shooter.name+' para fora. Tiro de meta.');
   return makeAction(from,toKick,ball,target,1250,eventData(1-team,'Tiro de meta','Tiro de meta para '+clubs[1-team].name+'.',keeper),{shot:true});
  }
  function takeAction(){
   const minute=state.minute,team=state.possessionTeam,op=1-team,carrier=state.carrier;
   const from=copy(state.positions),ball=state.ball.slice(),p=players[team][carrier];
   const dir=direction(team,minute),depth=attackDepth(team,ball),targets=targetPositions(team,ball,carrier,minute);
   const closest=nearestOpponent(team,ball,true),pressure=closest?closest.distance:30;
   // A foul only exists when a real opponent is close enough to challenge the ball carrier.
   const duel=closest&&closest.distance<=5.8?closest:null;
   const shotScore=depth>65?((depth-65)*.83)+(p.role==='ATA'?10:p.role==='MEI'?4:0)+effectiveRating(p)*.055-Math.abs(ball[1]-50)*.19-pressure*.8+(tacticFor(team)-1)*2:-100;
   const receiver=chooseReceiver(team,carrier,targets,ball,dir);
   const passScore=receiver?receiver.score+effectiveRating(p)*.04:-100;
   const lanePoint=[ball[0]+dir*5,ball[1]];
   let lane=32;
   for(let i=1;i<11;i++)if(active(op,i))lane=Math.min(lane,dist(state.positions[op*11+i],lanePoint));
   const carryScore=6+Math.min(lane,16)*.35+(depth<82?4:0)+(tacticFor(team)-1)*1.4-pressure*.3;
   let action='carry';
   if(shotScore>Math.max(passScore,carryScore)+1.5)action='shot';
   else if(receiver&&passScore>carryScore+1.2)action='pass';
   if(duel){
    // Contact is checked before a shot, so a real challenge inside the area can become a penalty.
    const foulProbability=clamp(.045+(5.8-duel.distance)*.055+(effectiveRating(duel.player)-effectiveRating(p))*.0018,.03,.19);
    if(random()<foulProbability)return startFoul(team,duel,ball);
    if(action!=='shot'){
     const tackleProbability=clamp(.20+(5.8-duel.distance)*.075+(effectiveRating(duel.player)-effectiveRating(p))*.003,.14,.62);
     if(random()<tackleProbability){
      state.tackles[op]++;state.possessionTeam=op;state.carrier=duel.index;
      const tackleBall=[(ball[0]+duel.pos[0])*.5,(ball[1]+duel.pos[1])*.5];
      const to=targetPositions(op,tackleBall,duel.index,minute);to[op*11+duel.index]=[tackleBall[0]-direction(op,minute)*1.5,tackleBall[1]];
      log(duel.player.name+' desarma '+p.name+'.');
      return makeAction(from,to,ball,tackleBall,920,eventData(op,'Desarme',duel.player.name+' recupera a bola.',duel.player));
     }
    }
   }
   if(action==='shot')return resolveShot(team,p,ball,depth,pressure,from,targets);
   if(action==='pass'&&receiver){
    const d=receiver.distance,accuracy=clamp(.83+(effectiveRating(p)-70)*.004+(effectiveRating(receiver.player)-70)*.002-d*.0035-receiver.laneRisk*.055,.49,.96);
    if(random()<accuracy){
     const to=targets;to[team*11+receiver.index]=[receiver.target[0]-dir*1.2,receiver.target[1]];
     state.possessionTeam=team;state.carrier=receiver.index;state.passes[team]++;
     log(p.name+' toca para '+receiver.player.name+'.');
     return makeAction(from,to,ball,receiver.target,clamp(850+d*13,850,1450),eventData(team,'Passe',p.name+' toca para '+receiver.player.name+'.',p));
    }
    const interceptor=nearestOpponent(team,receiver.target,false);
    if(interceptor){
     const point=closestPointOnSegment(state.positions[op*11+interceptor.index],ball,receiver.target);
     state.possessionTeam=op;state.carrier=interceptor.index;state.tackles[op]++;
     const to=targetPositions(op,point,interceptor.index,minute);
     const interceptPos=moveLimited(from[op*11+interceptor.index],[point[0]-direction(op,minute)*1.2,point[1]],8.5);
     to[op*11+interceptor.index]=interceptPos;
     log(interceptor.player.name+' intercepta o passe de '+p.name+'.');
     return makeAction(from,to,ball,point,1050,eventData(op,'Interceptação',interceptor.player.name+' intercepta o passe.',interceptor.player));
    }
   }
   // Carry into space. The ball carrier advances while support and defensive lines keep their shape.
   let lateral=0;
   if(closest)lateral=ball[1]<closest.pos[1]?-1.8:1.8;
   const advance=clamp(2.4+(effectiveRating(p)-65)*.045+random()*1.3,2.1,4.6);
   const nextBall=[clamp(ball[0]+dir*advance,3,97),clamp(ball[1]+lateral+(50-ball[1])*.035,4,96)];
   const to=targets;to[team*11+carrier]=[nextBall[0]-dir*1.4,nextBall[1]];
   state.possessionTeam=team;state.carrier=carrier;
   log(p.name+' conduz a bola.');
   return makeAction(from,to,ball,nextBall,clamp(780+advance*95,850,1280),eventData(team,'Condução',p.name+' conduz a bola.',p));
  }
  function chooseCornerReceiver(team,targets,spot){
   let best=null;
   for(let i=7;i<11;i++){
    if(!active(team,i))continue;
    const p=players[team][i],pos=targets[team*11+i],d=dist(pos,spot);
    const score=effectiveRating(p)+roleValue(p,'header')*2-d*.28+(p.role==='ATA'?9:0);
    if(!best||score>best.score)best={index:i,player:p,pos,score};
   }
   return best||{index:9,player:players[team][9],pos:targets[team*11+9],score:0};
  }
  function getStats(){return {score:state.score.slice(),shots:state.shots.slice(),possession:state.possession.slice(),saves:state.saves.slice(),passes:state.passes.slice(),tackles:state.tackles.slice()}}
  function initial(){
   if(!state.positions.length){
    state.positions=allBase(1);
    state.positions[6]=[48.4,50];
    state.positions[17]=[51.6,50];
   }
   return {minute:0,from:copy(state.positions),to:copy(state.positions),ballFrom:[50,50],ballTo:[50,50],
    duration:450,team:0,carrier:6,score:state.score.slice(),shots:state.shots.slice(),possession:state.possession.slice(),
    saves:state.saves.slice(),passes:state.passes.slice(),tackles:state.tackles.slice(),events:state.events,event:null,setPiece:null,shot:false,finished:false};
  }
  function step(){
   if(state.finished)return {finished:true,score:state.score.slice()};
   if(state.minute>=90){state.finished=true;return {finished:true,score:state.score.slice()}}
   if(state.minute===45&&!state.halfTime){
    state.halfTime=true;state.possessionTeam=1;state.carrier=6;state.pendingRestart=1;state.ball=[50,50];
    const from=copy(state.positions),to=allBase(46);to[17]=[51.6,50];
    state.positions=copy(to);log('INTERVALO. As equipes trocaram de lado.');
    return makeAction(from,to,[50,50],[50,50],3200,eventData(1,'Intervalo','Intervalo. Os times trocaram de lado e mudaram a direção do ataque.',players[1][6]));
   }
   state.minute++;
   if(state.pendingRestart!==null){
    const team=state.pendingRestart;state.pendingRestart=null;state.possessionTeam=team;state.carrier=6;
    const from=copy(state.positions),to=allBase(state.minute),dir=direction(team,state.minute);
    for(let i=0;i<22;i++)if(i%11!==0)to[i]=moveLimited(from[i],to[i],12);
    to[team*11+6]=moveLimited(from[team*11+6],[50-dir*1.7,50],12);to[(1-team)*11+6]=moveLimited(from[(1-team)*11+6],[50+dir*1.7,50],12);
    state.positions=copy(to);state.ball=[50,50];state.possession[team]++;
    log('Saída de bola de '+clubs[team].name+'.');
    return makeAction(from,to,[50,50],[50,50],900,eventData(team,'Reinício','Saída de bola de '+clubs[team].name+'.',players[team][6]));
   }
   state.possession[state.possessionTeam]++;
   return takeAction();
  }
  function prepareSetPiece(){
   const sp=state.setPiece;if(!sp||sp.stage!=='whistle')return null;
   const team=sp.side,op=1-team,dir=sp.dir,[x,y]=sp.spot,from=copy(state.positions),to=copy(state.positions);
   sp.stage='setup';
   if(sp.type==='free-kick'){
    const depth=dir===1?x:100-x;
    if(depth>52&&Math.abs(y-50)<34){
     const wallX=clamp(x+dir*6.2,5,95),wallY=clamp(y,16,84);
     [1,2,3,4].forEach((idx,n)=>{if(active(op,idx))to[op*11+idx]=[wallX,clamp(wallY+(n-1.5)*3.4,8,92)]});
    }
    [7,8,9,10].forEach((idx,n)=>{
     if(!active(team,idx)||idx===sp.kicker)return;
     to[team*11+idx]=[clamp(x+dir*(depth>52?11:7),5,95),clamp(35+n*10,8,92)];
    });
   }else if(sp.type==='corner'){
    [7,8,9,10].forEach((idx,n)=>{
     if(active(team,idx))to[team*11+idx]=[clamp(x-dir*(13+n*1.5),5,95),clamp(30+n*13,8,92)];
    });
    [1,2,3,4].forEach((idx,n)=>{
     if(active(op,idx))to[op*11+idx]=[clamp(x-dir*8,5,95),clamp(32+n*12,8,92)];
    });
   }else if(sp.type==='penalty'){
    to[op*11]=[dir===1?96:4,50];
    to[team*11+sp.kicker]=[clamp(x-dir*2.8,5,95),50];
    [1,2,3,4,5,6,7,8,9,10].forEach(idx=>{
     if(idx!==sp.kicker){to[team*11+idx]=[clamp(dir===1?72:28,5,95),clamp(10+idx*7,5,95)];to[op*11+idx]=[clamp(dir===1?72:28,5,95),clamp(10+idx*7,5,95)]}
    });
   }
   to[team*11+sp.kicker]=[clamp(x-dir*2.2,4,96),clamp(y+2.2,4,96)];
   state.positions=copy(to);state.ball=[x,y];sp.toPositions=copy(to);
   const ev=eventData(team,'Preparação',players[team][sp.kicker].name+' se posiciona para a cobrança.',players[team][sp.kicker]);
   return makeAction(from,to,[x,y],[x,y],1850,ev);
  }
  function executeSetPiece(){
   const sp=state.setPiece;if(!sp||sp.stage!=='setup')return null;
   const team=sp.side,op=1-team,dir=sp.dir,k=sp.kicker,p=players[team][k],from=copy(state.positions),to=copy(state.positions),spot=sp.spot.slice();
   sp.stage='flight';let ballTo,kind,msg,outcome,shot=false,actor=p,actorTeam=team,duration=1450;
   if(sp.type==='penalty'){
    const keeper=players[op][0],prob=clamp(.71+(effectiveRating(p)-effectiveRating(keeper))*.006+roleValue(p,'finish')*.002,.56,.88);
    const goal=random()<prob;ballTo=[dir===1?99:1,clamp(50+(random()-.5)*13,43,57)];shot=true;
    if(goal){state.score[team]++;state.pendingRestart=op;kind='Gol';msg='GOL DE PÊNALTI! '+p.name+' converte a cobrança.';outcome='goal';log(msg,p,team)}
    else{state.saves[op]++;state.possessionTeam=op;state.carrier=0;kind='Defesa';msg=players[op][0].name+' defende o pênalti de '+p.name+'.';outcome='save';actor=players[op][0];actorTeam=op;log(msg)}
    duration=1500;
   }else if(sp.type==='corner'){
    const receiver=chooseCornerReceiver(team,to,spot),keeper=players[op][0];
    ballTo=[clamp(receiver.pos[0],5,95),clamp(receiver.pos[1],8,92)];
    const header=clamp(.34+(effectiveRating(receiver.player)+roleValue(receiver.player,'header')-effectiveRating(keeper))*.006,.15,.65);
    const goal=random()<header*.30;
    if(goal){state.score[team]++;state.pendingRestart=op;kind='Gol';msg='GOL DE CABEÇA! '+receiver.player.name+' aproveita o escanteio.';outcome='goal';actor=receiver.player;log(msg,receiver.player,team)}
    else{state.possessionTeam=op;state.carrier=0;kind='Escanteio cobrado';msg=p.name+' cobra o escanteio. A defesa afasta a bola.';outcome='clearance';log(msg)}
    sp.receiver=receiver.index;to[team*11+receiver.index]=ballTo.slice();shot=true;duration=1450;
   }else{
    const depth=dir===1?spot[0]:100-spot[0],central=Math.abs(50-spot[1])<27;
    const direct=depth>62&&central&&random()<.55;
    if(direct){
     const keeper=players[op][0],prob=clamp(.16+(depth-62)*.009+(effectiveRating(p)+roleValue(p,'finish')-effectiveRating(keeper))*.004,.06,.43);
     const goal=random()<prob;ballTo=[dir===1?99:1,clamp(50+(spot[1]-50)*.2+(random()-.5)*12,41,59)];shot=true;
     if(goal){state.score[team]++;state.pendingRestart=op;kind='Gol';msg='GOL DE FALTA! '+p.name+ ' acerta a cobrança.';outcome='goal';log(msg,p,team)}
     else{state.saves[op]++;state.possessionTeam=op;state.carrier=0;kind='Defesa';msg=players[op][0].name+' defende a cobrança de falta.';outcome='save';actor=players[op][0];actorTeam=op;log(msg)}
    }else{
     const receiver=chooseCornerReceiver(team,to,spot),r=receiver||{index:9,player:players[team][9],pos:to[team*11+9]};
     ballTo=[clamp(r.pos[0],5,95),clamp(r.pos[1],8,92)];sp.receiver=r.index;
     to[team*11+r.index]=ballTo.slice();state.possessionTeam=team;state.carrier=r.index;
     kind='Cobrança';msg=p.name+' levanta a falta para '+r.player.name+'.';outcome='pass';log(msg);
     shot=true;duration=1400;
    }
   }
   sp.outcome=outcome;sp.ballTo=ballTo.slice();sp.toPositions=copy(to);
   state.positions=copy(to);state.ball=ballTo.slice();
   return makeAction(from,to,spot,ballTo,duration,eventData(actorTeam,kind,msg,actor),{shot});
  }
  function completeSetPiece(){
   const sp=state.setPiece;if(!sp)return;
   state.positions=copy(sp.toPositions||state.positions);state.ball=(sp.ballTo||sp.spot).slice();
   if(sp.outcome==='pass'){state.possessionTeam=sp.side;state.carrier=sp.receiver}
   if(sp.outcome==='save'||sp.outcome==='clearance'){state.possessionTeam=1-sp.side;state.carrier=0}
   state.setPiece=null;
  }
  function refreshLineup(team,club){
   players[team]=club.line.map(id=>club.roster.find(p=>p.id===id)).filter(Boolean);
   if(players[team].length!==11)throw new Error('Escalação inválida após substituição.');
  }
  function setPlan(value){plan[0]=clamp(Number(value)||0,0,2)}
  function stats(){return getStats()}
  function simulate(){
   let guard=0;
   while(!state.finished&&guard++<180){
    if(state.setPiece){
     if(state.setPiece.stage==='whistle')prepareSetPiece();
     else if(state.setPiece.stage==='setup')executeSetPiece();
     else completeSetPiece();
    }else step();
   }
   state.finished=true;
   return {home:state.score[0],away:state.score[1],events:state.events.slice(),stats:getStats(),minutes:state.minute};
  }
  state.positions=allBase(1);state.positions[6]=[48.4,50];state.positions[17]=[51.6,50];
  return {state,initial,step,prepareSetPiece,executeSetPiece,completeSetPiece,refreshLineup,setPlan,stats,simulate};
 }
 root.FarofaMatchEngine={create,simulate:function(home,away,options){return create(home,away,options).simulate()}};
})(typeof window!=='undefined'?window:globalThis);