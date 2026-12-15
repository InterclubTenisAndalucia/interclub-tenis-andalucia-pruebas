
/* XV Interclub. Sandbox local sin cuentas ni consultas remotas. */
(()=>{
const el=id=>document.getElementById(id), panel=el('panel'), key='ita-xv-pruebas-17';
const provinces=['Sevilla','Córdoba','Málaga','Cádiz','Huelva','Granada','Jaén','Almería'];
const towns='Gilena,Pedrera,Estepa,Osuna,Arahal,Écija,Marchena,Casariche,Puente Genil,Moriles,Rute,Montilla,Fernán Núñez,Jaén,Guadix,Baza,Málaga,Ronda,Ubrique,Jerez,Cádiz,Rociana,Huelva,Sevilla,Granada,Almería'.split(',');
const teams=towns.map((name,i)=>{
 const province=provinces[[0,0,0,0,0,0,0,0,1,1,1,1,1,6,5,5,2,2,3,3,3,4,4,0,5,7][i]];
 return {name,id:'xv'+i,code:initials(name),province,municipality:name,town:name+' · '+province,players:Array.from({length:4},(_,j)=>({
 id:'xv'+i+'-'+j,name:['Álex','Carmen','Javi','Lucía'][j]+' · '+name,clubName:name,province,clubTown:name,captain:!j,federated:j%2===0,bio:'Perfil ficticio',note:'',photo:null}))}
});
const players=teams.flatMap(c=>c.players);
let db={};
try{db=JSON.parse(localStorage.getItem(key))||{}}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(db))}catch{showToast('Cambios solo en esta pestaña')}};
// Próximo sábado por la mañana, horario de demostración.
const saturday=new Date();
saturday.setUTCDate(saturday.getUTCDate()+((6-saturday.getUTCDay()+7)%7||7));
saturday.setUTCHours(9,0,0,0);
db.date??=saturday.getTime();
db.drafts??={}; db.valid??={}; db.picks??={}; db.posts??={}; db.mvp??={}; save();
const games=Array.from({length:26},(_,id)=>{
 const i=id%13,r=id<13?1:2,h=2*i+(r-1),a=r===1?h+1:[2,0,6,16,10,12,8,24,18,20,22,4,14][i];
 return {id,r,h,a,home:towns[h],away:towns[a],date:new Date(db.date+(r-2)*604800000+(i%5)*1800000)}
});
const pair=g=>g.home+' – '+g.away;
const date=g=>g.date.toLocaleString('es-ES',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'});
const labels=['Individual 1','Individual 2','Dobles'];
const names=(i,j)=>teams[i].players.slice(j,j===2?4:j+1).map(p=>p.name);
const sample=(g,n)=>labels.map((_,j)=>{let x=(g.id+j)%5;return j<n?`6-${x} 6-${(x+2)%5}`:`${x}-6 ${(x+2)%5}-6`});
const scores=g=>g.r===1?sample(g,[2,3,1,0,2,1,3,1,0,3,2,1,2][g.id]):db.valid[g.id];
const draft=g=>scores(g)||db.drafts[g.id]||['','',''];
function parse(line){
 if(!line.trim())return null;
 let a=0,b=0,sets=[];
 for(let set of line.trim().split(/\s+/)){
 if(a===2||b===2||!(/^[0-7]-[0-7]$/).test(set))return false;
 const [x,y]=set.split('-').map(Number),m=Math.max(x,y),l=Math.min(x,y);
 if(!(m===6&&l<=4||m===7&&l>=5&&l<=6))return false;
 x>y?a++:b++;sets.push([x,y])
 }
 return a===2||b===2?sets:false
}
function match(g,lines=scores(g)){return {...g,round:g.r,status:'Validado · demo',parts:lines.map((l,j)=>({type:labels[j],sets:parse(l),homePlayers:names(g.h,j),awayPlayers:names(g.a,j)}))}}
function result(lines){let a=0,b=0;for(let l of lines){let sets=parse(l);if(sets)partResult({sets}).winner==='home'?a++:b++}return [a,b]}
const zone=i=>i<8?'Octavos':i<24?'Previa':'Fuera';
const opts=(arr,v)=>arr.map((x,i)=>`<option value="${i}" ${i==v?'selected':''}>${escapeHTML(x)}</option>`).join('');
const sel=(id,title,arr,v)=>`<label>${title}<select id="${id}">${opts(arr,v)}</select></label>`;
const btn=(a,t,id='',cls='')=>`<button class="${cls}" data-act="${a}" data-id="${id}">${t}</button>`;
const row=(a,b)=>`<div class="jr"><span>${a}</span><b>${b}</b></div>`;
const card=(t,b,c='')=>`<div class="jc ${c}">${t?'<h3>'+t+'</h3>':''}${b}</div>`;
const grid=s=>'<div class="jgrid">'+s+'</div>';
let tab='jornada',filter=0,chosen=13,art=0,format=0,kind=0,p1=0,p2=4,province=0,sim={},bracket={},rank=[],club=db.club||0;
function refresh(){
 state.matches=games.filter(scores).map(g=>match(g));rank=makeStandings();
 updateTexts();renderStandings();renderMatches(el('round-filter').value);
 el('data-strip').textContent='DEMOSTRACIÓN · 26 equipos · 104 jugadores ficticios';
 el('hero-kicker').textContent='XV edición · '+towns[club]+' · '+(rank.findIndex(x=>x.club===teams[club])+1)+'º · Demo';
 el('standings-copy').textContent=state.matches.length+' actas validadas · Simulación local';
}
loadData=async()=>{
 Object.assign(state,{clubs:teams,players,season:{name:'XV · Demostración'},live:true});
 club=db.club??Math.max(0,towns.findIndex(isFavorite));
 fillPlayerFilters();renderClubs();renderPlayers();renderSampleStats();syncFavoriteButtons();refresh();
 el('footer-copy').textContent='Entorno de pruebas · Resultados y perfiles ficticios';
};
const tabs={jornada:'Calendario',equipo:'Mi equipo',directo:'Directo y actas',simulador:'Simulador',cuadro:'Cuadro',duelo:'Estadísticas',aficion:'Porra y MVP',historia:'15 aniversario'};
function show(t,scroll=false){
 tab=t;el('jtabs').innerHTML=Object.entries(tabs).map(([k,v])=>`<button data-act="tab" data-id="${k}" aria-pressed="${tab===k}">${v}</button>`).join('');
 panel.innerHTML=views[t]();

 if(scroll)el('jornada').scrollIntoView({behavior:'instant'})
}
function gameCard(g){
 const s=scores(g),live=!s&&db.drafts[g.id]?.some(Boolean),[a,b]=result(draft(g));
 return card('',`<small>J${g.r} &nbsp; / &nbsp; ${s?'VALIDADO':live?'● PROVISIONAL':'PROGRAMADO'}</small>
 ${row('<strong>'+g.home+'</strong>',s||live?a:'')+row('<strong>'+g.away+'</strong>',s||live?b:'')}
 <p>${date(g)} · ${g.home}</p>${btn('game',s?'Ver acta':'Probar directo',g.id)}`)
}
function calendar(){
 let list=[...games.slice(13),...games.slice(0,13)].filter(g=>!filter||filter===g.r||filter===3&&[g.home,g.away].some(isFavorite)||filter===4&&!scores(g));
 return `<div class="jr">${sel('filter','Mostrar',['Todos los encuentros','Jornada 1','Jornada 2','Mis favoritos','Sin validar'],filter)}<b>${list.length} encuentros · Hora peninsular</b></div>`+grid(list.map(gameCard).join('')||'Marca una estrella en Clubes para seguir a tu equipo.')
}
function team(){
 let c=teams[club],i=rank.findIndex(x=>x.club===c),list=games.filter(g=>g.a===club||g.h===club);
 return sel('club','Elige tu pueblo',towns,club)+grid(card(c.name,`<small>${c.province} · ${i+1}º · ${zone(i)}</small><p>${rank[i].points} puntos · Capitán de prueba: ${c.players[0].name}</p>${btn('fav',isFavorite(c.name)?'★ Siguiendo':'☆ Seguir')} ${btn('roster','Ver plantilla')}`,'dark')+list.map(gameCard).join(''))+card('Mi plantilla',c.players.map((p,j)=>row(p.name,btn('player','Estadísticas',club*4+j))).join(''))
}
function direct(){
 let g=games[chosen],s=scores(g),lines=draft(g);
 return sel('game','Encuentro de prueba',games.map(g=>'J'+g.r+' · '+pair(g)),chosen)+grid(card(pair(g),`<small>${s?'VALIDADO':'MARCADOR PROVISIONAL'} · J${g.r}</small><h3 id="liveScore">${result(lines).join(' – ')}</h3><p>${date(g)} · ${g.home}</p>`,'dark')+card('Acta de prueba',`<p>Introduce cada partido terminado desde el lado local. Ejemplo: 6-4 3-6 7-5. Puedes dejar partidos pendientes.</p>${labels.map((l,i)=>`<label>${l}<br>${names(g.h,i).join(" y ")} frente a ${names(g.a,i).join(" y ")}<input id="set${i}" placeholder="6-4 6-3" ${s?'readonly':''} value="${escapeHTML(lines[i])}"></label>`).join('')}<p role="status" id="feedback"></p>${s?g.r===2?btn('undo','Reabrir acta'):'Primera jornada de ejemplo':btn('fill','Rellenar ejemplo')+' '+btn('save','Guardar provisional')+' '+btn('validate','Validar acta','','go')}`)+card('MVP del encuentro',mvp(g)))
}
function simulation(){
 let next=games.filter(g=>!scores(g)),projected=makeStandings(state.matches.concat(next.filter(g=>sim[g.id]!=null).map(g=>match(g,sample(g,sim[g.id])))));
 return `<p>Elige marcadores para los encuentros pendientes. Cada victoria se modela en dos sets de ejemplo. Los desempates pueden variar con los juegos reales.</p>${btn('clear','Borrar pronósticos del simulador')}`+grid(card('Jornada 2',next.map(g=>row(pair(g),sel('sim'+g.id,'',['Sin jugar','0–3','1–2','2–1','3–0'],(sim[g.id]??-1)+1))).join('')||'Jornada cerrada')+card('Así quedaría',projected.map((x,i)=>`<div class="jr projection" style="--zone:${['#158456','#dca128','#c44'][i<8?0:i<24?1:2]}"><b>${i+1}. ${x.club.name}</b> ${x.points} pt · ${zone(i)} · ${rank.findIndex(y=>y.club===x.club)-i>0?'+':''}${rank.findIndex(y=>y.club===x.club)-i}</div>`).join('')))
}


function draw(){
 let arr=rank.map(x=>x.club.name),round=arr.slice(8,24),html='';
 ['Previa','Octavos','Cuartos','Semifinal','Final'].forEach((title,k)=>{
 let out=[],body='';
 for(let i=0;i<round.length/2;i++){
 let a=round[i],b=round[round.length-1-i],key=k+'_'+i;
 let win=a&&b&&[a,b].includes(bracket[key])?bracket[key]:null;
 body+=row(`<small>${i+1}</small>`,[a,b].map(x=>x?btn('win',x,key+'_'+towns.indexOf(x),win===x?'go':''):'Por decidir').join(' · '));
 out.push(win)
 }
 html+=card(title,body);round=k?out:arr.slice(0,8).concat(out)
 });
 return '<p>Camino a la Ensaladera · Cruces hipotéticos según la tabla actual. Toca al ganador de cada cruce para avanzar.</p>'+btn('resetDraw','Reiniciar cuadro')+grid(html+card('La Ensaladera',round[0]||'Por decidir','dark'))
}
function stats(i){
 const p=players[i],list=[];
 state.matches.forEach(g=>g.parts.forEach((part,j)=>{
 for(let side of ['home','away'])if(g[side]===p.clubName&&part[side+'Players'].includes(p.name))list.push({won:partResult(part).winner===side,r:g.r,j,other:g[side==='home'?'away':'home'],sets:part.sets.map(s=>(side==='home'?s:s.slice().reverse()).join('–')).join(' ')})
 }));
 const w=list.filter(x=>x.won).length;
 return card(p.name,row('Victorias',w+' / '+list.length)+row('Efectividad',list.length?Math.round(w/list.length*100)+' %':'—')+['Individuales','Dobles'].map((l,k)=>{let a=list.filter(x=>+(x.j===2)===k);return row(l,a.filter(x=>x.won).length+' / '+a.length)}).join('')+list.map(x=>row('J'+x.r+' · '+x.other,(x.won?'V':'D')+' · '+x.sets)).join(''))
}
const people=players.map(p=>p.name);
function duel(){return grid(sel('p1','Jugador A',people,p1)+sel('p2','Jugador B',people,p2))+grid(stats(p1)+stats(p2))}
function mvp(g){
 const playing=labels.map((_,i)=>names(g.h,i).concat(names(g.a,i)));
 return ['Encuentro completo',...labels].map((title,i)=>{
   const roster=i?playing[i-1]:[...new Set(playing.flat())];
   const id='mvp'+g.id+'_'+i;
   return sel(id,title,['Elige tu MVP',...roster],db.mvp[id]||0);
 }).join('')+'<p>Tu voto se guarda en este dispositivo.</p>';
}
function fans(){
 let points=0,done=0;
 const options=['0–3','1–2','2–1','3–0'];
 const cards=games.slice(13).map(g=>{
   const pick=db.picks[g.id],score=scores(g);
   if(score&&pick!=null){done++;points+=Number(pick===result(score)[0])}
   const counts=options.map((_,i)=>1+(g.id*3+i*5)%9+Number(pick===i));
   const total=counts.reduce((sum,n)=>sum+n,0),highest=Math.max(...counts);
   const bars=options.map((label,i)=>{
     const pct=Math.round(counts[i]*100/total);
     return '<div class="jr"><span>'+label+(counts[i]===highest?' · Más votado':'')+'</span><progress aria-label="'+label+'" value="'+counts[i]+'" max="'+total+'" style="width:28%;accent-color:#196246"></progress><b>'+pct+' %</b></div>';
   }).join('');
   const control=score||db.drafts[g.id]?.some(Boolean)?'<p>Porra cerrada'+(pick==null?'':' · Tu voto '+options[pick])+'</p>':sel('pick'+g.id,'Tu pronóstico',['Elige resultado',...options],(pick??-1)+1);
   return card(pair(g),control+bars+'<small>'+total+' votos de prueba</small>');
 }).join('');
 return '<p>Porcentajes de demostración con votos simulados y tu pronóstico en este dispositivo. Aciertos: '+points+' de '+done+'.</p>'+sel('fanGame','Elegir encuentro para votar al MVP',games.map(pair),chosen)+card('MVP · '+pair(games[chosen]),mvp(games[chosen]))+grid(cards);
}
function historyView(){
 const osuna='<article class="archivo-campeon"><figure><img src="./archivo/osuna-2013.svg" alt="El equipo de Osuna en la pista durante la primera edición del Interclub" width="700" height="624" loading="lazy"><figcaption>I edición · 2013</figcaption></figure><div class="archivo-texto"><h4>Osuna, primer campeón del Interclub</h4><p>En 2013, el Club de Tenis Raqueta Morisca impulsó un torneo provincial al que acudieron ocho pueblos: La Puebla de Cazalla, Morón de la Frontera, Arahal, Marchena, Osuna, Lantejuela, Estepa y Casariche. Osuna levantó la primera copa con Pepe Díaz como capitán.</p><p>Entre quienes jugaron aquella edición estaban Antonio Acuña, de Estepa, y Fran, de Arahal. Años después, ambos serían capitanes de sus equipos.</p><small>Foto y crónica: @interclubtenisandalucia</small></div></article>';
 const puebla='<article class="archivo-campeon"><figure><img src="./archivo/la-puebla-2014.svg" alt="El equipo de La Puebla de Cazalla en la pista en 2014" width="707" height="652" loading="lazy"><figcaption>II edición · 2014</figcaption></figure><div class="archivo-texto"><h4>La Puebla de Cazalla levanta su primera Ensaladera</h4><p>En 2014, el club organizador se llevó la copa. Javier Jiménez destacó en el triunfo de La Puebla de Cazalla en una edición que reunió también a Morón de la Frontera, Arahal, Osuna, Lantejuela, Estepa, Casariche y Humilladero.</p><p>Entre quienes defendieron a Humilladero estaba Lucía Ruiz. Años después, aquella joven jugadora se convertiría en capitana de su equipo.</p><small>Foto y crónica: @interclubtenisandalucia</small></div></article>';
 const casariche="<article id=\"casariche-2015\" class=\"archivo-campeon\"><figure><img src=\"./archivo/casariche-2015.svg\" alt=\"Cuatro jugadores de Casariche con el trofeo y la bandera del equipo\" width=\"707\" height=\"564\"><figcaption>III edición · 2015</figcaption></figure><div class=\"archivo-texto\"><h4>Casariche conquista su primera Ensaladera</h4><p>Para llegar a la final, Casariche tuvo que superar a los dos primeros campeones del Interclub. En cuartos eliminó a Osuna y en semifinales venció a La Puebla de Cazalla, que defendía el título.</p><p>Con los amigos Antonio «Patillas» Villar y Jesús Migueles al frente, el equipo levantó su primera Ensaladera ante Estepa, que disputaba su primera final.</p><small>Foto y crónica: @interclubtenisandalucia</small></div></article>";
 const shields=[2016,2020,2021].map(year=>card('🏆 '+year,'<strong>Club de Tenis Casariche</strong><p><a href="https://www.casariche.es/?p='+(year===2021?'37441':'30505')+'">Crónica del Ayuntamiento ↗</a></p>')).join('');
 return '<h3>XIV edición · Jerez</h3>'+grid(card('Final de la Copa Ensaladera',row('Raket Club Jerez','2')+row('Mirabueno','1')+'<p>Campeón de la Copa Ensaladera · Raket Club Jerez</p>','dark')+card('Tercer y cuarto puesto',row('Club de Tenis Pedrera','2')+row('Club de Tenis Montoro','1')+'<p>3.º Pedrera · 4.º Montoro</p>')+card('Final de Consolación',row('Rute B','2')+row('CD Tenis Gilena','1')))+'<h3>Palmarés de la Copa Ensaladera</h3>'+grid(osuna+puebla+casariche+shields+card('🏆 XIV edición','<strong>Raket Club Jerez</strong><p>Final frente a Mirabueno · 2–1</p>'))+'<p>Archivo en construcción. Las demás ediciones están pendientes de documentación.</p>';
}
const views={jornada:calendar,equipo:team,directo:direct,simulador:simulation,cuadro:draw,duelo:duel,aficion:fans,historia:historyView};


function nav(t){
 history.replaceState(null,'','#'+t);show(t,true)
}
function selectClub(i){club=db.club=i;refresh();save()}
function lines(){return labels.map((_,j)=>el('set'+j).value.trim())}
panel.oninput=e=>{if(e.target.id.startsWith('set'))el('liveScore').textContent=result(lines()).join(' – ')};
panel.onchange=e=>{
 let id=e.target.id,v=Number(e.target.value);
 if(id.startsWith('mvp'))db.mvp[id]=v;
 else if(id==='fanGame')chosen=v;
 else if(id.startsWith('sim'))sim[id.slice(3)]=v?v-1:null;
 else if(id.startsWith('pick'))db.picks[id.slice(4)]=v?v-1:null;
 else switch(id){
 case 'game':chosen=v;break;
 case 'club':selectClub(v);break;
 case 'filter':filter=v;break;
 case 'p1':p1=v;break;
 case 'p2':p2=v;break;
 case 'vote':db.vote=v;break;




 default:return
 }
 save();show(tab);el(id)?.focus({preventScroll:true})
};
el('jornada').onclick=async e=>{
 const b=e.target.closest('button[data-act]');if(!b)return;
 const {act,id}=b.dataset,i=Number(id),g=games[chosen];
 switch(act){
 case 'tab':return nav(id);

 case 'game':chosen=i;return nav('directo');
 case 'team':selectClub(i);return nav('equipo');
 case 'player':p1=i;p2=(i+4)%104;return nav('duelo');
 case 'fav':toggleFavorite(towns[club]);if(isFavorite(towns[club]))selectClub(club);break;
 case 'roster':return openClubDialog(towns[club],b);
 case 'fill':sample(g,2).forEach((l,j)=>el('set'+j).value=l);el('liveScore').textContent='2 – 1';return;
 case 'save':case 'validate':{
 let a=lines(),parts=a.map(parse);
 if(parts.includes(false)||!parts.some(Boolean)||act==='validate'&&parts.includes(null)){
 el('feedback').textContent='Revisa los sets. Cada partido necesita dos sets ganados. Para validar completa los tres partidos.';return
 }
 db.drafts[chosen]=a;
 if(act==='validate'){db.valid[chosen]=a;bracket={};refresh()}
 showToast(act==='save'?'Provisional guardado · Tabla sin cambios':'Acta validada · Clasificación actualizada');break
 }
 case 'undo':delete db.valid[chosen];bracket={};refresh();break;
 case 'clear':sim={};break;
 case 'resetDraw':bracket={};break;
 case 'win':{let [k,n,z]=id.split('_');bracket[k+'_'+n]=towns[z];for(let x in bracket)if(+x.split('_')[0]>+k)delete bracket[x];break}
 case 'post':db.posts[club]=el('post').value;showToast('Historia guardada en este navegador');break;

 }
 save();show(tab)
};
el('restart').onclick=()=>{if(confirm('¿Borrar solo los resultados, pronósticos, historias y preferencias de esta demostración?')){localStorage.removeItem(key);location.reload()}};
function route(){let id=location.hash.slice(1);if(Object.hasOwn(tabs,id))show(id,true)}
window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{if(e.target.closest('a[href^="#"]')?.hash===location.hash)route()});
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue){
 let next=JSON.parse(e.newValue);
 let changes=games.filter(g=>JSON.stringify([next.drafts[g.id],next.valid[g.id]])!==JSON.stringify([db.drafts[g.id],db.valid[g.id]]));
 db=next;refresh();if(changes.length){bracket={};show(tab);showToast('Actualización · '+pair(changes[0]))}
}});
function tick(){
 let next=games.find(g=>!scores(g)&&g.date>Date.now());
 let m=next?Math.ceil((next.date-Date.now())/60000):0;
 el('clock').textContent=next?'Próxima cita · '+Math.floor(m/1440)+' d '+Math.floor(m/60)%24+' h '+m%60+' min':'Jornada en curso o finalizada'
}
start().then(()=>{show(tab);route();tick();setInterval(tick,30000)});
})();

