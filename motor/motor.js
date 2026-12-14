'use strict';
Farofa.simular=(function(){
const pi=Math.PI,{sin,cos,hypot,abs,min,max,round,floor}=Math,cl=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,f)=>a+(b-a)*f,ease=f=>f*f*(3-2*f);
const smooth=x=>ease(cl(x)),pulse=(x,a,b,c)=>smooth((x-a)/(b-a))*smooth((c-x)/(c-b)),angle=Math.atan2,turn=(a,b,v)=>a+angle(sin(b-a),cos(b-a))*v;
const team=n=>n<=11?0:1,no=n=>(n-1)%11+1,ids=Array.from({length:22},(_,i)=>i+1),hz=20,limit=360*hz;
const shape=[[0,0],[2,0],[28,-21],[25,-7],[25,7],[28,21],[39,0],[51,-17],[41,11],[52,0],[43,-10],[51,17]];

function simulate(key,clubs=[{},{}],options={}){
 let state=key,rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 for(let j=0;j<9;j++)rand();
 const rls={...Farofa.config,...options},skill=Farofa.nota;
 let weather=Farofa.clima(rand,options.clima), added=[0,0], halfEnd=180, stopped=0;
 const plans=clubs.map((c,i)=>Farofa.equipe(c,i,rand,rls));
 const tracks={},logs=[],frames=[],actions={},touch=[],stats=[Array(13).fill(0),Array(13).fill(0)],scores=[0,0];
 let actors=ids.map(n=>{tracks[n]=[];actions[n]=[];return {n,i:no(n),team:team(n),...Farofa.atleta(clubs[team(n)].elenco?.[no(n)-1],clubs[team(n)],plans[team(n)].contexto,rand),pace:7}});
 let celebration=null;
 let loose=null,strictness=rand()*.22-.11;
 let time=0,half=1,owner,flight,hold=0,bx,by,bz,resetAt=0,next=0,phase=0,notice='',until=0,prevOwner=0,segment=0,dead=0,setPlay='',corner=0,lastSlide=-5;
 const crew=[23,24,25].map(n=>{tracks[n]=[];actions[n]=[];return {n,x:-56,y:n===23?6:n===24?-35.3:35.3,face:0,phase:0}});
 function awardCorner(dir,y){
 resetAt=time+1.25;corner=y<0?-1:1;next=flight.side;flight.out=true;
 flight.exit=[dir>0?.8:-105.8,corner*(6+rand()*4)];flight.hit=[bx,by,bz];record('DESVIO',1.25)
 }
 function setupCorner(){
 segment++;resetAt=0;let d=actors[next*11].d,end=d>0?0:-105;
 let taker=actors.filter(a=>!a.off&&a.team===next&&a.i>1).sort((a,b)=>skill(b,1)-skill(a,1))[0];
 for(let a of actors){
 let attacking=a.team===next;
 let far=attacking&&a.i<5,dist=far?37+a.i*4:attacking?6+rand()*8:5+rand()*7;
 a.x=end-d*dist;a.y=cl((a.i-6)*3+(attacking?-1:1),-20,20);
 if(a.i===1){a.x=end-d*(attacking?99:1.3);a.y=attacking?0:corner}
 a.face=angle(corner*34-a.y,end-a.x);a.u=a.v=0
 }
 take(taker);bx=end-d*.38;by=corner*33.55;bz=.12;taker.x=end-d*.42;taker.y=corner*33.95;taker.face=angle(-by,-d*9);
 dead=time+1.42;setPlay='corner';corner=0;stats[next][5]++;record('ESCANTEIO',1.42)
 }
 function crossBall(exempt=false){
 let a=owner,d=a.d,end=d>0?0:-105,side=a.team;
 let targets=actors.filter(b=>!b.off&&b.team===side&&b!==a&&b.i>1).sort((l,r)=>hypot(l.x-end+8*d,l.y)-hypot(r.x-end+8*d,r.y));
 let to=targets.find(b=>exempt||!isOffside(b,d))||targets[0],error=(1-skill(a,1)/100)*5+cl((3-nearest(a.x,a.y,1-side)[1])/3)*2+(weather.erro-1)*2,tx=cl(to.x+d*cl(abs(end-to.x)-6,-2,4)+(rand()-.5)*error,-103,-2),ty=cl(to.y*.67+(rand()-.5)*error,-33,33),duration=cl(hypot(tx-bx,ty-by)/16,1.13,2.26);
 act(a,'kick',time,angle(ty-a.y,tx-a.x));stats[side][2]++;stats[side][4]++;
 flight={a,to,offside:!exempt&&isOffside(to,d),side,tx,ty,duration,t:time,x:bx,y:by,loft:3.35,high:true};
 owner=null;record('CRUZAMENTO',duration)
 }
 function record(s,d=1.35){notice=s;until=time+d;logs.push({t:time,s})}
 function act(a,kind,t=time,dir=0){actions[a.n].push({kind,t,dir})}
 function take(a){a.dribbleUntil=0;loose=null;owner=a;hold=time;flight=null;act(a,'get');touch.push([time,time,a.n]);}
 function restart(who,goalKick=false){
 segment++;celebration=null;dead=0;corner=0;setPlay="";resetAt=0;prevOwner=0;
 for(let a of actors){
 if(goalKick){a.runup=null;a.dribbleUntil=0;a.u=a.v=0;continue;}
 a.freeze=0;a.dribbleUntil=0;a.breakUntil=-1;a.runup=null;let side=(a.team===0?1:-1)*(half===1?1:-1);a.d=side;
 a.x=-52.5+side*(shape[a.i][0]-52.5-(a.team!==who&&a.i>=7?8:0));
 a.y=shape[a.i][1]*side;a.u=a.v=0;a.face=side===1?0:pi;a.phase=rand()
 }
 take(goalKick?actors[who*11]:actors.find(a=>a.team===who&&!a.off&&a.i===9)||actors.find(a=>a.team===who&&!a.off&&a.i>1));if(!goalKick){owner.x=-52.5-owner.d*.36;owner.y=0}bx=goalKick?owner.x:-52.5;by=0;bz=.12;
 if(goalKick){let a=owner;bx=a.d>0?-99.5:-5.5;by=rand()<.5?-9.16:9.16;a.x=a.d>0?-104.4:-.6;a.y=by;a.runup={x:bx+a.d*1.2,y:by,start:time+.15,end:time+2.2};dead=time+2.2;setPlay='goalKick';}
 record(goalKick?'TIRO DE META':time===0?'INÍCIO':half===2?'2º TEMPO':'REINÍCIO')
 }
 function nearest(x,y,side,exclude){
 let best,dist=1e4;for(let a of actors)if(!a.off&&a.team===side&&a!==exclude&&a.i!==1){let d=hypot(x-a.x,y-a.y);if(d<dist){best=a;dist=d}}
 return [best,dist]
 }
 function kick(to,shoot,header=false,penalty=false,exempt=false){
 let a=owner,d=a.d,tx,ty,duration,loft,save=false,miss=false,keeper,side=a.team;
 if(shoot){
 stats[side][1]++;keeper=actors[(1-side)*11];
 let far=abs(a.x-(d>0?0:-105)),range=hypot(far,a.y);
 let accuracy=header?skill(a,0)*.55+skill(a,8)*.45-18*(1-(a.headerQuality??.5)):skill(a,0),pressure=penalty?0:cl((3-nearest(a.x,a.y,1-side)[1])/3);
 miss=rand()<cl((penalty?.095:rls.erroChute+range*.009+.1*pressure)+(70-accuracy)*.005+(weather.erro-1)*.09,.045,.61);
 ty=(rand()<.5?-1:1)*(miss?4+rand()*2:.55+rand()*2.79);
 save=!miss&&rand()<cl((penalty?.18:rls.defesa+range*.013-abs(ty)*.045)+(skill(keeper,9)-accuracy)*.008,.08,.92);
 tx=d>0?.45:-105.45;if(save)tx=keeper.x;
 duration=max(.24,hypot(tx-bx,ty-by)/(19+rand()*6));
 loft=.055+rand()*1.92;
 if(save)ty=keeper.y+cl(ty-keeper.y,-2.02,2.02);
 let lateral=abs(ty-keeper.y),style=lateral<.94?(loft<.68?'scoop':loft>1.52?'reach':'chest'):(loft<.76?'low':loft>1.42?'high':'stretch');
 if(style==='scoop')loft=.19;if(style==='chest')loft=1.09;
 let diveAt=time+Math.ceil(duration*hz)/hz-.37;
 actions[keeper.n].push({kind:'dive',style,t:diveAt,dir:(ty-keeper.y)*keeper.d<0?1:-1,save,point:[tx,ty,.12+loft]});
 record('CHUTE',duration);if(header){stats[side][6]++;record('CABEÇADA',duration)}
 }else{
 stats[side][2]++;let dt=hypot(to.x-bx,to.y-by)/18;
 tx=cl(to.x+to.u*dt*.7,-103,-2);ty=cl(to.y+to.v*dt*.7,-31,31);
 let err=cl((94-skill(a,1))*.018+.45*cl(2-nearest(bx,by,1-side)[1]),.04,1.6);
 tx=cl(tx+(rand()-.5)*err*dt*2*weather.erro,-104,-1);ty+=(rand()-.5)*err*dt*2*weather.erro;
 let dist=hypot(tx-bx,ty-by);duration=max(.35,dist/((15+rand()*5)*weather.bola));loft=dist>23?2.9:.13+rand()*.12
 }
 act(a,header?'header':'kick',time,angle(ty-a.y,tx-a.x));
 let offside=to&&!exempt&&isOffside(to,d);
 prevOwner=a.n;flight={a,to,offside,shoot,header,keeper,side,save,miss,tx,ty,loft,duration,t:time,x:bx,y:by};owner=null
 }
 function choosePass(a){
 let best,top=-1e5;
 for(let b of actors){
 if(b.off||time<b.freeze||b===a||a.team!==b.team||b.i===1)continue;
 let dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy);if(len<4||len>39||isOffside(b,a.d))continue;
 let gap=nearest(b.x,b.y,1-a.team)[1],lane=10;
 for(let c of actors)if(!c.off&&c.team!==a.team){
 let f=((c.x-a.x)*dx+(c.y-a.y)*dy)/(len*len);
 if(f>.08&&f<.96)lane=min(lane,hypot(c.x-a.x-f*dx,c.y-a.y-f*dy))
 }
 let plan=plans[a.team];
 let vision=skill(a,7), urgency=cl((time-230)/120)*cl(scores[1-a.team]-scores[a.team],-1,1);
 let value=(time<b.breakUntil?6:0)+dx*a.d*(.84*plan.vertical+urgency*.24)+(abs(b.y)>16?(plan.largura-1)*22:0)-(b.n===prevOwner?4:0)-(isOffside(b,a.d)?cl((vision-45)*.18,1,10):0)+(abs(a.y)<16&&(b.i===7||b.i===11)&&dx*a.d>0?4:0)-abs(len-14)*.5+min(gap,7)*.94+min(lane,3)*1.7-(lane<1.55&&len<23?22:0)-abs(b.y)*.12+rand()*(13-.09*vision);
 if(lane<1.1&&len<23&&nearest(a.x,a.y,1-a.team)[1]>2.1)continue;
 if(value>top){best=b;top=value}
 }
 return best||((setPlay||time-hold>2.9)?nearest(a.x,a.y,a.team,a)[0]:null)
 }
 function line(side,d){
 return actors.filter(a=>!a.off&&a.team===side).map(a=>a.x*d).sort((a,b)=>b-a)[1]
 }
 function isOffside(a,d){return a.x*d>max(-52.5*d,bx*d,line(1-a.team,d))+.1}
 function freeBall(f){
 loose={side:f.side,u:(f.tx-f.x)/f.duration*.24,v:(f.ty-f.y)/f.duration*.24};
 flight=null;owner=null;record('SOBRA',.62)
 }
 function stoppage(a,type){
 segment++;setPlay=type;dead=time+1.68;take(a);let d=a.d,end=d>0?0:-105;
 if(type==='penalty'){
 bx=end-11*d;by=0;
 for(let b of actors)if(b!==a&&!b.off){
 if(b.i===1&&b.team!==a.team){b.x=end-d*.35;b.y=0}
 else if(abs(b.x-end)<21){b.x=end-d*(21+rand()*4);b.y=(b.i-6)*2.4}
 }
 }else if(type==='free'&&abs(end-bx)<40){
 let ang=angle(-by,end-bx);
 let wall=actors.filter(b=>!b.off&&b.team!==a.team&&b.i>1).sort((u,v)=>hypot(u.x-bx,u.y-by)-hypot(v.x-bx,v.y-by));
 wall.slice(0,abs(by)>18?2:3).forEach((b,i)=>{b.x=bx+9.15*cos(ang)-(i-1)*.8*sin(ang);b.y=by+9.15*sin(ang)+(i-1)*.8*cos(ang);b.face=ang+pi})
 }
 if(type==='free'||type==='offside'){
 if(type==='free'&&abs(end-bx)<42){let targets=actors.filter(b=>!b.off&&b.team===a.team&&b!==a&&b.i>=6);targets.forEach((b,i)=>{b.x=cl(end-d*(8+Math.floor(i/3)*6),-102,-3);b.y=(i%3-1)*7;b.u=b.v=0;});let markers=actors.filter(b=>!b.off&&b.team!==a.team&&b.i>1).sort((l,r)=>hypot(l.x-bx,l.y-by)-hypot(r.x-bx,r.y-by)).slice(3);markers.forEach((b,i)=>{let t=targets[i%targets.length];if(t){b.x=cl(t.x+d*1.8,-103,-2);b.y=cl(t.y+(i%2?1.8:-1.8),-30,30);b.u=b.v=0;}});}
 if(52.5+(bx+52.5)*d<48){for(const b of actors)if(b!==a&&!b.off&&b.team===a.team&&b.i>1){let base=shape[b.i];b.x=cl(bx+d*(b.i<6?12+(b.i%2)*9:b.i<9?30:48),-102,-3);b.y=cl(base[1]*1.45+(b.i%2?4:-4),-30,30);b.u=b.v=0;}}
 for(const b of actors)if(!b.off&&b.team!==a.team){
 let dx=b.x-bx,dy=b.y-by,dist=hypot(dx,dy);
 if(dist<9.15){if(dist<.01){dx=-d;dy=0;dist=1}b.x=cl(bx+dx/dist*9.2,-104.65,-.35);b.y=cl(by+dy/dist*9.2,-32,32)}
 }
 a.runup={x:bx-d*.42,y:by,start:time+.75,end:dead};a.x=cl(bx-d*3.2,-104.65,-.35);a.y=by;
 }else if(type==='throw'){a.x=bx;a.y=Math.sign(by)*34.25;a.u=a.v=0;dead=time+2.2;act(a,'throw',dead,angle(-by,0));}else{a.x=bx-d*.42;a.y=by}
 a.face=type==='throw'?angle(-by,0):angle(-by,end-bx);bz=type==='throw'?.95:.12
 }
 function foul(a,b,range){
 let pen=abs((a.d>0?0:-105)-bx)<=16.5&&abs(by)<=20.16;
 stats[b.team][7]++;
 let card=Farofa.disciplina(b,rand(),rand,rls);
 record('FALTA',1.65);
 if(card&& (card==='AMARELO'||actors.filter(p=>p.team===b.team&&!p.off).length>7)){
 if(card!=='VERMELHO')stats[b.team][8]++;
 if(card!=='AMARELO'){b.off=true;stats[b.team][9]++}
 record(card,1.6);logs[logs.length-1].player=b.n
 }
 if(pen){stats[a.team][10]++;stoppage(actors.filter(v=>!v.off&&v.team===a.team&&v.i>1).sort((u,v)=>skill(v,0)-skill(u,0))[0],'penalty');record('PÊNALTI',1.68)}
 else if(!card&&range<25&&rand()<rls.vantagem){record('VANTAGEM');lastSlide=time}
 else stoppage(a,'free')
 }
 for(let step=0;step<=Math.round(halfEnd*hz)+(half===1?180*hz:0);step++){
 time=step/hz;
 if(step===0)restart(0);else if(half===1&&time>=halfEnd){half=2;halfEnd=time+180;stopped=0;restart(1);if(!options.clima&&rand()<.35)weather=Farofa.clima(rand)}else if(resetAt&&time>=resetAt){if(corner)setupCorner();else restart(next,!!flight?.miss)}
 if((resetAt||time<dead)&&stopped<24){let extra=(celebration?.style?.length? .35:.22)/hz;stopped+=extra;added[half-1]+=extra;halfEnd+=extra;}
 let side=owner?owner.team:(loose||flight).side,d=(side===0?1:-1)*(half===1?1:-1),progress=52.5+(bx+52.5)*d;
 if(!resetAt)stats[side][3]++;
 let [press,gap]=nearest(bx,by,1-side),second=nearest(bx,by,1-side,press)[0];
 let age=time-hold,urgency=cl((time-228)/110)*cl(scores[1-side]-scores[side],-1,1);
 let plan=plans[side];
 // The striker times a run off the second-last defender. Awareness affects the margin.
 let lastDefender=line(1-side,d),runner=actors[side*11+8];
 if(owner&&owner!==runner&&!runner.off&&time>=dead&&!resetAt&&progress>41&&progress<88&&
    age<.105&&runner.breakUntil<time&&rand()<.48*plan.vertical){
   runner.breakUntil=time+2.9;
   runner.breakX=d*lastDefender-d*(.7+rand()*1.5)
 }
 if(loose){
 bx=cl(bx+loose.u/hz,-104.45,-.55);by=cl(by+loose.v/hz,-32,32);bz=max(.12,bz-.24);
 loose.u*=.92*Math.min(1,weather.bola);loose.v*=.92*Math.min(1,weather.bola);
 let [p,dist]=nearest(bx,by,side);
 [press,gap]=nearest(bx,by,1-side);
 if(min(dist,gap)<.86&&bz<1){take(dist<gap?p:press);record('RECUPERAÇÃO',.58);age=0}
 }
 if(owner&&!resetAt&&(time>=dead||owner.runup&&time>=owner.runup.start&&hypot(owner.x-bx,owner.y-by)<.65)&&time>=owner.freeze){
 let a=owner,range=hypot(105-progress,by),wide=abs(by)>15&&progress>67,wing=a.i===7||a.i===11;
 if(setPlay){let type=setPlay;setPlay='';a.runup=null;
 if(type==='goalKick'){let pass=choosePass(a)||nearest(a.x,a.y,a.team,a)[0];if(pass)kick(pass,false,false,false,true);}
 else if(type==='corner'){
 if(rand()<.17){let short=nearest(bx,by,side,a)[0];kick(short,false,false,false,true);record('CURTO')}
 else crossBall(true)
 }
 else if(type==='penalty')kick(null,true,false,true);
 else if(type==='free'&&105-progress<42&&abs(by)>13&&actors.some(b=>!b.off&&b.team===side&&b!==a&&b.i>=6&&abs(b.x-(a.d>0?0:-105))<24&&!isOffside(b,a.d))){crossBall(false);}
 else if(type==='free'&&range<27&&abs(by)<17&&rand()<.78){record('FALTA DIRETA');kick(null,true);flight.wall=true}
 else if(type==='throw'){let pass=choosePass(a)||nearest(a.x,a.y,a.team,a)[0];if(pass){kick(pass,false,false,false,true);actions[a.n].pop();flight.throwHeight=bz;flight.loft=.85;flight.duration=max(.45,hypot(flight.tx-flight.x,flight.ty-flight.y)/12);}}else{let pass=choosePass(a)||nearest(a.x,a.y,a.team,a)[0];if(pass)kick(pass,false,false,false,type==='offside')}
 }
 else if(a.i!==1&&age>.28&&gap<1.45&&time-lastSlide>1.3&&time>=press.freeze&&rand()<rls.riscoCarrinho){
 lastSlide=time;
 let behind=(press.x-a.x)*a.d<0;
 let illegal=rand()<cl(rls.falta+strictness+(behind?.16:0)+(skill(a,2)-skill(press,5))*.006,.12,.87);
 act(press,'slide',time-.17,angle(by-press.y,bx-press.x));press.freeze=time+.64;
 record('CARRINHO',.72);logs[logs.length-1].player=press.n;
 if(illegal)foul(a,press,range);
 else{take(press);record('DESARME',.62)}
 }else if(a.i!==1&&gap<.88&&age>.26&&time>=press.freeze&&rand()<cl(.16+(skill(press,5)-skill(a,2))*.005,.04,.36)){act(press,'steal');take(press);record('DESARME',.75)}
 else if(age>(a.i===1?1.15:.48)&&time>=(a.dribbleUntil||0)){
 let receiver=choosePass(a), pressure=cl((4-gap)/4);
 let corridor=nearest(a.x+a.d*6,a.y,1-side)[1];
 let alternatives=[{tipo:'conduzir',valor:1.2-pressure*1.5-age*.28+a.personalidade.paciencia*.4+cl(corridor/8)*.95,risco:pressure}];
 if(receiver)alternatives.push({tipo:'passe',valor:.4+pressure*.9+age*.28+cl((receiver.x-a.x)*a.d/25,-1,1)*plan.vertical*.6+cl(nearest(receiver.x,receiver.y,1-side)[1]/7)*.6,risco:.4});
 if(receiver&&(receiver.x-a.x)*a.d<0&&corridor>5&&gap>4&&progress<85)alternatives[alternatives.length-1].valor-=1.1;
 if(a.i!==1&&range<32&&abs(by)<20)alternatives.push({tipo:'chute',valor:2.3-range/15-pressure*.8-abs(by)/28+skill(a,0)/100*.6+urgency*.35,risco:1});
 if(a.i!==1&&gap>1.15&&gap<5.5){let left=nearest(a.x+a.d*3,cl(a.y-3,-30,30),1-side)[1],right=nearest(a.x+a.d*3,cl(a.y+3,-30,30),1-side)[1];alternatives.push({tipo:'drible',valor:.55+skill(a,2)/100+cl(max(left,right)/5)*.8-pressure*.35-age*.12,risco:.8,lateral:left>right?-1:1});}
 if(wide)alternatives.push({tipo:'cruzar',valor:.6+cl((progress-67)/30)*1.3+pressure*.4+(plan.largura-1)*.6,risco:.7});
 const decision=Farofa.decidir(a,alternatives,rand);
 a.memoria[decision.tipo]=(a.memoria[decision.tipo]||0)+1;
 if(decision.tipo==='drible'){let left=nearest(a.x+a.d*3,cl(a.y-3,-30,30),1-side)[1],right=nearest(a.x+a.d*3,cl(a.y+3,-30,30),1-side)[1];a.dribbleUntil=time+.85;a.dribbleY=cl(a.y+(left>right?-1:1)*3.4,-30,30);act(a,'dribble');record('DRIBLE',.8);}
 else if(decision.tipo==='passe')kick(receiver,false);
 else if(decision.tipo==='chute')kick(null,true);
 else if(decision.tipo==='cruzar')crossBall();
 }
 }

 for(let a of actors){
 if(a.off){tracks[a.n].push([a.x,a.y,0,0,a.face,a.phase,segment,1]);continue}
 let strategy=plans[a.team];
 if(time>=dead&&!resetAt)a.energia=max(.24,a.energia-rls.desgaste*(.33+hypot(a.u,a.v)/6)*(1-(a.skill[6]||0)*.025)/limit);
 a.pace=cl(7.1+(skill(a,3)-70)*.047,4.2,8.55)*weather.tracao;
 let on=a.team===side,dir=a.d,i=a.i,depth=on?progress:105-progress,base=shape[i],target=cl(base[0]+(depth-52)*.65+(on?10:-4)+strategy.linha+(on?urgency:-urgency)*6,4,101),tx=-52.5+dir*(target-52.5),
 ty=base[1]*dir*(on?1.07:.83)+by*.32+sin(a.n*5+time*.94)*1.46,pace=a.pace*.79;
 if(i===1){tx=-52.5+dir*(-52.5+cl(depth*.102,1.3,5.4));ty=cl(by*.18,-2.35,2.35);
 if(!on&&flight?.high&&hypot(flight.tx-a.x,flight.ty-a.y)<4.1){tx=flight.tx;ty=flight.ty}
 }
 if(on&&a!==owner&&(i===7||i===11)&&depth<88){ty=dir*(i===7?-1:1)*min(30,24*strategy.largura);tx+=dir*2}
 if(on&&i===9&&depth>62){tx+=dir*6;ty*=.27}
 if(on&&i===9&&time<a.breakUntil&&a!==owner){
   tx=a.breakX;ty=cl(by*.33,-9,9);pace=a.pace
 }
 if(celebration&&a.team===celebration.side&&a.i!==1&&!a.off){let elapsed=time-celebration.start,leader=celebration.scorer;let offset=a===leader?0:1.6+((a.i%3)*.65);tx=celebration.x+offset*cos(a.n*2.4);ty=celebration.y+offset*sin(a.n*2.4);pace=a.pace*(elapsed<1.8?.9:.55)}
 else if(a===owner&&a.runup&&time>=a.runup.start&&time<dead){tx=a.runup.x;ty=a.runup.y;pace=a.pace}
 else if(time<dead||time<a.freeze||resetAt||i===1&&owner===a&&age<.86){tx=a.x;ty=a.y}
 else if(loose&&a===nearest(bx,by,a.team)[0]){tx=bx;ty=by;pace=a.pace}
 else if(a===owner){
 tx=a.x+dir*6;ty=a.y*(progress>70?.58:.87)+cl((a.y-press.y)*1.85,-2.6,2.6)*cl((5-gap)/4);
 if((i===7||i===11)&&abs(a.y)>14&&progress<82)ty=Math.sign(a.y)*24;
 pace=i===1?1.3:a.pace*.80;if(time<(a.dribbleUntil||0)){tx=a.x+dir*3.8;ty=a.dribbleY;pace=a.pace*.96;}
 }else if(flight&&!flight.outWide&&flight.to===a){
 tx=flight.tx;ty=flight.ty;pace=a.pace
 }else if(flight&&flight.keeper===a){
 tx=a.x;ty=flight.ty-cl(flight.ty-a.y,-.95,.95);pace=4.7
 }else if(!on&&flight&&flight.high&&(i===3||i===4)){
 tx=flight.tx+dir*.85;ty=flight.ty+(i===3?-1:1)*.92;pace=a.pace
 }else if(!on&&(a===press||a===second)){
 let ahead=a===press?0:2.6;tx=bx+d*ahead+(a===press&&owner?owner.u*.18:0);ty=by+(a===press?(owner?.v||0)*.18:(Math.sign(a.y-by)||1)*4.2);pace=a.pace*(a===press?1.12:.94)*max(.92,strategy.pressao*rls.pressao)*cl(1+(skill(a,4)-70)*.004,.83,1.1)
 }else if(!on&&i>=2&&i<=5){let goalDistance=105-progress;let cover=cl(goalDistance*.22,2.5,8);let lineX=bx+d*cover;tx=d>0?min(tx,lineX):max(tx,lineX);ty=cl(base[1]*dir*.65+by*.48,-27,27);pace=a.pace*.88;
 }else if(on&&i>=7){tx+=dir*(1.9+1.6*cos(time*1.4+i));ty*=cl((115-depth)/33,.39,1)}
 tx=cl(tx,-104.35,-.65);ty=cl(ty,-31.9,31.9);
 let dx=tx-a.x,dy=ty-a.y,k=min(pace/(hypot(dx,dy)||1),2.65),u=dx*k,v=dy*k;
 for(let b of actors)if(!b.off&&b!==a&&abs(a.x-b.x)<1.25&&abs(a.y-b.y)<1.25){let dist=hypot(a.x-b.x,a.y-b.y);if(dist<1.22){let push=(1.22-dist)*4.1/max(.05,dist);u+=(a.x-b.x)*push;v+=(a.y-b.y)*push}}
 if(a===owner&&i===1&&!a.runup&&time-hold<.55||time<a.freeze||time<dead&&setPlay&&!a.runup){u=0;v=0;a.u=0;a.v=0}let acc=min(1,.79/(hypot(u-a.u,v-a.v)||1));a.u+=(u-a.u)*acc;a.v+=(v-a.v)*acc;
 if((!setPlay||a===owner&&a.runup)&&time>=a.freeze){a.x=cl(a.x+a.u/hz,-104.65,-.35);a.y=cl(a.y+a.v/hz,-32,32)}
 let speed=hypot(a.u,a.v),watch=angle(by-a.y,bx-a.x),yaw=angle(a.v,a.u);
 let desired=i===1?dir===1?0:pi:a===owner?yaw:speed<1.5?watch:turn(yaw,watch,on?.1:.27);
 a.face+=cl(angle(sin(desired-a.face),cos(desired-a.face)),-.235,.235);
 a.phase+=min(2.08,.78+speed*.24)*cl(speed/.57)/hz;
 tracks[a.n].push([a.x,a.y,a.u,a.v,a.face,a.phase,segment])
 }
 if(owner&&time<dead){if(setPlay==='throw'){let q=cl((time-(dead-1.2))/1.2);bx=owner.x;by=owner.y+Math.sign(-owner.y)*(.12+.42*q);bz=.95+1.35*smooth(q);}touch[touch.length-1][1]=time}
 else if(owner){
 let a=owner,q=.365+.39*sin(pi*(a.phase+.1))**2*min(1,hypot(a.u,a.v)/4);
 let w=cl((time-hold)*6,.28,1);
 if(time<a.freeze)w=0;else if(a.i===1)w=.16*smooth((time-hold-.12)/.5);
 bx=mix(bx,a.x+q*cos(a.face)-.135*sin(a.face),w);by=mix(by,a.y+q*sin(a.face)+.135*cos(a.face),w);bz=mix(bz,.12,w);
 touch[touch.length-1][1]=time
 }else if(loose){/* resolved above */}else if(!resetAt){
 let f=flight,r=cl((time-f.t)/f.duration),s=r+.14*r*(1-r);
 
 bx=mix(f.x,f.tx,s);by=mix(f.y,f.ty,s);bz=.12+(f.shoot?f.loft*s+(f.header?1.83*(1-s):0)+.26*sin(pi*r):f.loft*4*r*(1-r)+(f.high?1.83*r:0)+(f.throwHeight? (f.throwHeight-.12)*(1-r):0));
 if(!f.shoot){
 let [inter,dist]=nearest(bx,by,1-f.side);
 let reach=hypot(bx-f.to.x,by-f.to.y),keeper=actors[(1-f.side)*11];
 let catchable=f.high&&bz<2.48&&r>.82&&hypot(keeper.x-bx,keeper.y-by)<1.25;
 if(catchable){take(keeper);record('SAÍDA DO GOLEIRO')}
 else
 if(f.outWide&&r>=1||abs(by)>34){
 by=Math.sign(by)*33.92;let taker=nearest(bx,by,1-f.side)[0];stats[taker.team][12]++;stoppage(taker,'throw');record('LATERAL')
 }else if(!f.outWide&&dist<.91&&bz<1.18&&r>.06){
 if(abs(by)>16&&rand()<.32){
 let y=Math.sign(by)*34;
 flight={...f,t:time,x:bx,y:by,tx:cl(bx+inter.d*3,-104,-1),ty:y,duration:abs(y-by)/13,loft:.43,side:inter.team,outWide:true,high:false};
 act(inter,'kick',time,angle(y-by,inter.d*3));record('CORTE')
 }else{take(inter);record('INTERCEPTAÇÃO',.81)}
 }
 else if(r>=1){
 if(f.offside&&reach<1.12){stats[f.side][11]++;stoppage(inter,'offside');record('IMPEDIMENTO')}
 else if(f.high&&dist<1.18&&dist<=reach+.23){act(inter,'header',time);if(rand()<.47)awardCorner(f.a.d,by);else{take(inter);record('CORTE DE CABEÇA')}}
 else if(f.high){
 let contenders=actors.filter(p=>!p.off&&hypot(p.x-bx,p.y-by)<2.4).map(p=>{
 let distance=hypot(p.x-bx,p.y-by),heading=skill(p,p.i===1?9:8),balance=1-cl(hypot(p.u,p.v)/9);
 return {p,value:heading*.035+p.energia*.8+balance*.65-distance*1.8+(p.i===1?.45:0)+(rand()-.5)*.7};
 }).sort((a,b)=>b.value-a.value);
 let winner=contenders[0],margin=winner?winner.value-(contenders[1]?.value??0):0;
 if(!winner||winner.value<1.2){freeBall(f);}
 else if(winner.p.team!==f.side){let p=winner.p;if(p.i===1){take(p);record('SAÍDA DO GOLEIRO')}else{act(p,'header',time);if(abs(by)>9&&margin<.8)awardCorner(f.a.d,by);else{freeBall(f);loose.side=p.team;loose.u=-f.a.d*(3+rand()*4);loose.v=(rand()-.5)*8;record('CORTE DE CABEÇA')}}}
 else{let p=winner.p,goalRange=hypot(bx-(p.d===1?0:-105),by),pressure=nearest(bx,by,1-p.team)[1],quality=cl((winner.value-1.2)/4)*cl((margin+.5)/2)*cl(pressure/3);
 take(p);stats[f.side][0]++;
 let choices=[{tipo:'dominio',valor:1.1+cl(pressure/3),risco:.1},{tipo:'cabecada',valor:2.2-goalRange/18+quality*2.2,risco:.6}];
 if(goalRange<22&&Farofa.decidir(p,choices,rand).tipo==='cabecada'){p.headerQuality=quality;kick(null,true,true);p.headerQuality=null;}else record('DOMÍNIO',.58);
 }
 }
 else if(reach<1.08){stats[f.side][0]++;take(f.to)}
 else freeBall(f)
 }
 }else if(f.wall&&r<.9&&bz<1.93&&nearest(bx,by,1-f.side)[1]<.66){
 freeBall(f);loose.u*=-.7;loose.v+=rand()*5-2.5;record('BARREIRA')
 }else if(r>=1){
 if(f.save){if(hypot(bx-f.keeper.x,by-f.keeper.y)>1.28||rand()<.13){freeBall(f);loose.u*=-.75;record('REBOTE')}else if(rand()<.65)awardCorner(f.a.d,f.ty);else{take(f.keeper);record('DEFESA!',1.25)}}
 else{resetAt=time+1.85;next=1-f.side;if(!f.miss){scores[f.side]++;let decisive=scores[f.side]===scores[1-f.side]+1;let styles=['corrida','coletiva','bracos','assistencia'];let style=styles[Math.floor(rand()*styles.length)];let duration=decisive?9:7;celebration={side:f.side,scorer:f.a,start:time,style,x:cl(f.a.x+f.a.d*4,-100,-5),y:f.a.y<0?-29:29};resetAt=time+duration;act(f.a,'goal');record('GOL!',duration);logs[logs.length-1].celebration=style;logs[logs.length-1].player=f.a.n}else record('PRA FORA',1.8)}
 }
 }else if(flight.out){let q=cl((time-resetAt+1.25)/.69);bx=mix(flight.hit[0],flight.exit[0],q);by=mix(flight.hit[1],flight.exit[1],q);bz=mix(flight.hit[2],.12,q)+sin(q*pi)*1.17}
 else{bz=max(.12,bz-.092);bx+=d*.019}
 let left=line(half===1?0:1,-1),right=line(half===1?1:0,1);
 for(let o of crew){
 let ref=o.n===23,tx=ref?cl(bx-(setPlay?3:7)*d,-102,-3):o.n===24?cl(max(bx,right),-52.5,-1):cl(min(bx,-left),-104,-52.5),ty=ref?cl(by+(by>0?-6:6),-25,25):o.y;
 let dx=tx-o.x,dy=ty-o.y,k=min(2.5,6.8/(hypot(dx,dy)||1)),u=dx*k,v=dy*k;
 if(!step||tracks[o.n][step-1][6]!==segment){o.x=tx;o.y=ty}else{o.x+=u/hz;o.y+=v/hz}
 let vel=hypot(u,v);o.face=turn(o.face,vel>1.3?angle(v,u):angle(by-o.y,bx-o.x),.22);o.phase+=min(2,.7+vel*.22)*cl(vel)/hz;
 tracks[o.n].push([o.x,o.y,u,v,o.face,o.phase,segment])
 }
 // Restarts can be awarded after the motion step. Commit all positions on the same frame.
 if(tracks[1][step][6]!==segment)for(let a of actors)tracks[a.n][step]=[a.x,a.y,0,0,a.face,a.phase,segment,+a.off];
 frames.push({owner:owner?.n||0,b:[bx,by,bz],side:owner?.team??flight?.side??side,scores:scores.slice(),segment,half,weather:weather.tipo,celebration:celebration?{style:celebration.style,side:celebration.side,player:celebration.scorer.n}:null,notice:time<until?notice:'',stats:stats.map(r=>r.slice())})
 }
 return {tracks,frames,actions,touch,end:time,added,weather,logs,key,plans,energia:actors.map(a=>a.energia)}
}
return simulate;})();
