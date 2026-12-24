'use strict';
{
const $=i=>document.getElementById(i),E=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>iso(new Date()),add=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((D(b)-D(a))/864e5),mon=s=>add(s,-((D(s).getDay()+6)%7));
const kw=s=>{const t=D(add(mon(s),3)),j=new Date(t.getFullYear(),0,4);return 1+Math.round((t-D(add(mon(iso(j)),3)))/6048e5)};
const WD=['So','Mo','Di','Mi','Do','Fr','Sa'],MO=['Jan.','Feb.','März','April','Mai','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dez.'];
const dm=s=>D(s).getDate()+'. '+MO[D(s).getMonth()],wdm=s=>WD[D(s).getDay()]+' '+dm(s),dmy=s=>dm(s)+' '+D(s).getFullYear();
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:null};
const k1=n=>Number(n).toFixed(1),hms=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x};
const pace=(s,k)=>hms(s/k)+'/km';
const S={weeks:{},plans:{},strength:{},checkins:{},race:null},ok={};
const db=Store;let W=mon(today()),sel=null,draft=null,ci=null,exSel='',started=today();
const arr=o=>Array.isArray(o)?o:[];
const wkm=w=>w?w.km??arr(w.runs).reduce((a,r)=>a+(r.km||0),0):null;
const sessions=()=>Object.entries(S.strength).map(([id,s])=>({...s,id,ex:arr(s.ex)})).sort((a,b)=>b.date<a.date?-1:b.date>a.date?1:0);
const runs=()=>Object.values(S.weeks).flatMap(w=>arr(w.runs)).sort((a,b)=>b.date<a.date?-1:1);
const planned=d=>arr(S.plans[mon(d)]?.sessions).filter(s=>s.date===d);
const keep=()=>{try{draft?localStorage.setItem('kraft-entwurf',JSON.stringify(draft)):localStorage.removeItem('kraft-entwurf')}catch{}};
// sets as text: 3 × 8 @ 70 kg
const setTxt=e=>{const s=arr(e.sets);if(!s.length)return e.hint||'';const u=e.unit==='s'?' s':'',f=x=>(x.n??'?')+u,same=s.every(x=>x.n===s[0].n&&x.kg===s[0].kg);
 return (same?s.length+' × '+f(s[0])+(s[0].kg!=null?' @ '+s[0].kg+' kg':''):s.map(x=>f(x)+(x.kg!=null?' @ '+x.kg+' kg':'')).join(', '))+(e.perSide?' pro Seite':'')};
const lastEx=(name,date,id)=>{for(const s of sessions())if(s.id!==id&&s.date<=date){const e=s.ex.find(x=>x.name.toLowerCase()===name.toLowerCase()&&arr(x.sets).length);if(e)return{s,e}}};
const runTxt=r=>`${E(r.title)}, ${k1(r.km)} km`+(r.sec?` in ${hms(r.sec)}, ${pace(r.sec,r.km)}`:'')+(r.hr?`, HF ${E(r.hr)}`:'')+(r.rpe!=null?`, RPE ${E(r.rpe)}`:'');
const planTxt=p=>`<b>${E(p.title)}</b>`+(p.km?`, ${E(p.km)} km`:'')+(p.pace?`, ${E(p.pace)}`:'')+(p.detail?`<br><span class="mute">${E(p.detail)}</span>`:'');

function head(){const r=S.race;if(!r)return;const t=today(),n=diff(t,r.date);$('rname').textContent=r.name;
 $('count').innerHTML=n>0?`${n} <small>${n===1?'Tag':'Tage'}</small>`:n===0?'Heute':'Gelaufen';
 const a=mon(r.start||t),c=Math.max(1,Math.round(diff(a,mon(r.date))/7)+1),now=Math.floor(diff(a,t)/7);
 $('stops').innerHTML=Array.from({length:c},(_,i)=>`<li class="${i<now?'past':i===now?'now':''}" title="KW ${kw(add(a,i*7))}"></li>`).join('');
 $('endL').textContent='KW '+kw(t)+(now>=0&&now<c?`, Woche ${now+1} von ${c}`:'');$('endR').textContent=dmy(r.date)}

