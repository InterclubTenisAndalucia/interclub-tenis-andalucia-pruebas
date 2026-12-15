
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
db.drafts??={}; db.valid??={}; db.picks??={}; db.posts??={}; save();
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
const tabs={jornada:'Calendario',equipo:'Mi equipo',directo:'Directo y actas',simulador:'Simulador',cuadro:'Cuadro',carteles:'Carteles',duelo:'Estadísticas',aficion:'Porra y MVP',mapa:'Pueblos',historia:'15 aniversario'};
function show(t,scroll=false){
 tab=t;el('jtabs').innerHTML=Object.entries(tabs).map(([k,v])=>`<button data-act="tab" data-id="${k}" aria-pressed="${tab===k}">${v}</button>`).join('');
 panel.innerHTML=views[t]();
 if(t==='carteles'){poster();el('imagePreview').src=el('poster').toDataURL('image/png')}
 if(scroll)el('jornada').scrollIntoView({behavior:'instant'})
}
function gameCard(g){
 const s=scores(g),live=!s&&db.drafts[g.id]?.some(Boolean),[a,b]=result(draft(g));
 return card('',`<small>J${g.r} &nbsp; / &nbsp; ${s?'VALIDADO':live?'● PROVISIONAL':'PROGRAMADO'}</small>
 ${row('<strong>'+g.home+'</strong>',s||live?a:'')+row('<strong>'+g.away+'</strong>',s||live?b:'')}
 <p>${date(g)} · ${g.home}</p>${btn('game',s?'Ver acta':'Probar directo',g.id)} ${btn('art','Cartel',g.id)}`)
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
 return sel('game','Encuentro de prueba',games.map(g=>'J'+g.r+' · '+pair(g)),chosen)+grid(card(pair(g),`<small>${s?'VALIDADO':'MARCADOR PROVISIONAL'} · J${g.r}</small><h3 id="liveScore">${result(lines).join(' – ')}</h3><p>${date(g)} · ${g.home}</p>${btn('art','Preparar cartel',chosen)}`,'dark')+card('Acta de prueba',`<p>Introduce cada partido terminado desde el lado local. Ejemplo: 6-4 3-6 7-5. Puedes dejar partidos pendientes.</p>${labels.map((l,i)=>`<label>${l}<input id="set${i}" placeholder="6-4 6-3" ${s?'readonly':''} value="${escapeHTML(lines[i])}"></label>`).join('')}<p role="status" id="feedback"></p>${s?g.r===2?btn('undo','Reabrir acta'):'Primera jornada de ejemplo':btn('fill','Rellenar ejemplo')+' '+btn('save','Guardar provisional')+' '+btn('validate','Validar acta','','go')}`))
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
function fans(){
 let points=0,done=0;
 let body=games.slice(13).map(g=>{
 let pred=db.picks[g.id],s=scores(g);
 if(s&&pred!=null){done++;points+=+(pred===result(s)[0])}
 return row(pair(g),s?'Fin '+result(s).join('–')+' · '+(pred==null?'Sin porra':'Tu pronóstico: '+pred+'–'+(3-pred)):db.drafts[g.id]?.some(Boolean)?'Cerrada':sel('pick'+g.id,'',['Pronóstico','0–3','1–2','2–1','3–0'],(pred??-1)+1))
 }).join('');
 return grid(card('La porra',row('Aciertos',points+' / '+done)+body)+card('Jugador de la jornada','<p>Voto de prueba guardado en este dispositivo. Puedes cambiarlo.</p>'+sel('vote','Mi voto',['Elige a un jugador',...people],db.vote||0)+(db.vote?'<p>Voto guardado · '+people[db.vote-1]+'</p>':''),'dark'))
}
function villages(){
 const xy=[[37,41],[54,25],[54,67],[30,75],[13,42],[72,53],[74,20],[90,53]];
 return grid(card('Andalucía',`<p>Selecciona una provincia en el mapa esquemático.</p><div style="position:relative;aspect-ratio:1.55;background:#e2ebdb;clip-path:polygon(0 26%,22% 8%,39% 20%,49% 0,95% 3%,90% 27%,100% 48%,91% 80%,56% 80%,29% 99%,0 58%)">${xy.map(([x,y],i)=>`<button aria-label="${provinces[i]}" aria-pressed="${i===province}" data-act="province" data-id="${i}" style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);padding:4px;min-width:40px">${['SE','CO','MA','CA','H','GR','J','AL'][i]}</button>`).join('')}</div>`+sel('province','Provincia',provinces,province))+card(provinces[province],teams.map((c,i)=>c.province===provinces[province]?row(c.name,btn('team','Ficha',i)):'').join('')))+card('Un pueblo, un sueño',sel('club','Localidad',towns,club)+`<p>¿Qué significa para ti defender a ${towns[club]}?</p><textarea id="post" maxlength="500" aria-label="Tu historia" rows="3">${escapeHTML(db.posts[club]||'')}</textarea>${btn('post','Guardar en este dispositivo')}`)
}
function historyView(){
 return grid(card('XIV edición','<p>Jerez · Final de Consolación</p>'+row('CD Tenis Gilena','1')+row('Rute B','2')+'<p>Rute B levantó la copa de Consolación.</p>','dark')+card('XV aniversario','<p>Pedrera y Gilena · Dos jornadas, una en casa y otra fuera. Los ocho primeros pasan a octavos y del 9.º al 24.º juegan la previa.</p>'+btn('tab','Explorar cuadro','cuadro'))+card('Salón de la Fama','<p>Ventippo Casariche · Cuatro Ensaladeras.</p><p>Archivo parcial. Faltan las actas históricas para completar el palmarés.</p>'))
}
function copyText(){
 let g=games[art],s=scores(g);
 return 'PRUEBAS · XV Interclub Tenis Andalucía\n'+(kind===1?'Clasificación · '+rank.slice(0,3).map((x,i)=>(i+1)+'. '+x.club.name+' ('+x.points+' pt)').join(' · '):'Jornada '+g.r+' · '+pair(g)+'\n'+(s?'Resultado '+result(s).join('–')+'\n'+s.map((l,i)=>labels[i]+' · '+l).join('\n'):date(g)+' · '+g.home))+'\n#InterclubTenisAndalucía'
}
function studio(){
 return grid(card('Estudio de carteles',sel('kind','Contenido',['Encuentro','Clasificación','Estadísticas del encuentro'],kind)+(kind===1?'':sel('art','Partido',games.map(g=>'J'+g.r+' · '+pair(g)),art))+sel('format','Formato',['Historia · 9:16','Publicación · 4:5','Cuadrado · 1:1'],format)+'<p>'+btn('download','Descargar PNG','','go')+' '+btn('share','Compartir')+'</p><textarea rows="7" aria-label="Texto para redes" id="caption">'+escapeHTML(copyText())+'</textarea>'+btn('copy','Copiar texto'))+'<div><canvas hidden id="poster"></canvas><img id="imagePreview" alt="Vista previa del cartel" style="width:100%;max-width:370px;height:auto;display:block;margin:auto;border-radius:12px"><p id="imageHint" role="status">También puedes guardar la imagen manteniéndola pulsada.</p></div>')
}
function poster(){
 let c=el('poster'),g=games[art],s=scores(g),h=[1920,1350,1080][format];c.width=1080;c.height=h;
 c.style.display='none';let ctx=c.getContext('2d'),gold='#edce80',paper='#fff6df',green='#073c2d';
 ctx.fillStyle=green;ctx.fillRect(0,0,1080,h);
 for(let y of [65,h-65])for(let x=0;x<=1080;x+=90){
 ctx.save();ctx.translate(x,y);ctx.strokeStyle=gold;ctx.lineWidth=3;
 for(let j=0;j<8;j++){ctx.rotate(Math.PI/4);ctx.beginPath();ctx.ellipse(0,20,10,23,0,0,Math.PI*2);ctx.stroke()}ctx.restore()
 }
 function line(t,y,size,color=paper,font='Georgia'){
 ctx.textAlign='center';ctx.fillStyle=color;ctx.font='bold '+size+'px '+font;ctx.fillText(t,540,h*y,940)
 }
 line('XV    /    INTERCLUB TENIS ANDALUCÍA',.17,38,gold,'sans-serif');
 if(kind===1){
 line('Clasificación',.265,78);
 rank.slice(0,8).forEach((x,i)=>line((i+1)+'    ·    '+x.club.name+'    /    '+x.points+' pt',.34+i*.063,46,i%2?gold:paper))
 }else{
 line('JORNADA '+g.r+'   /   '+(s?'RESULTADO':'PRÓXIMO ENCUENTRO'),.26,32,gold,'sans-serif');
 line(g.home,.39,98);line(s?result(s).join('   –   '):'VS',.535,126,gold);line(g.away,.645,98);
 if(kind===2&&s)s.forEach((l,i)=>line(labels[i]+'     '+l,.712+i*.052,36));
 else line(s?'Dos individuales  ·  Un dobles':date(g)+'  ·  '+g.home,.77,43)
 }
 line('DEMOSTRACIÓN    /    DATOS FICTICIOS',.875,28,gold,'sans-serif')
}
const views={jornada:calendar,equipo:team,directo:direct,simulador:simulation,cuadro:draw,carteles:studio,duelo:duel,aficion:fans,mapa:villages,historia:historyView};


function nav(t){
 history.replaceState(null,'','#'+t);show(t,true)
}
function selectClub(i){club=db.club=i;refresh();save()}
function lines(){return labels.map((_,j)=>el('set'+j).value.trim())}
panel.oninput=e=>{if(e.target.id.startsWith('set'))el('liveScore').textContent=result(lines()).join(' – ')};
panel.onchange=e=>{
 let id=e.target.id,v=Number(e.target.value);
 if(id.startsWith('sim'))sim[id.slice(3)]=v?v-1:null;
 else if(id.startsWith('pick'))db.picks[id.slice(4)]=v?v-1:null;
 else switch(id){
 case 'game':chosen=v;break;
 case 'club':selectClub(v);break;
 case 'filter':filter=v;break;
 case 'p1':p1=v;break;
 case 'p2':p2=v;break;
 case 'vote':db.vote=v;break;
 case 'province':province=v;break;
 case 'art':art=v;break;
 case 'kind':kind=v;break;
 case 'format':format=v;break;
 default:return
 }
 save();show(tab);el(id)?.focus({preventScroll:true})
};
function download(){
 const c=el('poster');
 c.toBlob(blob=>{
  if(!blob){showToast('No se pudo exportar la imagen');return}
  const link=document.createElement('a'),url=URL.createObjectURL(blob);
  link.href=url;link.download='Interclub-pruebas-'+art+'.png';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  el('imageHint').textContent='Si no aparece la descarga, mantén pulsado el cartel y elige «Guardar imagen».';
 },'image/png')
}
el('jornada').onclick=async e=>{
 const b=e.target.closest('button[data-act]');if(!b)return;
 const {act,id}=b.dataset,i=Number(id),g=games[chosen];
 switch(act){
 case 'tab':return nav(id);
 case 'art':art=i;kind=0;return nav('carteles');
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
 showToast(act==='save'?'Provisional guardado · Tabla sin cambios':'Acta validada · Tabla y cartel actualizados');break
 }
 case 'undo':delete db.valid[chosen];bracket={};refresh();break;
 case 'clear':sim={};break;
 case 'resetDraw':bracket={};break;
 case 'win':{let [k,n,z]=id.split('_');bracket[k+'_'+n]=towns[z];for(let x in bracket)if(+x.split('_')[0]>+k)delete bracket[x];break}
 case 'post':db.posts[club]=el('post').value;showToast('Historia guardada en este navegador');break;
 case 'province':province=i;break;
 case 'download':return download();
 case 'copy':try{await navigator.clipboard.writeText(el('caption').value);showToast('Texto copiado')}catch{el('caption').select();showToast('Texto seleccionado para copiar')}return;
 case 'share':{
 let text=el('caption').value;
 let blob=await new Promise(r=>el('poster').toBlob(r));
 let files=[new File([blob],'Interclub.png',{type:'image/png'})];
 try{if(navigator.canShare?.({files}))await navigator.share({files,text});else{download();showToast('Imagen descargada para compartir')}}catch(err){if(err.name!=='AbortError')download()}return
 }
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

