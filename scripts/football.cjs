function build(data){
 const clubs=new Map(), players=new Map(), matches=[];
 const clean=s=>s.trim().replace('Athletic /','Athletic Club /').replace('Sao Bernardo','São Bernardo').replace('ITUANO','Ituano').replace('Gremio Novorizontino -','Grêmio Novorizontino').replace('Botafogo Pb','Botafogo');
 for(const [division,games] of Object.entries(data)){
 for(const [number,g] of Object.entries(games)){
 const date=g.Date.split('/').reverse().join('-'), home=clean(g.Home), away=clean(g.Away);
 for(const name of [home,away]) clubs.set(name,division);
 matches.push([division,number,date,home,away]);
 for(const [raw,team] of g.Players){
 const m=raw.trim().match(/^\d+\s*(.+?)\s*[TR](\(g\))?[PA](\d{4,9})$/i);
 if(!m||!team)continue;
 const club=clean(team);
 if(club!==home&&club!==away)continue;
 const [,label,gk,id]=m;
 if(!players.has(id)||players.get(id)[4]<date)players.set(id,[id,label.trim(),club,!!gk,date]);
 }
 }}
 const squads=[...clubs].map(([name,d])=>[name,d,[...players.values()].filter(p=>p[2]===name).length]);
 if(squads.length!==60||squads.some(c=>c[2]<23)||matches.length<900)throw Error(JSON.stringify(squads));
 return {clubs:squads,players:[...players.values()],matches};
}
const fs=require('node:fs');
const data={};
for(const d of 'ABC') data[d]=JSON.parse(fs.readFileSync('source/results/processed/Serie_'+d+'_2026_games.json','utf8'));
const result=build(data);
console.log(result.clubs,result.players.length,result.matches.length);
fs.writeFileSync('football-2026.json',JSON.stringify(result));