function heute(){const t=today(),p=planned(t),w=S.weeks[mon(t)];$('tday').textContent=WD[D(t).getDay()]+', '+dmy(t);
 const done=arr(w?.runs).filter(r=>r.date===t).map(r=>`<p>Gelaufen: ${runTxt(r)}</p>`).concat(sessions().filter(s=>s.date===t).map(s=>`<p>Kraft: ${E(s.title)}</p>`)).join('');
 $('tplan').innerHTML=(p.length?p.map(x=>`<p style="font-size:18px">${planTxt(x)}</p>`+(x.type==='strength'?`<a href="#kraft">Zum Kraftlog</a>`:'')).join(''):ok.plans?'<p>Für heute ist keine Einheit geplant.</p>':'')+done;
 const c=Object.values(S.checkins).sort((a,b)=>a.date<b.date?1:-1).slice(0,7);
 $('recent').innerHTML='<h3 style="margin:28px 0 10px">Letzte Check-ins</h3>'+(c.map(x=>`<div class="day"><b>${wdm(x.date)}</b><div>${ciTxt(x)}</div></div>`).join('')||(ok.checkins?'<p class="mute">Noch kein Eintrag.</p>':''))}
const ciTxt=c=>E([c.rpe!=null&&'RPE '+c.rpe,c.sleep!=null&&c.sleep+' h Schlaf',c.note].filter(Boolean).join(', '))||'–';

const scale=(n,leg,v)=>`<fieldset><legend>${leg}</legend><div class="scale">${['',0,1,2,3,4,5,6,7,8,9,10].map(x=>`<label><input type="radio" name="${n}" id="${n}${x}" value="${x}" ${String(v??'')===String(x)?'checked':''}><span>${x===''?'–':x}</span></label>`).join('')}</div></fieldset>`;
function loadCi(date){const x=S.checkins[date];
 ci={date,sleep:x?.sleep??'',rpe:x?.rpe??'',note:x?.note||'',dirty:false}}
function form(){const x=S.checkins[ci.date];$('ci').innerHTML=`<h2>Check-in</h2><label>Tag<input type="date" id="cdate" value="${ci.date}" max="${today()}"></label>
<label>Schlaf letzte Nacht (Stunden)<input id="sleep" inputmode="decimal" placeholder="z. B. 7.5" autocomplete="off" value="${E(ci.sleep)}"></label>
${scale('rpe','Anstrengung des Trainings (RPE, – = kein Training)',ci.rpe)}
<label>Notiz<textarea id="note" rows="2" placeholder="z. B. Befinden, Beschwerden, Müdigkeit">${E(ci.note)}</textarea></label>
<div class="row"><button class="pri" id="csave">${x?'Änderung speichern':'Check-in speichern'}</button>${x?'<button type="button" class="txt" id="cdel">Eintrag löschen</button>':''}</div><p id="cmsg" class="sm" role="status"></p>`;gate()}
const gate=()=>{const b=$('csave');if(b)b.disabled=!ok.checkins};
$('ci').addEventListener('input',e=>{const t=e.target;if(t.id==='cdate')return;ci[t.name||t.id]=t.value;ci.dirty=true;$('cmsg').textContent='Noch nicht gespeichert'});
$('ci').addEventListener('change',e=>{if(e.target.id==='cdate'&&e.target.value){loadCi(e.target.value);form()}});
const wait=p=>p;
const err=e=>'Nicht gespeichert. Der Speicher dieses Browsers ist nicht verfügbar oder voll.';
$('ci').addEventListener('submit',async e=>{e.preventDefault();if(!ok.checkins)return;const c={...ci},sl=num(c.sleep);
 if(c.sleep!==''&&(sl==null||sl>24)){$('cmsg').textContent='Schlaf bitte als Stunden eingeben, z. B. 7.5.';return}
 if([c.sleep,c.rpe,c.note].every(v=>v==='')){$('cmsg').textContent='Noch nichts ausgefüllt.';return}
 $('csave').disabled=true;$('cmsg').textContent='Wird gespeichert …';ci.dirty=false;
 try{await wait(db.doc('checkins/'+c.date).set({date:c.date,sleep:sl,rpe:num(c.rpe),note:c.note.trim()||null,savedAt:new Date().toISOString()}),$('cmsg'));
  if(ci.date===c.date&&!ci.dirty)form();$('cmsg').textContent='Gespeichert.'}catch(x){ci.dirty=true;$('cmsg').textContent=err(x)}gate()});
const twice=(b,f)=>{if(b.dataset.sure)f();else{b.dataset.sure=1;b.textContent='Wirklich löschen?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Löschen'}},4000)}};
$('ci').addEventListener('click',e=>{if(e.target.id==='cdel')twice(e.target,async()=>{try{await db.doc('checkins/'+ci.date).delete();loadCi(ci.date);form();$('cmsg').textContent='Eintrag gelöscht.'}catch(x){$('cmsg').textContent=err(x)}})});

function woche(){const w=S.weeks[W],ps=arr(S.plans[W]?.sessions),end=add(W,6),st=sessions().filter(s=>s.date>=W&&s.date<=end),km=wkm(w),rs=arr(w?.runs),sec=w?.sec??rs.reduce((a,r)=>a+(r.sec||0),0),pk=ps.reduce((a,p)=>a+(+p.km||0),0);
 $('wtitle').textContent=`KW ${kw(W)}, ${dm(W)} bis ${dm(end)}`;
 $('wnums').innerHTML=`<div><strong>${km==null?'–':k1(km)}</strong>km gelaufen${pk?` von ${k1(pk)} geplant`:''}</div>`+(sec?`<div><strong>${hms(sec)}</strong>Laufzeit</div>`:'')+(w?.asc?`<div><strong>${E(w.asc)}</strong>Höhenmeter</div>`:'')+`<div><strong>${st.length}</strong>Krafteinheiten</div>`;
 $('wnote').textContent=!w?'Für diese Woche sind keine Laufdaten vorhanden.':[!rs.length?'Nur das Wochentotal ist vorhanden, keine Einzelläufe.':'',w.note||''].filter(Boolean).join(' ');
 $('wdays').innerHTML=Array.from({length:7},(_,i)=>{const d=add(W,i),c=S.checkins[d],a=[...ps.filter(p=>p.date===d).map(p=>'<span class="mute">Geplant:</span> '+planTxt(p)),...rs.filter(r=>r.date===d).map(runTxt),...st.filter(s=>s.date===d).map(s=>`Kraft: ${E(s.title)}`+(s.min?`, ${E(s.min)} min`:'')),...(c?[`<span class="mute">Check-in: ${ciTxt(c)}</span>`]:[])];
  return `<div class="day ${d===today()?'today':''}"><b>${wdm(d)}</b><div>${a.map(x=>`<div class="it">${x}</div>`).join('')||'<span class="mute">–</span>'}</div></div>`}).join('')}
$('wprev').onclick=()=>{W=add(W,-7);woche()};$('wnext').onclick=()=>{W=add(W,7);woche()};$('wnow').onclick=()=>{W=mon(today());woche()};

// Kraft
const nid=()=>today()+'-'+Math.random().toString(36).slice(2,8);
const mk=(title,ex)=>({id:nid(),date:today(),title,min:'',rpe:'',note:'',ex});
const from=(s,done)=>s.ex.map(e=>({name:e.name,unit:e.unit||null,perSide:!!e.perSide,sets:arr(e.sets).length?e.sets.map(x=>({kg:x.kg??'',n:x.n??'',done})):[{kg:'',n:'',done:false}]}));
const fromPlan=p=>arr(p.exercises).map(e=>({name:e.name,unit:e.unit||null,perSide:!!e.perSide,sets:Array.from({length:Math.min(20,+e.sets||1)},()=>({kg:e.kg??'',n:e.reps??'',done:false}))}));
function setRow(e,i,s,j){return `<div class="set"><span>${j+1}</span><input id="k-${i}-${j}" data-f="kg" inputmode="decimal" autocomplete="off" aria-label="Satz ${j+1} Gewicht in kg" value="${E(s.kg)}"><input id="n-${i}-${j}" data-f="n" inputmode="decimal" autocomplete="off" aria-label="Satz ${j+1} ${e.unit==='s'?'Sekunden':'Wiederholungen'}" value="${E(s.n)}"><button type="button" class="tick" data-a="tick" id="t-${i}-${j}" aria-pressed="${!!s.done}" aria-label="Satz ${j+1} erledigt">${s.done?'✓':''}</button></div>`}
function editor(){const ed=$('ed');if(!draft){const L=sessions().find(s=>s.ex.some(e=>arr(e.sets).length)),pl=planned(today()).filter(p=>p.type==='strength');
  ed.innerHTML=`<p class="mute">Starte mit einer Vorlage, passe Gewicht und Wiederholungen an und hake jeden Satz ab.</p>`+pl.map((p,i)=>`<button class="pri" data-a="plan" data-i="${i}">Geplante Einheit starten: ${E(p.title)}</button>`).join('')+`<div class="row">${L?`<button class="${pl.length?'':'pri'}" data-a="tpl" data-id="${E(L.id)}">Wie am ${dm(L.date)} starten</button>`:''}<button data-a="empty">Leere Einheit</button></div><p id="smsg" class="sm" role="status"></p>`;return}
 ed.innerHTML=`<label>Titel<input id="stitle" value="${E(draft.title)}"></label><div class="two"><label>Datum<input type="date" id="sdate" value="${E(draft.date)}"></label><label>Dauer (min)<input id="smin" inputmode="numeric" autocomplete="off" value="${E(draft.min)}"></label></div>`+
 draft.ex.map((e,i)=>{const l=lastEx(e.name,draft.date,draft.id);return `<div class="ex" data-i="${i}"><div class="row" style="justify-content:space-between"><h3>${E(e.name)}</h3><button type="button" class="txt sm" data-a="rmex">Entfernen</button></div><p class="mute sm">${l?`Zuletzt am ${dm(l.s.date)}: ${E(setTxt(l.e))}`:'Noch keine früheren Werte'}</p><div class="set h"><span></span><span>kg</span><span>${e.unit==='s'?'Sekunden':'Wdh.'}${e.perSide?' pro Seite':''}</span><span></span></div>${e.sets.map((s,j)=>setRow(e,i,s,j)).join('')}<div class="row"><button type="button" class="txt sm" data-a="addset">Satz hinzufügen</button>${e.sets.length>1?'<button type="button" class="txt sm" data-a="rmset">Letzten Satz entfernen</button>':''}</div></div>`}).join('')+
 `<div class="ex"><label>Übung hinzufügen<input id="newex" list="exn" autocomplete="off" placeholder="z. B. Back Squat"></label><div class="row" style="margin-top:8px"><label class="row" style="font-weight:400"><input type="checkbox" id="newsec" style="width:22px;min-height:22px;margin:0">In Sekunden messen</label><button type="button" data-a="addex">Hinzufügen</button></div></div>
 ${scale('srpe','Anstrengung (RPE)',draft.rpe)}<label>Notiz<textarea id="snote" rows="2">${E(draft.note)}</textarea></label>
 <p id="scount"></p><div class="row"><button type="button" class="pri" data-a="save">Einheit speichern</button><button type="button" class="txt" data-a="drop">Entwurf verwerfen</button></div><p id="smsg" class="sm" role="status">Der Entwurf bleibt auf diesem Gerät, bis du speicherst.</p>`;cnt()}
function cnt(){const a=draft.ex.flatMap(e=>e.sets);if($('scount'))$('scount').textContent=`${a.filter(s=>s.done).length} von ${a.length} Sätzen abgehakt. Nur abgehakte Sätze werden gespeichert.`}
$('ed').addEventListener('input',e=>{if(!draft)return;const t=e.target,b=t.closest('.ex[data-i]');
 if(b&&t.dataset.f){const i=+b.dataset.i,j=+t.id.split('-')[2],f=t.dataset.f,ss=draft.ex[i].sets,old=ss[j][f];ss[j][f]=t.value;for(let q=j+1;q<ss.length&&!ss[q].done&&ss[q][f]===old;q++){ss[q][f]=t.value;$(t.id.split('-')[0]+'-'+i+'-'+q).value=t.value}}
 else if(t.name==='srpe')draft.rpe=t.value;else{const m={stitle:'title',sdate:'date',smin:'min',snote:'note'}[t.id];if(m)draft[m]=t.value}keep()});
$('ed').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='newex'){e.preventDefault();act('addex')}});
$('ed').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act(b.dataset.a,b)});
async function act(a,b){const box=b?.closest('.ex[data-i]'),x=box&&draft.ex[+box.dataset.i];
 if(a==='empty')draft=mk('Krafttraining',[]);
 else if(a==='tpl'){const s=sessions().find(s=>s.id===b.dataset.id);if(!s)return;draft=mk(s.title,from({ex:s.ex.filter(e=>arr(e.sets).length)},false))}
 else if(a==='plan'){const p=planned(today()).filter(p=>p.type==='strength')[+b.dataset.i];draft=mk(p.title,fromPlan(p))}
 else if(a==='tick'){const[,i,j]=b.id.split('-'),s=draft.ex[i].sets[j];s.done=!s.done;b.setAttribute('aria-pressed',s.done);b.textContent=s.done?'✓':'';keep();cnt();return}
 else if(a==='addset'){const l=x.sets.at(-1);x.sets.push({kg:l?.kg??'',n:l?.n??'',done:false})}
 else if(a==='rmset')x.sets.pop();
 else if(a==='rmex')draft.ex.splice(+box.dataset.i,1);
 else if(a==='addex'){const n=$('newex').value.trim();if(!n)return;const l=lastEx(n,draft.date,draft.id);draft.ex.push(l?from({ex:[l.e]},false)[0]:{name:n,unit:$('newsec').checked?'s':null,perSide:false,sets:[1,2,3].map(()=>({kg:'',n:'',done:false}))})}
 else if(a==='drop'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Wirklich verwerfen?';return}draft=null}
 else if(a==='save'){const m=$('smsg'),d=draft;
  const ex=d.ex.map(e=>({name:e.name,unit:e.unit,perSide:!!e.perSide,sets:e.sets.filter(s=>s.done).map(s=>({kg:num(s.kg),n:num(s.n)}))})).filter(e=>e.sets.length);
  if(!ex.length&&!d.legacy){m.textContent='Hake zuerst mindestens einen Satz ab.';return}if(!d.date){m.textContent='Bitte ein Datum wählen.';return}
  b.disabled=true;m.textContent='Wird gespeichert …';
  try{await wait(db.doc('strength/'+d.id).set({date:d.date,title:d.title.trim()||'Krafttraining',min:num(d.min),rpe:num(d.rpe),note:d.note.trim()||null,ex:[...ex,...arr(d.hints)],savedAt:new Date().toISOString()}),m);if(draft===d)draft=null;keep();editor();$('smsg').textContent='Einheit gespeichert.';$('ed').scrollIntoView({block:'nearest'})}catch(z){b.disabled=false;m.textContent=err(z)}return}
 keep();editor()}
function kraft(){const ss=sessions(),names=[...new Set(ss.flatMap(s=>s.ex.filter(e=>arr(e.sets).length).map(e=>e.name)))].sort();
 $('exn').innerHTML=names.map(n=>`<option value="${E(n)}">`).join('');if(!names.includes(exSel))exSel=names.includes('Back Squat')?'Back Squat':names[0]||'';
 const key=names.join('|');if($('pex').dataset.key!==key){$('pex').dataset.key=key;$('pex').innerHTML=names.map(n=>`<option ${n===exSel?'selected':''}>${E(n)}</option>`).join('')}
 const pts=ss.map(s=>({s,e:s.ex.find(e=>e.name===exSel&&arr(e.sets).length)})).filter(p=>p.e),isK=pts.some(p=>p.e.sets.some(x=>x.kg!=null)),v=p=>Math.max(0,...p.e.sets.map(x=>(isK?x.kg:x.n)||0)),mx=Math.max(1,...pts.map(v));
 $('prog').innerHTML=pts.length?`<p class="mute sm" style="margin-bottom:8px">${isK?'Höchstes Gewicht':'Meiste '+(pts[0].e.unit==='s'?'Sekunden':'Wiederholungen')+' pro Satz'}, neueste zuerst</p><div class="hist">${pts.slice(0,20).map(p=>`<div><span>${dm(p.s.date)}</span><span class="track">${v(p)?`<i style="width:${v(p)/mx*100}%"></i>`:''}</span><span>${E(setTxt(p.e))}</span></div>`).join('')}</div>`:'<p class="mute">Noch keine Werte.</p>';
 const open=new Set([...$('slist').querySelectorAll('details[open]')].map(d=>d.dataset.id));
 $('slist').innerHTML=ss.map(s=>`<details class="ses" data-id="${E(s.id)}" ${open.has(s.id)?'open':''}><summary>${dm(s.date)}: ${E(s.title)}${s.min?', '+E(s.min)+' min':''}</summary>${s.ex.length?`<ul>${s.ex.map(e=>`<li>${E(e.name)}: ${E(setTxt(e))}</li>`).join('')}</ul>`:''}${s.rpe!=null?`<p>RPE ${E(s.rpe)}</p>`:''}${s.note?`<p class="mute">${E(s.note)}</p>`:''}<div class="row">${s.ex.some(e=>arr(e.sets).length)?'<button class="txt sm" data-s="tpl">Als Vorlage</button>':''}<button class="txt sm" data-s="edit">Bearbeiten</button><button class="txt sm" data-s="del">Löschen</button></div></details>`).join('')||(ok.strength?'<p class="mute">Noch keine Einheiten.</p>':'')}
$('pex').onchange=e=>{exSel=e.target.value;kraft()};
$('slist').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const id=b.closest('details').dataset.id,s=sessions().find(x=>x.id===id);if(!s)return;
 if(b.dataset.s==='del')return twice(b,()=>db.doc('strength/'+id).delete().catch(x=>{$('msg').textContent=err(x)}));
 if(draft){$('smsg').textContent='Zuerst den offenen Entwurf speichern oder verwerfen.';$('smsg').scrollIntoView({block:'center'});return}
 if(b.dataset.s==='tpl')draft=mk(s.title,from({ex:s.ex.filter(e=>arr(e.sets).length)},false));
 else draft={id,date:s.date,title:s.title,min:s.min??'',rpe:s.rpe??'',note:s.note||'',ex:from({ex:s.ex.filter(e=>arr(e.sets).length)},true),hints:s.ex.filter(e=>!arr(e.sets).length),legacy:true};
 keep();editor();$('v-kraft').scrollIntoView()});

function rennen(){const t=mon(today()),ks=Object.keys(S.weeks).sort(),rs=runs(),r=S.race;
 const cut=add(today(),-28),lr=rs.filter(x=>x.date>=cut).reduce((m,x)=>Math.max(m,x.km),0),mp=rs.reduce((a,x)=>a+(x.mpKm||0),0);
 $('rnums').innerHTML=`<div><strong>${k1(wkm(S.weeks[t])||0)}</strong>km diese Woche</div><div><strong>${k1(lr)}</strong>km längster Lauf, 4 Wochen</div><div><strong>${k1(mp)}</strong>km im Marathontempo</div>`;
 if(ks.length){let a=ks[0];const lim=add(t,-29*7);if(a<lim)a=lim;const L=[];for(let w=a;w<=t;w=add(w,7))L.push(w);if(!L.includes(sel))sel=t;
  const mx=Math.ceil(Math.max(50,...L.map(w=>wkm(S.weeks[w])||0))/50)*50;
  $('chart').innerHTML=Array.from({length:mx/50},(_,i)=>`<div class="grid" style="bottom:${(i+1)*50/mx*100}%"><span>${(i+1)*50}</span></div>`).join('')+L.map(w=>{const k=wkm(S.weeks[w]);return `<button data-w="${w}" class="${k==null?'none':''}" aria-pressed="${w===sel}" aria-label="KW ${kw(w)}: ${k==null?'keine Daten':k1(k)+' km'}"><i style="height:${(k||0)/mx*100}%"></i></button>`}).join('');
  $('xl').innerHTML=[L[0],L[L.length>>1],L.at(-1)].map(w=>`<span>KW ${kw(w)}</span>`).join('');
  $('ctab').innerHTML='<tr><th>Woche</th><th>km</th><th>Laufzeit</th></tr>'+[...L].reverse().map(w=>{const x=S.weeks[w],k=wkm(x),s=x&&(x.sec??arr(x.runs).reduce((a,r)=>a+(r.sec||0),0));return `<tr><td>KW ${kw(w)}, ab ${dm(w)}</td><td>${k==null?'–':k1(k)}</td><td>${s?hms(s):'–'}</td></tr>`}).join('');read()}
 $('longs').innerHTML=(l=>l.length?`<table><tr><th>Datum</th><th>km</th><th>Zeit</th><th>Pace</th></tr>${l.map(x=>`<tr><td>${dm(x.date)}</td><td>${k1(x.km)}</td><td>${x.sec?hms(x.sec):'–'}</td><td>${x.sec?hms(x.sec/x.km):'–'}</td></tr>`).join('')}</table>`:'<p class="mute">Noch keine.</p>')(rs.filter(x=>x.km>=20).slice(0,14));
 $('refs').innerHTML=r&&arr(r.refs).length?`<h3 style="margin:16px 0 8px">Bisherige Strassenmarathons</h3><table>${r.refs.map(x=>`<tr><td>${E(x.name)}</td><td>${dmy(x.date)}</td><td>${hms(x.sec)}</td></tr>`).join('')}</table>`:'';
 if(document.activeElement!==$('gtime')&&!$('gtime').dataset.dirty){$('gtime').value=r?.goalSec?hms(r.goalSec):'';gp()}}
function read(){const k=wkm(S.weeks[sel]);$('cread').innerHTML=`<b>KW ${kw(sel)}</b> (ab ${dm(sel)}): ${k==null?'keine Daten':k1(k)+' km'}${sel===mon(today())?', laufende Woche':''}. ${E(S.weeks[sel]?.note||'')}`}
$('chart').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;sel=b.dataset.w;for(const x of $('chart').querySelectorAll('button'))x.setAttribute('aria-pressed',x===b);read()});
const gs=()=>{const m=$('gtime').value.trim().match(/^(\d):([0-5]\d)(?::([0-5]\d))?$/);return m?m[1]*3600+m[2]*60+ +(m[3]||0):null};
function gp(){const s=gs();$('gpace').textContent=s?`Das sind ${pace(s,42.195)} über 42.195 km.`:$('gtime').value?'':'Noch keine Zielzeit festgelegt.'}
$('gtime').oninput=e=>{e.target.dataset.dirty=1;gp()};
$('goal').onsubmit=async e=>{e.preventDefault();const s=gs(),m=$('gmsg');if($('gtime').value.trim()&&!s){m.textContent='Bitte als h:mm:ss eingeben, z. B. 3:10:00.';return}if(!S.race){m.textContent='Daten sind noch nicht geladen.';return}
 m.textContent='Wird gespeichert …';try{await wait(db.doc('settings/race').update({goalSec:s}),m);delete $('gtime').dataset.dirty;m.textContent=s?'Zielzeit gespeichert.':'Zielzeit entfernt.'}catch(x){m.textContent=err(x)}};

function route(){if(!Store.cfg())return;const v=['heute','woche','kraft','rennen'].includes(location.hash.slice(1))?location.hash.slice(1):'heute';for(const x of['heute','woche','kraft','rennen'])$('v-'+x).hidden=x!==v;for(const a of document.querySelectorAll('nav a'))a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')}
addEventListener('hashchange',()=>{route();scrollTo(0,0)});
const draw=()=>{head();heute();woche();kraft();rennen();if(!draft&&!$('ed').contains(document.activeElement)){const m=$('smsg')?.textContent;editor();if(m)$('smsg').textContent=m}if(ci&&!ci.dirty&&!$('ci').contains(document.activeElement)){const m=$('cmsg')?.textContent;loadCi(ci.date);form();$('cmsg').textContent=m||''}gate()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==started){if(ci&&!ci.dirty&&ci.date===started)loadCi(today());started=today();W=mon(started);sel=null;form();draw()}});
function show(){const c=!Store.cfg();$('setup').hidden=!c;$('sync').hidden=c;document.querySelector('nav').hidden=c;if(c)for(const x of['heute','woche','kraft','rennen'])$('v-'+x).hidden=true;else route();$('cancel').hidden=true}
$('setup').addEventListener('submit',async e=>{e.preventDefault();const repo=$('repo').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/(\.git)?\/?$/,''),t=$('token').value.trim(),m=$('cerr');
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||!t){m.textContent='Bitte Repo (name/repo) und Token ausfüllen.';return}
 $('conn').disabled=true;m.textContent='Verbinde …';try{await Store.connect(repo,t);$('token').value='';m.textContent='';show()}catch(x){m.textContent=x.text||Store.explain(x)}$('conn').disabled=false});
$('snow').onclick=()=>Store.sync();
$('redo').onclick=()=>{$('repo').value=Store.cfg().repo;$('setup').hidden=false;$('cancel').hidden=false;$('setup').scrollIntoView()};
$('cancel').onclick=()=>{$('setup').hidden=true;$('token').value=''};
$('bye').onclick=e=>{const b=e.target,n=Store.pending();if(!b.dataset.sure){b.dataset.sure=1;b.textContent=n?`${n} nicht hochgeladene Einträge gehen verloren. Trotzdem trennen?`:'Token und Daten hier löschen?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Dieses Gerät trennen'},5000);return}Store.disconnect();draft=null;keep();location.reload()};
Store.status(s=>{$('stext').textContent=s.text;$('sync').className=s.state});
addEventListener('online',()=>Store.sync());
let seen=Date.now();document.addEventListener('visibilitychange',()=>{if(document.hidden)seen=Date.now();else if(Date.now()-seen>6e4)Store.sync()});
try{draft=JSON.parse(localStorage.getItem('kraft-entwurf')||'null')}catch{}
loadCi(today());form();editor();show();
Store.subscribe(v=>{for(const n of['weeks','plans','strength','checkins'])S[n]={};S.race=null;
 for(const[p,d]of Object.entries(v)){const[c,id]=p.split('/');if(p==='settings/race')S.race=d;else if(S[c]&&id&&d&&typeof d==='object')S[c][id]=d}
 if(Store.loaded())for(const n of['weeks','plans','strength','checkins','race'])ok[n]=true;draw()});
Store.sync();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
