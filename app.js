{
const MN=['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος','Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος'];
const MS=['Ιαν','Φεβ','Μαρ','Απρ','Μαΐ','Ιουν','Ιουλ','Αυγ','Σεπ','Οκτ','Νοε','Δεκ'];
const WD=['Κ','Δ','Τ','Τ','Π','Π','Σ'];
const LT={service:'Service',tyres:'Λάστιχα',damage:'Ζημιά',kteo:'ΚΤΕΟ',insurance:'Ασφάλεια',other:'Άλλο'};
const LS='car-rentals-v2',COLS=['cars','rentals','customers','logs','settings'];
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=new Intl.NumberFormat('el-GR',{style:'currency',currency:'EUR',maximumFractionDigits:2});
const money=v=>eur.format(+v||0);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const fd=s=>{if(!s)return '';const d=pd(s);return d.getDate()+' '+MS[d.getMonth()]};
const fdy=s=>{if(!s)return '';const d=pd(s);return d.getDate()+' '+MS[d.getMonth()]+' '+d.getFullYear()};
const span=(a,b)=>Math.round((pd(b)-pd(a))/864e5)+1;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const today=iso(new Date());
let S={cars:[],rentals:[],customers:[],logs:[],settings:[]},A=null,Y=new Date().getFullYear(),M=new Date().getMonth(),view='imerologio',selCar=null;
const ED={r:null,k:null,l:null,c:null};
const FS={h:{files:[],added:[],removed:[],saved:false},x:{files:[],added:[],removed:[],saved:false},k:{files:[],added:[],removed:[],saved:false},l:{files:[],added:[],removed:[],saved:false},c:{files:[],added:[],removed:[],saved:false}};
const soon=iso(new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate()+30));
const expTxt=f=>!f.exp?'':(f.exp<today?', έληξε '+fdy(f.exp):', λήγει '+fdy(f.exp));
const expWarn=c=>files(c).filter(f=>f.exp&&f.exp<=soon).sort((a,b)=>a.exp.localeCompare(b.exp));
let onCustSaved=null,scrolled=false,mode='grid',selDay=null;
try{mode=localStorage.getItem('cr-mode')||'grid'}catch(e){}

function loadLocal(){try{const v=JSON.parse(localStorage.getItem(LS)||'null');if(v)COLS.forEach(k=>{if(Array.isArray(v[k]))S[k]=v[k]})}catch(e){}}
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}}
function setSync(t,bad){const p=$('sync');p.textContent=t;p.className='sync'+(bad?' bad':'')}
async function put(kind,obj){obj=Object.assign({},obj);const a=S[kind],i=a.findIndex(x=>x.id===obj.id);if(i>=0)a[i]=obj;else a.push(obj);render();
  const {error}=await SB.from('items').upsert({id:obj.id,kind,data:obj,updated_at:new Date().toISOString()});if(error)setSync('Η αποθήκευση απέτυχε. Έλεγξε τη σύνδεση στο ίντερνετ και δοκίμασε ξανά.',1);else setSync(OKMSG)}
async function del(kind,id){S[kind]=S[kind].filter(x=>x.id!==id);render();
  const {error}=await SB.from('items').delete().eq('id',id);if(error)setSync('Η διαγραφή απέτυχε. Δοκίμασε ξανά.',1)}
function docsOf(sn){const arr=(sn&&sn.docs)||sn||[];return Array.from(arr).map(d=>{const v=typeof d.data==='function'?d.data():(d.data||d);return Object.assign({},v,{id:v.id||d.id})})}

const carOf=id=>S.cars.find(c=>c.id===id);
const custOf=id=>S.customers.find(c=>c.id===id);
const cname=r=>{const c=r.customerId&&custOf(r.customerId);return (c&&c.name)||r.customer||'Χωρίς όνομα'};
const plateHTML=c=>`<span class="plate"><i>GR</i><span>${esc(c?c.plate:'?')}</span></span>`;
const pays=r=>Array.isArray(r.payments)?r.payments:[];
const files=x=>Array.isArray(x.files)?x.files:[];
const URLS={};const furl=f=>URLS[f.id]||'#';
const sortedCars=()=>[...S.cars].sort((a,b)=>String(a.plate).localeCompare(String(b.plate),'el'));
function bounds(){return {ms:iso(new Date(Y,M,1)),me:iso(new Date(Y,M+1,0)),n:new Date(Y,M+1,0).getDate()}}
const unpaidOf=list=>list.reduce((s,r)=>s+pays(r).filter(p=>!p.paid&&p.date&&p.date<=today).reduce((a,p)=>a+(+p.amount||0),0),0);

function render(){
  renderAlerts();
  document.querySelectorAll('.tabs a,.bnav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+view));
  $('vCal').hidden=$('calhead').hidden=view!=='imerologio';$('vCars').hidden=view!=='autokinita';$('vCust').hidden=view!=='pelates';$('vProfit').hidden=view!=='kerdi';
  if(view==='imerologio')renderCal();else if(view==='autokinita')renderCars();else if(view==='kerdi')renderProfit();else renderCust();
}

function renderAlerts(){
  const day=n=>iso(new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate()+n));
  const items=[];
  sortedCars().forEach(c=>{
    const add=(what,d,win)=>{if(d&&d<=day(win))items.push({c,what,d})};
    add('ΚΤΕΟ',c.kteoNext,45);add('Ασφάλεια',c.insExp,30);
    files(c).forEach(f=>{if(f.exp&&!['ΚΤΕΟ','Ασφάλεια'].includes(f.kind))add(f.kind,f.exp,30)});
  });
  items.sort((a,b)=>a.d.localeCompare(b.d));
  const dueSoon=[];S.rentals.filter(r=>carOf(r.carId)).forEach(r=>pays(r).forEach((p,i)=>{if(!p.paid&&p.date&&p.date<=day(3))dueSoon.push({r,p,i})}));
  dueSoon.sort((a,b)=>a.p.date.localeCompare(b.p.date));
  const back=S.rentals.filter(r=>!r.returned&&r.end<=today&&r.end>=day(-60)&&carOf(r.carId)).sort((a,b)=>a.end.localeCompare(b.end));
  const pick=S.rentals.filter(r=>!r.handover&&!r.returned&&r.start<=day(1)&&r.start>=day(-3)&&r.end>=today&&carOf(r.carId)).sort((a,b)=>a.start.localeCompare(b.start));
  $('alerts').hidden=!items.length&&!back.length&&!dueSoon.length&&!pick.length;
  $('alerts').innerHTML=items.map(x=>{const n=span(today,x.d)-1;
    const when=n<0?'έληξε στις '+fdy(x.d):n===0?'λήγει σήμερα':'λήγει σε '+n+(n===1?' ημέρα':' ημέρες')+', στις '+fdy(x.d);
    return `<div class="al">${plateHTML(x.c)}<span><b>${esc(x.what)}</b> ${when}</span><button class="ghost sm" data-editcar="${esc(x.c.id)}">Άνοιγμα</button></div>`}).join('')+
    pick.map(r=>`<div class="al" style="border-color:var(--blue);background:color-mix(in srgb,var(--blue) 8%,var(--bg))">${plateHTML(carOf(r.carId))}<span><b>Παράδοση</b> ${r.start===today?'σήμερα':r.start>today?'αύριο':'από '+fdy(r.start)} σε ${esc(cname(r))}</span><button class="pri sm" data-hand="${esc(r.id)}">Παράδοση</button></div>`).join('')+
    dueSoon.map(x=>{const n=span(today,x.p.date)-1,c=carOf(x.r.carId);
      const when=n<0?'καθυστερεί από '+fdy(x.p.date):n===0?'σήμερα':'σε '+n+(n===1?' ημέρα':' ημέρες')+', στις '+fdy(x.p.date);
      return `<div class="al" style="${n<0?'':'border-color:var(--blue);background:color-mix(in srgb,var(--blue) 8%,var(--bg))'}">${plateHTML(c)}<span><b>Πληρωμή ${money(x.p.amount)}</b> από ${esc(cname(x.r))}, ${when}</span><button class="ghost sm" data-r="${esc(x.r.id)}">Άνοιγμα</button><button class="pri sm" data-t="${esc(x.r.id)}" data-i="${x.i}">Πληρώθηκα</button></div>`}).join('')+
    back.map(r=>`<div class="al" style="border-color:var(--blue);background:color-mix(in srgb,var(--blue) 8%,var(--bg))">${plateHTML(carOf(r.carId))}<span><b>Επιστροφή</b> ${r.end===today?'σήμερα':'από '+fdy(r.end)} από ${esc(cname(r))}, δεν έχει γίνει αποχρέωση</span><button class="pri sm" data-ret="${esc(r.id)}">Αποχρέωση</button></div>`).join('');
}
function renderCal(){
  const yrm=mode==='year',leap=Y%4===0&&(Y%100!==0||Y%400===0);
  const {ms,me,n}=yrm?{ms:Y+'-01-01',me:Y+'-12-31',n:leap?366:365}:bounds();
  $('mname').textContent=yrm?String(Y):MN[M]+' '+Y;
  const cars=sortedCars(),live=S.rentals.filter(r=>carOf(r.carId)),inM=live.filter(r=>r.start<=me&&r.end>=ms);
  let got=0,wait=0,late=0,used=0;const plist=[],old=[];
  live.forEach(r=>pays(r).forEach((p,i)=>{if(!p.date)return;
    if(p.date>=ms&&p.date<=me){plist.push({r,p,i});if(p.paid)got+=+p.amount||0;else wait+=+p.amount||0}
    else if(!p.paid&&p.date<ms)old.push({r,p,i});
    if(!p.paid&&p.date<today)late+=+p.amount||0}));
  inM.forEach(r=>{used+=span(r.start>ms?r.start:ms,r.end<me?r.end:me)});
  const occ=cars.length?Math.round(used/(cars.length*n)*100):0;
  $('kpis').innerHTML=[['blue',money(got),yrm?'Πληρώθηκα το '+Y:'Πληρώθηκα αυτόν τον μήνα'],['',money(wait),'Περιμένω ακόμα'],['red',money(late),'Καθυστερούν συνολικά'],['',occ+'%','Πληρότητα στόλου']]
    .map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  document.querySelectorAll('.seg button').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode));
  $('mgSec').hidden=mode!=='grid';$('tlSec').hidden=mode!=='cars';$('yrSec').hidden=!yrm;document.querySelector('#vCal .cols').hidden=yrm;
  if(mode==='grid'){$('mTitle').innerHTML='<b>'+MN[M]+' '+Y+'</b><span>'+(Y===new Date().getFullYear()&&M===new Date().getMonth()?'Τρέχων μήνας':'')+'</span><button class="ghost sm" data-mode="year">Όλος ο χρόνος</button>';renderGrid(live)}else if(yrm)renderYear(live);
  const tl=$('tl');tl.style.setProperty('--n',n);
  if(mode!=='cars'){}
  else if(!cars.length){tl.innerHTML=`<div class="empty">Δεν έχεις προσθέσει ακόμα αυτοκίνητα.<br><button class="pri" id="firstCar">Πρόσθεσε το πρώτο αυτοκίνητο</button></div>`;$('firstCar').onclick=()=>openCar(null)}
  else{
    const days=Array.from({length:n},(_,i)=>{const d=new Date(Y,M,i+1);return {i,we:d.getDay()===0||d.getDay()===6,now:iso(d)===today,w:WD[d.getDay()]}});
    let h=`<div class="trow head"><div class="lab"></div>${days.map(d=>`<div class="day${d.we?' we':''}${d.now?' now':''}" style="grid-column:${d.i+2}"><span>${d.w}</span><span>${d.i+1}</span></div>`).join('')}</div>`;
    h+=cars.map(c=>{
      const bars=inM.filter(r=>r.carId===c.id).map(r=>{const s=r.start>ms?r.start:ms,e=r.end<me?r.end:me,due=pays(r).some(p=>!p.paid&&p.date&&p.date<today);
        return `<button class="bar${r.start<ms?' cl':''}${r.end>me?' cr':''}${due?' due':''}" data-r="${esc(r.id)}" style="grid-column:${pd(s).getDate()+1}/${pd(e).getDate()+2}" title="${esc(cname(r)+', '+fd(r.start)+' έως '+fd(r.end))}">${esc(cname(r))}</button>`}).join('');
      const coins=live.filter(r=>r.carId===c.id).flatMap(r=>pays(r).filter(p=>p.date&&p.date>=ms&&p.date<=me).map(p=>
        `<button class="coin${p.paid?'':' pend'}" data-r="${esc(r.id)}" style="grid-column:${pd(p.date).getDate()+1}" title="${esc((p.paid?'Πληρώθηκα ':'Περιμένω ')+money(p.amount)+' στις '+fd(p.date))}" aria-label="Πληρωμή ${esc(money(p.amount))}"></button>`)).join('');
      const marks=S.logs.filter(l=>l.carId===c.id&&l.date>=ms&&l.date<=me).map(l=>
        `<button class="mark${l.type==='damage'?' damage':''}" data-l="${esc(l.id)}" style="grid-column:${pd(l.date).getDate()+1}" title="${esc((LT[l.type]||'')+' '+fd(l.date)+(l.note?': '+l.note:''))}" aria-label="${esc(LT[l.type]||'Καταχώριση')}"></button>`).join('');
      return `<div class="trow"><div class="lab">${plateHTML(c)}<small>${esc(c.model||'')}</small></div>${days.map(d=>`<div class="cell${d.we?' we':''}${d.now?' now':''}" style="grid-column:${d.i+2}"></div>`).join('')}${bars}${coins}${marks}</div>`}).join('');
    tl.innerHTML=h;
    if(mode!=='grid'&&!scrolled&&today.slice(0,7)===ms.slice(0,7)){scrolled=true;const sc=tl.parentElement;sc.scrollLeft=Math.max(0,(new Date().getDate()-4)*(sc.scrollWidth-150)/n)}
  }
  const pItem=x=>{const c=carOf(x.r.carId),lt=!x.p.paid&&x.p.date<today;
    return `<div class="item"><span class="dt${lt?' late':''}">${fd(x.p.date)}</span><button class="who" data-r="${esc(x.r.id)}">${esc(cname(x.r))}<small>${esc(c.plate)}${lt?', καθυστερεί':''}</small></button><span class="amt">${money(x.p.amount)}</span><button class="tog ${x.p.paid?'paid':'pend'}" data-t="${esc(x.r.id)}" data-i="${x.i}">${x.p.paid?'Πληρώθηκα ✓':'Πληρώθηκα;'}</button></div>`};
  plist.sort((a,b)=>a.p.date.localeCompare(b.p.date));old.sort((a,b)=>a.p.date.localeCompare(b.p.date));
  $('pays').innerHTML=(old.length?`<h4>Από προηγούμενους μήνες, ακόμα απλήρωτα</h4>${old.map(pItem).join('')}<h4 style="color:var(--mut)">Αυτόν τον μήνα</h4>`:'')+
    (plist.length?plist.map(pItem).join(''):'<p class="none">Δεν υπάρχουν πληρωμές αυτόν τον μήνα.</p>');
  inM.sort((a,b)=>a.start.localeCompare(b.start));
  $('rents').innerHTML=inM.length?inM.map(rentItem).join(''):'<p class="none">Καμία ενοικίαση αυτόν τον μήνα.</p>';
}
function renderYear(live){
  if(!S.cars.length){$('yrSec').innerHTML='<div class="empty">Δεν έχεις προσθέσει ακόμα αυτοκίνητα.</div>';return}
  const nc=S.cars.length,ys=Y+'-01-01',ye=Y+'-12-31',cnt={},pay={};
  live.forEach(r=>{const end=r.end<ye?r.end:ye;const d=pd(r.start>ys?r.start:ys);while(iso(d)<=end){const k=iso(d);cnt[k]=(cnt[k]||0)+1;d.setDate(d.getDate()+1)}
    pays(r).forEach(p=>{if(p.date&&p.date>=ys&&p.date<=ye){const o=pay[p.date]=pay[p.date]||{paid:0,pend:0};o[p.paid?'paid':'pend']+=+p.amount||0}})});
  const lvl=c=>{if(!c)return '';const f=c/nc;return f>2/3||nc===1?' l3':f>1/3?' l2':' l1'};
  let out='<div class="yr">';
  for(let m=0;m<12;m++){
    const first=new Date(Y,m,1),off=(first.getDay()+6)%7,nd=new Date(Y,m+1,0).getDate();let rd=0,mon=0,cells='';
    for(let i=0;i<off;i++)cells+='<span></span>';
    for(let d=1;d<=nd;d++){const k=iso(new Date(Y,m,d)),c=cnt[k]||0,p=pay[k];rd+=c;if(p)mon+=p.paid+p.pend;
      const tip=fdy(k)+': '+(c?c+' από '+nc+' νοικιασμένα':'όλα ελεύθερα')+(p?', πληρωμή '+money(p.paid+p.pend)+(p.pend?' (εκκρεμεί)':''):'');
      cells+=`<button class="yd${lvl(c)}${k===today?' now':''}" data-yday="${k}" title="${esc(tip)}" aria-label="${esc(tip)}">${d}${p?`<i class="${p.pend?'pd':''}"></i>`:''}</button>`}
    out+=`<div class="ym"><button class="ymh" data-ym="${m}"><b>${MN[m]}</b><small>${rd?rd+(rd===1?' ημέρα':' ημέρες'):'Χωρίς ενοικιάσεις'}${mon?', '+money(mon):''}</small></button><div class="yg">${['Δ','Τ','Τ','Π','Π','Σ','Κ'].map(w=>`<span class="w">${w}</span>`).join('')}${cells}</div></div>`}
  out+='</div><p class="legend"><span><i class="yd yk"></i>Ελεύθερο</span><span><i class="yd yk l1"></i>Λίγα νοικιασμένα</span><span><i class="yd yk l2"></i>Τα μισά</span><span><i class="yd yk l3"></i>Όλα ή σχεδόν όλα</span><span><i class="ydot"></i>Πληρώθηκα</span><span><i class="ydot pd"></i>Περιμένω πληρωμή</span><span>Πάτα μήνα ή μέρα για να τον δεις αναλυτικά.</span></p>';
  $('yrSec').innerHTML=out;
}
{const yb=document.createElement('button');yb.dataset.mode='year';yb.textContent='Όλος ο χρόνος';document.querySelector('.cal .seg').appendChild(yb);
 const yd=document.createElement('div');yd.id='yrSec';yd.hidden=true;$('mgSec').after(yd);const mt=document.createElement('div');mt.id='mTitle';mt.className='mtitle';$('mgSec').prepend(mt);}
const PAL=['#2347d6','#b03a7a','#0d7a6e','#b4580f','#5b45c2','#1b6f96','#8a4f2a','#9a2f2f'];
const carColor=id=>{const i=sortedCars().findIndex(c=>c.id===id);return PAL[(i<0?0:i)%PAL.length]};
function renderGrid(live){
  const {me}=bounds(),first=new Date(Y,M,1),off=(first.getDay()+6)%7;let cur=new Date(Y,M,1-off),out='';
  if(!S.cars.length){$('mgrid').innerHTML=`<div class="empty">Δεν έχεις προσθέσει ακόμα αυτοκίνητα.<br><button class="pri" id="firstCar2">Πρόσθεσε το πρώτο αυτοκίνητο</button></div>`;$('firstCar2').onclick=()=>openCar(null);return}
  while(iso(cur)<=me){
    const days=Array.from({length:7},(_,i)=>{const d=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()+i);return {v:iso(d),d,out:d.getMonth()!==M,we:i>4}});
    const ws=days[0].v,we=days[6].v,col=v=>days.findIndex(x=>x.v===v);
    const segs=live.filter(r=>r.start<=we&&r.end>=ws).map(r=>({r,s:col(r.start<ws?ws:r.start),e:col(r.end>we?we:r.end)})).sort((a,b)=>a.s-b.s||(b.e-b.s)-(a.e-a.s));
    const lanes=[];segs.forEach(g=>{let l=lanes.findIndex(x=>x<g.s);if(l<0){l=lanes.length;lanes.push(g.e)}else lanes[l]=g.e;g.l=l});
    const bg=days.map(x=>`<button class="dc${x.out?' out':x.we?' we':''}${x.v===today?' now':''}" data-day="${x.v}" aria-label="Νέα ενοικίαση από ${fdy(x.v)}"></button>`).join('');
    const hd=days.map((x,i)=>{
      const ps=live.flatMap(r=>pays(r).filter(p=>p.date===x.v).map(p=>`<button class="pm${p.paid?'':' pend'}" data-r="${esc(r.id)}" title="${esc((p.paid?'Πληρώθηκα ':'Περιμένω ')+money(p.amount)+' από '+cname(r))}">${esc(Math.round(+p.amount||0))} €</button>`)).join('');
      const ls=S.logs.filter(l=>l.date===x.v&&carOf(l.carId)).map(l=>`<button class="mark${l.type==='damage'?' damage':''}" data-l="${esc(l.id)}" title="${esc(carOf(l.carId).plate+', '+(LT[l.type]||'')+(l.note?': '+l.note:''))}" aria-label="${esc(LT[l.type]||'Καταχώριση')}"></button>`).join('');
      return `<div class="dn${x.out?' out':''}${x.v===today?' now':''}" style="grid-column:${i+1}"><b>${x.d.getDate()}</b>${ps}${ls}</div>`}).join('');
    const ev=segs.map(g=>{const c=carOf(g.r.carId),due=pays(g.r).some(p=>!p.paid&&p.date&&p.date<today);
      return `<button class="ev${g.r.start<ws?' cl':''}${g.r.end>we?' cr':''}${due?' due':''}" data-r="${esc(g.r.id)}" style="grid-row:${g.l+2};grid-column:${g.s+1}/${g.e+2};background:${carColor(c.id)}" title="${esc(c.plate+', '+cname(g.r)+', '+fd(g.r.start)+' έως '+fd(g.r.end))}">${g.r.returned?'✓ ':''}${esc(c.plate)} <em>${esc(cname(g.r))}</em></button>`}).join('');
    out+=`<div class="wk"><div class="wbg">${bg}</div><div class="wfg">${hd}${ev}</div></div>`;
    cur=new Date(cur.getFullYear(),cur.getMonth(),cur.getDate()+7);
  }
  $('mgrid').innerHTML=out;
  const mob=matchMedia('(max-width:700px)').matches;
  if(mob&&(!selDay||selDay.slice(0,7)!==iso(new Date(Y,M,1)).slice(0,7)))selDay=today.slice(0,7)===iso(new Date(Y,M,1)).slice(0,7)?today:iso(new Date(Y,M,1));
  if(!mob){$('dayP').innerHTML='';return}
  document.querySelectorAll('.dc').forEach(b=>b.classList.toggle('sel',b.dataset.day===selDay));
  const d=selDay,on=live.filter(r=>r.start<=d&&r.end>=d),lines=[];
  on.forEach(r=>{const c=carOf(r.carId),tag=r.start===d?'<span class="tag">Παραλαβή</span>':r.end===d?'<span class="tag out">Επιστροφή</span>':'';
    lines.push(`<div class="ln">${plateHTML(c)}<button class="who" data-r="${esc(r.id)}" style="flex:1">${esc(cname(r))}<small>${fd(r.start)} έως ${fd(r.end)}</small></button>${tag}</div>`)});
  live.forEach(r=>pays(r).forEach((p,i)=>{if(p.date===d)lines.push(`<div class="ln"><span style="flex:1">Πληρωμή <b>${money(p.amount)}</b> από ${esc(cname(r))}</span><button class="tog ${p.paid?'paid':'pend'}" data-t="${esc(r.id)}" data-i="${i}">${p.paid?'Πληρώθηκα ✓':'Πληρώθηκα;'}</button></div>`)}));
  S.logs.filter(l=>l.date===d&&carOf(l.carId)).forEach(l=>lines.push(`<div class="ln">${plateHTML(carOf(l.carId))}<button class="who" data-l="${esc(l.id)}" style="flex:1">${esc(LT[l.type]||'')}<small>${esc(l.note||'')}</small></button></div>`));
  const free=sortedCars().filter(c=>!on.some(r=>r.carId===c.id));
  $('dayP').innerHTML=`<div class="dayp"><h3>${fdy(d)}</h3>${lines.join('')||'<p class="none">Τίποτα προγραμματισμένο.</p>'}<p class="sub">${free.length?'Ελεύθερα: '+free.map(c=>esc(c.plate)).join(', '):'Όλα τα αυτοκίνητα είναι νοικιασμένα.'}</p>${free.length?`<button class="pri" data-newday="${d}">Νέα ενοικίαση από ${fd(d)}</button>`:''}</div>`;
}
const chargeDays=(s,e)=>Math.max(1,span(s,e)-1);
function rentItem(r){const c=carOf(r.carId),tot=pays(r).reduce((s,p)=>s+(+p.amount||0),0),d=chargeDays(r.start,r.end);
  return `<div class="item r"><button class="who" data-r="${esc(r.id)}">${plateHTML(c)} ${esc(cname(r))}<small>${fdy(r.start)} έως ${fdy(r.end)}, ${d} ${d===1?'ημέρα':'ημέρες'}</small></button><span class="amt">${money(tot)}</span></div>`}

function renderCars(){
  const cars=sortedCars();whoHad();
  if(!cars.length){$('carGrid').innerHTML='<p class="none">Δεν έχεις προσθέσει ακόμα αυτοκίνητα.</p>';$('carDet').innerHTML='';return}
  if(!selCar||!carOf(selCar))selCar=cars[0].id;
  $('carGrid').innerHTML=cars.map(c=>{
    const now=S.rentals.find(r=>r.carId===c.id&&!r.returned&&r.start<=today&&(r.end>=today||!r.returned&&r.end>=iso(new Date(Date.now()-60*864e5))));
    const next=S.rentals.filter(r=>r.carId===c.id&&r.start>today).sort((a,b)=>a.start.localeCompare(b.start))[0];
    const lastSrv=S.logs.filter(l=>l.carId===c.id&&l.type==='service').sort((a,b)=>b.date.localeCompare(a.date))[0];
    return `<button class="card${c.id===selCar?' on':''}" data-car="${esc(c.id)}">${plateHTML(c)}<span>${esc(c.model||'')}${c.year?' ('+esc(c.year)+')':''}</span>
      ${now&&!now.returned?`<span class="row"><span class="st busy" style="flex:1">Νοικιασμένο σε ${esc(cname(now))} έως ${fd(now.end)}</span>${now.handover?`<span class="pri sm" style="display:inline-flex;align-items:center;border-radius:10px;padding:0 12px;min-height:36px" data-ret="${esc(now.id)}">Αποχρέωση</span>`:`<span class="pri sm" style="display:inline-flex;align-items:center;border-radius:10px;padding:0 12px;min-height:36px" data-hand="${esc(now.id)}">Παράδοση</span>`}</span>`:''}<span class="st${now?' busy':''}"${now&&!now.returned?' hidden':''}>${now?'Νοικιασμένο σε '+esc(cname(now))+' έως '+fd(now.end):'Διαθέσιμο'+(next?', επόμενη '+fd(next.start):'')}</span>
      ${c.kteoNext?`<small${c.kteoNext<=soon?' class="warn"':''}>ΚΤΕΟ ${c.kteoNext<today?'έληξε':'έως'} ${fdy(c.kteoNext)}</small>`:''}
      ${expWarn(c).filter(f=>f.kind!=='ΚΤΕΟ').length?`<small class="warn">${esc(expWarn(c).filter(f=>f.kind!=='ΚΤΕΟ').map(f=>f.kind+(f.exp<today?' έληξε':' λήγει '+fd(f.exp))).join(', '))}</small>`:''}
      <small>${lastSrv?'Τελευταίο service '+fdy(lastSrv.date)+(lastSrv.km?', '+esc(Number(lastSrv.km).toLocaleString('el-GR'))+' χλμ':''):'Δεν έχει καταγραφεί service'}</small></button>`}).join('');
  const c=carOf(selCar),logs=S.logs.filter(l=>l.carId===c.id).sort((a,b)=>b.date.localeCompare(a.date));
  const rents=S.rentals.filter(r=>r.carId===c.id).sort((a,b)=>b.start.localeCompare(a.start));
  const yr=String(new Date().getFullYear()),cost=logs.filter(l=>l.date.startsWith(yr)).reduce((s,l)=>s+(+l.cost||0),0);
  const inc=rents.reduce((s,r)=>s+pays(r).filter(p=>p.paid&&p.date&&p.date.startsWith(yr)).reduce((a,p)=>a+(+p.amount||0),0),0);
  const km=logs.reduce((m,l)=>Math.max(m,+l.km||0),0);
  $('carDet').innerHTML=`<div class="det"><div class="hrow"><h3>${plateHTML(c)} ${esc(c.model||'')}</h3><div class="acts"><button class="pri" data-newlog="${esc(c.id)}">Νέα καταχώριση</button><button class="ghost" data-editcar="${esc(c.id)}">Στοιχεία αυτοκινήτου</button></div></div>
    <p class="sub">Φέτος: έσοδα ${money(inc)}, έξοδα ${money(cost)}${km?', τελευταία χιλιόμετρα '+km.toLocaleString('el-GR'):''}${c.vin?', πλαίσιο '+esc(c.vin):''}</p>
    ${c.note?`<p class="sub" style="white-space:pre-wrap">${esc(c.note)}</p>`:''}
    <div><h3 style="margin-bottom:6px">Έγγραφα</h3>${files(c).length?`<div class="files">${files(c).map(f=>`<div class="f" style="grid-template-columns:48px minmax(0,1fr)">${/^image\//.test(f.type||'')?`<img src="${esc(furl(f))}" alt="">`:'<span class="pdf">PDF</span>'}<span><a href="${esc(furl(f))}" target="_blank" rel="noopener">${esc(f.kind||f.name||'Έγγραφο')}</a><small${f.exp&&f.exp<=soon?' class="warn"':''}>${esc(f.name||'')}${esc(expTxt(f))}</small></span></div>`).join('')}</div>`:`<p class="none">Δεν έχεις ανεβάσει έγγραφα. Πάτα «Στοιχεία αυτοκινήτου» για άδεια, ασφάλεια, τέλη.</p>`}</div>
    <div class="dgrid"><div><h3>Ιστορικό</h3>${logs.length?logs.map(l=>{const r=l.rentalId&&S.rentals.find(x=>x.id===l.rentalId);
      return `<button class="log" data-l="${esc(l.id)}"><span class="dt">${fdy(l.date)}</span><span><span class="chip ${esc(l.type)}">${esc(LT[l.type]||'Άλλο')}</span>${files(l).length?`<span class="clip">${files(l).length} ${files(l).length===1?'αρχείο':'αρχεία'}</span>`:''}${l.note?`<p>${esc(l.note)}</p>`:''}${r?`<p>Ενοικίαση: ${esc(cname(r))}, ${fd(r.start)} έως ${fd(r.end)}</p>`:''}</span><span class="amt">${l.cost?money(l.cost):''}${l.km?`<small style="display:block;color:var(--mut);font-weight:400">${(+l.km).toLocaleString('el-GR')} χλμ</small>`:''}</span></button>`}).join(''):'<p class="none">Καμία καταχώριση ακόμα. Γράψε εδώ service, λάστιχα, ζημιές, ΚΤΕΟ.</p>'}</div>
    <div><h3>Ενοικιάσεις</h3>${rents.length?rents.map(rentItem).join(''):'<p class="none">Καμία ενοικίαση ακόμα.</p>'}</div></div></div>`;
}

function whoHad(){
  const sel=$('wCar'),cur=sel.value;sel.innerHTML=sortedCars().map(c=>`<option value="${esc(c.id)}">${esc(c.plate)}${c.model?' '+esc(c.model):''}</option>`).join('');if(cur&&carOf(cur))sel.value=cur;
  const d=$('wDate').value,t=$('wTime').value,out=$('wRes');
  if(!sel.value||!d){out.innerHTML='';return}
  let rs=S.rentals.filter(r=>r.carId===sel.value&&r.start<=d&&(r.returned?r.returned.date:r.end)>=d);
  if(t&&rs.length>1){rs=rs.filter(r=>{const st=r.start===d&&r.handover&&r.handover.time,en=r.returned&&r.returned.date===d&&r.returned.time;return !(st&&r.handover.time>t)&&!(en&&r.returned.time<t)})}
  if(!rs.length){out.innerHTML=`<p class="none" style="color:var(--ink)">Στις ${fdy(d)}${t?' '+esc(t):''} το αυτοκίνητο <b>δεν ήταν νοικιασμένο</b>.</p>`;return}
  out.innerHTML=(rs.length>1?'<p class="sub red">Εκείνη τη μέρα το είχαν δύο πελάτες. Βάλε ώρα για να βρεις ποιος.</p>':'')+rs.map(r=>{const k=r.customerId&&custOf(r.customerId)||{},h=r.handover,x=r.returned;
    const rows=[['Τηλέφωνο',k.phone],['Ταυτότητα',k.idNo],['Δίπλωμα',k.license],['ΑΦΜ',k.afm],['Διεύθυνση',k.address],['Πρόσθετος οδηγός',r.driver2&&r.driver2.name?r.driver2.name+(r.driver2.phone?', '+r.driver2.phone:''):''],['Παραλαβή',h?fdy(h.date)+(h.time?' '+h.time:''):fdy(r.start)+' (προγραμματισμένη)'],['Επιστροφή',x?fdy(x.date)+(x.time?' '+x.time:''):fdy(r.end)+' (προγραμματισμένη)']].filter(v=>v[1]);
    let warn='';if(t){if(r.start===d&&h&&h.time&&h.time>t)warn='Προσοχή: παραλήφθηκε στις '+h.time+', μετά την ώρα που έψαξες.';if(x&&x.date===d&&x.time&&x.time<t)warn='Προσοχή: επιστράφηκε στις '+x.time+', πριν την ώρα που έψαξες.'}
    return `<div class="wcard"><b style="font:700 20px Commissioner,sans-serif">${esc(cname(r))}</b><dl>${rows.map(v=>`<dt>${v[0]}</dt><dd>${esc(v[1])}</dd>`).join('')}</dl>${warn?`<p class="sub red">${esc(warn)}</p>`:''}<div class="row">${r.customerId?`<button class="pri sm" data-k="${esc(r.customerId)}">Καρτέλα πελάτη</button>`:''}<button class="ghost sm" data-r="${esc(r.id)}">Ενοικίαση</button></div></div>`}).join('');
}
['wCar','wDate','wTime'].forEach(id=>$(id).addEventListener('input',whoHad));
let per='year';
function renderProfit(){
  const y=new Date().getFullYear();
  const P={year:[y+'-01-01',y+'-12-31','φέτος'],last:[(y-1)+'-01-01',(y-1)+'-12-31','πέρσι'],'12m':[iso(new Date(Date.now()-365*864e5)),today,'τους τελευταίους 12 μήνες'],all:['0000-01-01','9999-12-31','από την αρχή']};
  const [a,b,label]=P[per]||P.year;
  document.querySelectorAll('#pPer button').forEach(x=>x.classList.toggle('on',x.dataset.per===per));
  const cars=sortedCars();
  if(!cars.length){$('pKpis').innerHTML='';$('pList').innerHTML='<p class="none">Δεν έχεις προσθέσει ακόμα αυτοκίνητα.</p>';return}
  const rows=cars.map(c=>{let inc=0,pend=0,exp=0,days=0;const by={};
    S.rentals.filter(r=>r.carId===c.id).forEach(r=>{
      pays(r).forEach(p=>{if(!p.date||p.date<a||p.date>b)return;if(p.paid)inc+=+p.amount||0;else pend+=+p.amount||0});
      const s=r.start>a?r.start:a,e0=r.returned?r.returned.date:r.end,e=e0<b?e0:b;if(s<=e)days+=chargeDays(s,e)});
    S.logs.filter(l=>l.carId===c.id&&l.date>=a&&l.date<=b&&+l.cost).forEach(l=>{exp+=+l.cost;by[l.type]=(by[l.type]||0)+(+l.cost)});
    {const fx=fixedCost(c,a,b);if(fx){exp+=fx;by.fixed=fx}}
    return {c,inc,pend,exp,profit:inc-exp,days,by}});
  rows.sort((x,z)=>z.profit-x.profit);
  const T=rows.reduce((t,r)=>({inc:t.inc+r.inc,pend:t.pend+r.pend,exp:t.exp+r.exp,days:t.days+r.days}),{inc:0,pend:0,exp:0,days:0});
  const lose=rows.filter(r=>r.profit<0).length,net=T.inc-T.exp;
  $('pKpis').innerHTML=[['blue',money(T.inc),'Έσοδα '+label],['',money(T.exp),'Έξοδα '+label],[net<0?'red':'blue',money(net),'Καθαρό κέρδος'],[lose?'red':'',lose+' από '+rows.length,'Αυτοκίνητα που χάνουν']]
    .map(k=>`<div class="kpi ${k[0]}"><b>${k[1]}</b><span>${k[2]}</span></div>`).join('');
  const max=Math.max(1,...rows.map(r=>Math.abs(r.profit)));
  const verdict=r=>r.profit>0?'<span class="badge win">Βγάζει χρήματα</span>':r.profit<0?'<span class="badge lose">Χάνει χρήματα</span>':(r.inc||r.exp)?'<span class="badge zero">Ισοφαρίζει</span>':'<span class="badge zero">Χωρίς κίνηση</span>';
  const brk=r=>Object.entries(r.by).sort((x,z)=>z[1]-x[1]).map(([k,v])=>(k==='fixed'?'Σταθερά':LT[k]||'Άλλο')+' '+money(v)).join(', ');
  $('pList').innerHTML=rows.map(r=>`<button class="pr" data-gocar="${esc(r.c.id)}">
      <span class="pc">${plateHTML(r.c)}<small>${esc(r.c.model||'')}${r.days?(r.c.model?', ':'')+r.days+(r.days===1?' ημέρα':' ημέρες')+' νοικιασμένο':''}</small></span>
      <span class="num"><small>Έσοδα</small>${money(r.inc)}</span>
      <span class="num"><small>Εκκρεμούν</small>${r.pend?money(r.pend):'0 €'}</span>
      <span class="num"><small>Έξοδα</small>${money(r.exp)}</span>
      <span class="num"><small>Κέρδος</small><span class="big ${r.profit<0?'neg':'pos'}">${money(r.profit)}</span></span>
      <span class="verdict">${verdict(r)}<span class="pbar"><i class="${r.profit<0?'neg':''}" style="width:${Math.round(Math.abs(r.profit)/max*100)}%"></i></span><small>${r.inc>0?'Περιθώριο '+Math.round(r.profit/r.inc*100)+'%':''}${r.inc>0&&r.exp?'. ':''}${r.exp?'Έξοδα: '+esc(brk(r)):''}</small></span>
    </button>`).join('')+
    `<div class="pr tot"><span class="pc"><b>Σύνολο</b><small>${T.days} ημέρες ενοικίασης</small></span><span class="num"><small>Έσοδα</small>${money(T.inc)}</span><span class="num"><small>Εκκρεμούν</small>${money(T.pend)}</span><span class="num"><small>Έξοδα</small>${money(T.exp)}</span><span class="num"><small>Κέρδος</small><span class="big ${net<0?'neg':'pos'}">${money(net)}</span></span><span class="verdict">${T.pend?`<small>Αν πληρωθούν και τα ${money(T.pend)} που εκκρεμούν, το κέρδος γίνεται ${money(net+T.pend)}.</small>`:''}</span></div>`;
}
async function saveICS(txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar;charset=utf-8'}));a.download='lixeis-kteo-asfaleies.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
const icsEsc=s=>String(s).replace(/[\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');
function icsAll(){const ev=[];
  sortedCars().forEach(c=>{
    if(c.kteoNext)ev.push({uid:c.id+'-kteo@enoikiaseis',d:c.kteoNext,t:'ΚΤΕΟ '+c.plate+' λήγει'});
    if(c.insExp)ev.push({uid:c.id+'-ins@enoikiaseis',d:c.insExp,t:'Ασφάλεια '+c.plate+' λήγει'});
    files(c).forEach(f=>{if(f.exp&&!['ΚΤΕΟ','Ασφάλεια'].includes(f.kind))ev.push({uid:c.id+'-'+String(f.id).replace(/\W/g,'').slice(-20)+'@enoikiaseis',d:f.exp,t:f.kind+' '+c.plate+' λήγει'})})});
  if(!ev.length)return '';
  const st=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const al=(p,t)=>'BEGIN:VALARM\r\nTRIGGER:'+p+'\r\nACTION:DISPLAY\r\nDESCRIPTION:'+icsEsc(t)+'\r\nEND:VALARM\r\n';
  return 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Enoikiaseis//EL\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\n'+ev.map(e=>{const n=pd(e.d);n.setDate(n.getDate()+1);
    return 'BEGIN:VEVENT\r\nUID:'+e.uid+'\r\nDTSTAMP:'+st+'\r\nDTSTART;VALUE=DATE:'+e.d.replace(/-/g,'')+'\r\nDTEND;VALUE=DATE:'+iso(n).replace(/-/g,'')+'\r\nSUMMARY:'+icsEsc(e.t)+'\r\nDESCRIPTION:'+icsEsc('Ανανέωσέ το πριν λήξει.')+'\r\nTRANSP:TRANSPARENT\r\n'+al('-P29DT15H',e.t+' σε 1 μήνα')+al('-P6DT15H',e.t+' σε 1 εβδομάδα')+'END:VEVENT\r\n'}).join('')+'END:VCALENDAR\r\n'}
$('calExp').onclick=async()=>{const txt=icsAll(),m=$('calMsg');m.style.color='';
  if(!txt){m.textContent='Δεν έχεις βάλει ακόμα ημερομηνίες ΚΤΕΟ ή ασφάλειας. Άνοιξε «Στοιχεία αυτοκινήτου» σε κάθε αυτοκίνητο και συμπλήρωσέ τες.';return}
  try{await saveICS(txt);m.style.color='var(--blue)';m.textContent='Άνοιξε το αρχείο που κατέβηκε και πάτα «Προσθήκη όλων» στο ημερολόγιο. Κάθε φορά που αλλάζεις ημερομηνία ΚΤΕΟ ή ασφάλειας, πάτα ξανά το κουμπί.'}
  catch(e){m.textContent='Δεν κατέβηκε το αρχείο. Δοκίμασε ξανά.'}};
function renderCust(){
  const q=$('q').value.trim().toLowerCase();
  const list=[...S.customers].filter(c=>!q||[c.name,c.phone,c.idNo,c.afm,c.email,c.license].some(v=>String(v||'').toLowerCase().includes(q))).sort((a,b)=>String(a.name).localeCompare(String(b.name),'el'));
  $('custList').innerHTML=list.length?list.map(c=>{const rs=S.rentals.filter(r=>r.customerId===c.id),un=unpaidOf(rs);
    const lic=c.licExp&&c.licExp<today;
    return `<div class="cust"><button class="who" data-k="${esc(c.id)}">${esc(c.name||'Χωρίς όνομα')}<small>${esc([c.phone,c.idNo&&'ΑΔΤ '+c.idNo].filter(Boolean).join(', '))}${files(c).length?', '+files(c).length+' έγγραφα':''}${lic?' <span class="red">Το δίπλωμα έχει λήξει</span>':''}</small></button>
      <span class="amt">${rs.length} ${rs.length===1?'ενοικίαση':'ενοικιάσεις'}${un?`<small class="red" style="display:block">χρωστά ${money(un)}</small>`:''}</span></div>`}).join(''):`<p class="none">${q?'Δεν βρέθηκε πελάτης.':'Δεν έχεις πελάτες ακόμα.'}</p>`;
}

document.addEventListener('click',e=>{
  const g=s=>e.target.closest(s);let t;
  if(t=g('[data-hand]')){const r=S.rentals.find(x=>x.id===t.dataset.hand);if(r)openHand(r);return}
  if(t=g('[data-ret]')){const r=S.rentals.find(x=>x.id===t.dataset.ret);if(r)openReturn(r);return}
  if(t=g('[data-t]')){const r=S.rentals.find(x=>x.id===t.dataset.t);if(!r)return;const ps=pays(r).map(p=>Object.assign({},p)),p=ps[+t.dataset.i];if(p){p.paid=!p.paid;put('rentals',Object.assign({},r,{payments:ps}))}return}
  if(t=g('[data-r]')){const r=S.rentals.find(x=>x.id===t.dataset.r);if(r)openRental(r);return}
  if(t=g('[data-l]')){const l=S.logs.find(x=>x.id===t.dataset.l);if(l)openLog(l);return}
  if(t=g('[data-k]')){const k=custOf(t.dataset.k);if(k)openCust(k);return}
  if(t=g('[data-car]')){selCar=t.dataset.car;renderCars();$('carDet').scrollIntoView({behavior:'smooth',block:'start'});return}
  if(t=g('[data-newlog]')){openLog(null,t.dataset.newlog);return}
  if(t=g('[data-editcar]')){openCar(carOf(t.dataset.editcar));return}
  if(t=g('[data-gocar]')){selCar=t.dataset.gocar;location.hash='#autokinita';return}
  if(t=g('[data-per]')){per=t.dataset.per;renderProfit();return}
  if(t=g('[data-yday]')){const k=t.dataset.yday,d=pd(k);Y=d.getFullYear();M=d.getMonth();selDay=k;mode='grid';try{localStorage.setItem('cr-mode',mode)}catch(e){}render();window.scrollTo({top:0});return}
  if(t=g('[data-ym]')){M=+t.dataset.ym;mode='grid';try{localStorage.setItem('cr-mode',mode)}catch(e){}render();window.scrollTo({top:0});return}
  if(t=g('[data-day]')){if(matchMedia('(max-width:700px)').matches){selDay=t.dataset.day;renderGrid(S.rentals.filter(r=>carOf(r.carId)))}else openRental(null,t.dataset.day);return}
  if(t=g('[data-newday]')){openRental(null,t.dataset.newday);return}
  if(t=g('[data-mode]')){mode=t.dataset.mode;try{localStorage.setItem('cr-mode',mode)}catch(e){}render();return}
  if(t=g('[data-close]'))t.closest('dialog').close();
});

/* two-step delete button */
function armDel(b,label){b.textContent=label;b.dataset.sure=''}
function sure(b){if(b.dataset.sure)return true;b.dataset.sure='1';b.textContent='Σίγουρα; Πάτα ξανά';return false}

/* ---------- files ---------- */
function filesUI(key,boxId){const st=FS[key],box=$(boxId);
  box.innerHTML=st.files.length?st.files.map((f,i)=>{const img=/^image\//.test(f.type||'');
    return `<div class="f">${img?`<img src="${esc(furl(f))}" alt="">`:'<span class="pdf">PDF</span>'}<span><a href="${esc(furl(f))}" target="_blank" rel="noopener">${esc(f.name||'Αρχείο')}</a><small${f.exp&&f.exp<=soon?' class="warn"':''}>${esc(f.kind||'')}${f.exp?esc(expTxt(f)):(f.date?', '+fdy(f.date):'')}</small></span><button type="button" class="x" data-fx="${i}" aria-label="Αφαίρεση αρχείου">×</button></div>`}).join(''):'<p class="none">Δεν υπάρχουν αρχεία.</p>';
  box.querySelectorAll('[data-fx]').forEach(b=>b.onclick=()=>{const f=st.files.splice(+b.dataset.fx,1)[0];
    if(f){if(st.added.includes(f.id)){st.added=st.added.filter(x=>x!==f.id);if(A)A.delete(f.id).catch(()=>{})}else st.removed.push(f.id)}filesUI(key,boxId)})}
[['k','kKind','kFiles','kUpMsg'],['l','lKind','lFiles','lUpMsg'],['c','cKind','cFiles','cUpMsg'],['x','xKind','xFiles','xUpMsg'],['h','hKind','hFiles','hUpMsg']].forEach(([k,kind,box,msg])=>{
  const up=$(box).parentElement.querySelector('.upbtn');if(!up)return;const l=document.createElement('label');l.className='upbtn cam';l.textContent='Κάμερα';
  const i=document.createElement('input');i.type='file';i.accept='image/*';i.setAttribute('capture','environment');i.addEventListener('change',e=>doUpload(k,e.target,kind,box,msg));l.appendChild(i);up.before(l)});
async function doUpload(key,input,kindSel,boxId,msgId){const st=FS[key],msg=$(msgId);
  if(!A){msg.textContent='Το ανέβασμα αρχείων δεν είναι διαθέσιμο εδώ.';input.value='';return}
  for(const file of [...input.files]){
    if(file.size>20*1024*1024){msg.textContent='Το '+file.name+' είναι πάνω από 20 MB.';continue}
    msg.style.color='var(--mut)';msg.textContent='Ανεβαίνει το '+file.name+'…';
    try{const r=await A.upload(file);st.files.push({id:r.id,url:r.url,name:file.name,type:r.contentType||file.type,kind:$(kindSel).value,date:today,exp:kindSel==='cKind'?$('cExp').value:''});st.added.push(r.id);msg.textContent='';filesUI(key,boxId)}
    catch(e){msg.style.color='';msg.textContent='Δεν ανέβηκε το '+file.name+'. Δοκίμασε ξανά.'}}
  msg.style.color='';input.value=''}
function startFiles(key,list,boxId){FS[key]={files:list.map(f=>Object.assign({},f)),added:[],removed:[],saved:false};filesUI(key,boxId)}
function commitFiles(key){const st=FS[key];st.saved=true;if(A)st.removed.forEach(id=>A.delete(id).catch(()=>{}));return st.files}
function dropFiles(key){const st=FS[key];if(!st.saved&&A)st.added.forEach(id=>A.delete(id).catch(()=>{}));st.added=[]}
$('kUp').addEventListener('change',e=>doUpload('k',e.target,'kKind','kFiles','kUpMsg'));
$('lUp').addEventListener('change',e=>doUpload('l',e.target,'lKind','lFiles','lUpMsg'));
$('cUp').addEventListener('change',e=>doUpload('c',e.target,'cKind','cFiles','cUpMsg'));
$('dC').addEventListener('close',()=>dropFiles('c'));
$('dK').addEventListener('close',()=>dropFiles('k'));$('dL').addEventListener('close',()=>dropFiles('l'));

/* ---------- rental ---------- */
function payRow(p={}){const d=document.createElement('div');d.className='prow';
  d.innerHTML=`<input type="date" aria-label="Ημερομηνία πληρωμής"><input type="number" step="0.01" min="0" inputmode="decimal" placeholder="Ποσό €" aria-label="Ποσό"><label class="chk"><input type="checkbox"> Πληρώθηκα</label><button type="button" class="x" aria-label="Αφαίρεση">×</button>`;
  d.querySelector('input[type=date]').value=p.date||'';d.querySelector('input[type=number]').value=p.amount??'';d.querySelector('input[type=checkbox]').checked=!!p.paid;
  d.querySelector('.x').onclick=()=>d.remove();$('rPays').appendChild(d)}
function readPays(){return [...$('rPays').children].map(d=>{const a=d.querySelector('input[type=number]').value;return {date:d.querySelector('input[type=date]').value,amount:a===''?0:+a,paid:d.querySelector('input[type=checkbox]').checked}}).filter(p=>p.amount>0)}
function custOptions(sel,val){sel.innerHTML='<option value="">Διάλεξε πελάτη</option>'+[...S.customers].sort((a,b)=>String(a.name).localeCompare(String(b.name),'el')).map(c=>`<option value="${esc(c.id)}">${esc(c.name||'Χωρίς όνομα')}${c.phone?' ('+esc(c.phone)+')':''}</option>`).join('');sel.value=val||''}
function openRental(r,day){
  if(!S.cars.length){openCar(null);$('cMsg').textContent='Πρόσθεσε πρώτα ένα αυτοκίνητο.';return}
  ED.r=r||null;$('rMsg').textContent='';delete $('fR').dataset.ok;
  $('dRt').textContent=r?'Επεξεργασία ενοικίασης':'Νέα ενοικίαση';
  $('rCar').innerHTML=sortedCars().map(c=>`<option value="${esc(c.id)}">${esc(c.plate+(c.model?', '+c.model:''))}</option>`).join('');
  const {ms}=bounds(),st=day||(today.slice(0,7)===ms.slice(0,7)?today:ms);
  const free=sortedCars().find(c=>!S.rentals.some(x=>x.carId===c.id&&x.start<=st&&x.end>=st));
  $('rCar').value=r?r.carId:(view==='autokinita'&&selCar)||(free||sortedCars()[0]).id;custOptions($('rCust'),r&&r.customerId);
  $('rRate').value=r?r.rate||'':'';
  $('rS').value=r?r.start:st;$('rE').value=r?r.end:st;$('rNote').value=r?r.note||'':'';$('rKmOut').value=r?r.kmOut||'':'';$('rFuelOut').value=r?r.fuelOut||'':'';
  $('rReturn').hidden=!r||!!r.returned;$('rHandBtn').hidden=!r||!!r.handover||!!r.returned;$('rDoc').hidden=!r;fillD2(r);$('rHand').innerHTML=r&&r.handover?handSummary(r,!r.returned):'';$('rRet').innerHTML=r&&r.returned?retSummary(r):'';
  $('rPays').innerHTML='';(r&&pays(r).length?pays(r):[{date:r?r.end:st}]).forEach(payRow);rateHint();
  const b=$('rDel');b.hidden=!r;armDel(b,'Διαγραφή');$('dR').showModal()}
$('rE').addEventListener('change',()=>{const f=$('rPays').firstElementChild;if(!ED.r&&$('rPays').children.length===1&&f)f.querySelector('input[type=date]').value=$('rE').value});
function rateHint(){const s=$('rS').value,e=$('rE').value,rt=+$('rRate').value||0;
  if(!s||!e||e<s){$('rHint').textContent='';return}const d=chargeDays(s,e);
  $('rHint').textContent=d+(d===1?' ημέρα':' ημέρες')+(rt?', σύνολο '+money(d*rt):'')}
function applyRate(){rateHint();const s=$('rS').value,e=$('rE').value,rt=+$('rRate').value||0;
  if(!rt||!s||!e||e<s||$('rPays').children.length!==1)return;$('rPays').querySelector('input[type=number]').value=Math.round(chargeDays(s,e)*rt*100)/100}
['rS','rE','rRate'].forEach(id=>$(id).addEventListener('input',applyRate));
$('addPay').onclick=()=>payRow({date:$('rE').value});
$('monthly').onclick=()=>{const s=$('rS').value,e=$('rE').value;if(!s||!e||e<s){$('rMsg').textContent='Βάλε πρώτα σωστές ημερομηνίες.';return}
  const first=$('rPays').querySelector('input[type=number]'),amt=first&&first.value!==''?+first.value:'',sd=pd(s),out=[];
  for(let k=0;k<60;k++){const d=new Date(sd.getFullYear(),sd.getMonth()+k,1),last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(sd.getDate(),last));const v=iso(d);if(v>e)break;out.push({date:v,amount:amt})}
  $('rPays').innerHTML='';out.forEach(payRow);$('rMsg').textContent=''};
$('rNewCust').onclick=()=>{onCustSaved=id=>{custOptions($('rCust'),id)};openCust(null)};
const photoStrip=fl=>fl.length?`<div class="strip">${fl.map(f=>`<a href="${esc(furl(f))}" target="_blank" rel="noopener" title="${esc(f.name||'')}">${/^image\//.test(f.type||'')?`<img src="${esc(furl(f))}" alt="">`:'<span class="pdf">PDF</span>'}</a>`).join('')}</div>`:'';
function handSummary(r,edit){const h=r.handover;
  return `<fieldset><legend>Παράδοση ✓</legend><p class="sub" style="color:var(--ink)">Παραδόθηκε ${fdy(h.date)}${h.time?' στις '+esc(h.time):''}${h.km?', '+(+h.km).toLocaleString('el-GR')+' χλμ':''}${h.fuel?', καύσιμο '+esc(h.fuel):''}.</p><p class="sub">${h.damage?'Υπάρχουσες φθορές: '+esc(h.damage):'Χωρίς σημειωμένες φθορές'}. ${files(h).length} φωτογραφίες.</p>${photoStrip(files(h))}${edit?'<div class="row"><button type="button" class="ghost sm" id="rHandEdit">Αλλαγή παράδοσης</button></div>':''}</fieldset>`}
let HR=null;
function openHand(r){HR=r;const h=r.handover||{},c=carOf(r.carId),now=new Date();$('hMsg').textContent=$('hUpMsg').textContent='';
  $('hInfo').textContent=(c?c.plate+', ':'')+cname(r)+', ενοικίαση '+fdy(r.start)+' έως '+fdy(r.end);
  $('hDate').value=h.date||(r.start>today?r.start:today);$('hTime').value=h.time||String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  const lastKm=Math.max(0,...S.logs.filter(l=>l.carId===r.carId).map(l=>+l.km||0),...S.rentals.filter(x=>x.carId===r.carId&&x.returned).map(x=>+x.returned.km||0));
  $('hKm').value=h.km||r.kmOut||'';$('hKm').placeholder=lastKm?'τελευταία '+lastKm.toLocaleString('el-GR'):'';
  $('hFuel').value=h.fuel||r.fuelOut||'';
  const prev=S.rentals.filter(x=>x.carId===r.carId&&x.returned&&!x.returned.ok&&x.id!==r.id).sort((a,b)=>b.returned.date.localeCompare(a.returned.date))[0];
  $('hDmg').value=h.damage||'';$('hDmg').placeholder=prev?'Τελευταία ζημιά: '+prev.returned.damage:'π.χ. μικρή γρατζουνιά μπροστά δεξιά, βαθούλωμα πίσω πόρτα';
  startFiles('h',files(h),'hFiles');document.querySelectorAll('[data-up]').forEach(x=>x.hidden=!A);$('dH').showModal()}
$('hUp').addEventListener('change',e=>doUpload('h',e.target,'hKind','hFiles','hUpMsg'));
$('dH').addEventListener('close',()=>dropFiles('h'));
$('fH').addEventListener('submit',e=>{e.preventDefault();const r=HR;if(!r)return;
  if(!$('hDate').value){$('hMsg').textContent='Βάλε ημερομηνία παράδοσης.';return}
  if(A&&!FS.h.files.length&&!$('fH').dataset.ok){$('fH').dataset.ok='1';$('hMsg').textContent='Δεν ανέβασες φωτογραφίες. Χωρίς αυτές δεν αποδεικνύεις σε τι κατάσταση το παρέδωσες. Πάτα ξανά για να συνεχίσεις χωρίς.';return}
  delete $('fH').dataset.ok;
  const km=$('hKm').value===''?'':+$('hKm').value,h={date:$('hDate').value,time:$('hTime').value,km,fuel:$('hFuel').value,damage:$('hDmg').value.trim(),files:commitFiles('h')};
  put('rentals',Object.assign({},r,{handover:h,kmOut:km,fuelOut:h.fuel}));$('dH').close();HR=null});
$('dH').addEventListener('close',()=>{delete $('fH').dataset.ok});
$('rHandBtn').onclick=()=>{const r=ED.r;$('dR').close();if(r)openHand(r)};
$('rHand').addEventListener('click',e=>{if(e.target.id==='rHandEdit'){const r=ED.r;$('dR').close();if(r)openHand(r)}});
function retSummary(r){const x=r.returned,km=x.km&&r.kmOut?x.km-r.kmOut:0;
  return `<fieldset><legend>Αποχρέωση ✓</legend><p class="sub" style="color:var(--ink)">Επιστράφηκε ${fdy(x.date)}${x.time?' στις '+esc(x.time):''}${x.km?', '+(+x.km).toLocaleString('el-GR')+' χλμ':''}${km>0?' (έγραψε '+km.toLocaleString('el-GR')+' χλμ)':''}${x.fuel?', καύσιμο '+esc(x.fuel):''}.</p><p class="sub" style="color:${x.ok?'var(--mut)':'var(--red)'}">${x.ok?'Χωρίς ζημιές':'Ζημιά: '+esc(x.damage||'')}${x.note?'. '+esc(x.note):''}</p>${photoStrip(files(x).length?files(x):(S.logs.find(l=>l.rentalId===r.id&&l.type==='damage'&&l.date===x.date)||{files:[]}).files)}<div class="row"><button type="button" class="ghost sm" id="rUnret">Ακύρωση αποχρέωσης</button></div></fieldset>`}
let XR=null;
function openReturn(r){XR=r;$('xMsg').textContent=$('xUpMsg').textContent='';
  const c=carOf(r.carId),now=new Date();
  $('xInfo').textContent=(c?c.plate+', ':'')+cname(r)+', ενοικίαση '+fdy(r.start)+' έως '+fdy(r.end);
  $('xHand').innerHTML=r.handover?handSummary(r,false).replace('<legend>Παράδοση ✓</legend>','<legend>Έτσι το παρέδωσες, σύγκρινε</legend>'):'<p class="sub red">Δεν έχει καταγραφεί παράδοση με φωτογραφίες για αυτή την ενοικίαση.</p>';
  $('xDate').value=today;$('xTime').value=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  $('xKm').value='';$('xFuel').value='';$('xDmg').value='';$('xExtra').value='';$('xNote').value='';
  document.querySelector('[name=xOk][value=ok]').checked=true;$('xDmgBox').hidden=true;kmInfo();
  startFiles('x',[],'xFiles');document.querySelectorAll('[data-up]').forEach(x=>x.hidden=!A);
  const un=pays(r).filter(p=>!p.paid);
  const plus7=v=>{const d=pd(v);d.setDate(d.getDate()+7);return iso(d)};
  const fut=un.filter(p=>p.date>plus7(today));
  $('xPay').innerHTML=(fut.length?`<label class="chk" style="margin-bottom:8px"><input type="checkbox" id="xCancel" checked> Ακύρωση των ${fut.length} ${fut.length===1?'πληρωμής':'πληρωμών'} μετά την επιστροφή (${money(fut.reduce((s,p)=>s+(+p.amount||0),0))})</label>`:'')+(un.filter(p=>p.date<=plus7(today)).length?`<fieldset><legend>Πληρωμές που εκκρεμούν</legend>${un.filter(p=>p.date<=plus7(today)).map(p=>`<label class="chk"><input type="checkbox" data-xp="${pays(r).indexOf(p)}"> Πληρώθηκα ${money(p.amount)} (${fd(p.date)})</label>`).join('')}</fieldset>`:'<p class="sub">'+(fut.length?'Δεν εκκρεμεί άλλη πληρωμή μέχρι σήμερα.':'Η ενοικίαση είναι εξοφλημένη.')+'</p>');
  $('dX').showModal()}
function kmInfo(){const k=+$('xKm').value,o=+(XR&&XR.kmOut)||0;$('xKmInfo').textContent=k&&o?(k>=o?'Έγραψε '+(k-o).toLocaleString('el-GR')+' χλμ':'Τα χιλιόμετρα είναι λιγότερα από την παράδοση ('+o.toLocaleString('el-GR')+')'):(o?'Χιλιόμετρα παράδοσης: '+o.toLocaleString('el-GR'):'')}
$('xKm').addEventListener('input',kmInfo);
document.querySelectorAll('[name=xOk]').forEach(x=>x.addEventListener('change',()=>{$('xDmgBox').hidden=document.querySelector('[name=xOk]:checked').value==='ok'}));
$('xUp').addEventListener('change',e=>doUpload('x',e.target,'xKind','xFiles','xUpMsg'));
$('dX').addEventListener('close',()=>dropFiles('x'));
$('rReturn').onclick=()=>{const r=ED.r;$('dR').close();if(r)openReturn(r)};
$('rRet').addEventListener('click',e=>{if(e.target.id!=='rUnret')return;const r=ED.r;if(!r)return;const o=Object.assign({},r);delete o.returned;put('rentals',o);ED.r=o;$('rRet').innerHTML='';$('rReturn').hidden=false});
$('fX').addEventListener('submit',e=>{e.preventDefault();const r=XR;if(!r)return;
  const d=$('xDate').value;if(!d){$('xMsg').textContent='Βάλε ημερομηνία επιστροφής.';return}
  if(d<r.start){$('xMsg').textContent='Η επιστροφή είναι πριν την παραλαβή.';return}
  const ok=document.querySelector('[name=xOk]:checked').value==='ok',dmg=$('xDmg').value.trim(),extra=$('xExtra').value===''?0:+$('xExtra').value;
  if(!ok&&!dmg){$('xMsg').textContent='Γράψε τι ζημιά υπάρχει.';return}
  const fl=commitFiles('x'),ps=pays(r).map(p=>Object.assign({},p));
  document.querySelectorAll('[data-xp]').forEach(c=>{if(c.checked&&ps[+c.dataset.xp])ps[+c.dataset.xp].paid=true});
  let keep=ps;if($('xCancel')&&$('xCancel').checked){const c7=pd(d);c7.setDate(c7.getDate()+7);const cut=iso(c7);keep=ps.filter(p=>p.paid||!(p.date>cut))}
  if(extra)keep.push({date:d,amount:extra,paid:false});
  const km=$('xKm').value===''?'':+$('xKm').value;
  const ret={date:d,time:$('xTime').value,km,fuel:$('xFuel').value,ok,damage:ok?'':dmg,extra,note:$('xNote').value.trim(),files:ok?fl:[]};
  put('rentals',Object.assign({},r,{end:d,payments:keep,returned:ret}));
  if(!ok)put('logs',{id:uid(),carId:r.carId,type:'damage',date:d,km,cost:'',rentalId:r.id,note:dmg+(extra?'. Χρεώθηκε στον πελάτη '+money(extra):''),files:fl});
  $('dX').close();XR=null});
$('rDel').onclick=()=>{if(!sure($('rDel')))return;del('rentals',ED.r.id);$('dR').close()};
$('fR').addEventListener('submit',e=>{e.preventDefault();
  const s=$('rS').value,en=$('rE').value,carId=$('rCar').value;
  if(!s||!en){$('rMsg').textContent='Συμπλήρωσε από πότε έως πότε.';return}
  if(en<s){$('rMsg').textContent='Η ημερομηνία λήξης είναι πριν την έναρξη.';return}
  const clash=S.rentals.find(x=>x.carId===carId&&(!ED.r||x.id!==ED.r.id)&&x.start<=en&&x.end>=s);
  if(clash&&!$('fR').dataset.ok){$('fR').dataset.ok='1';$('rMsg').textContent='Το αυτοκίνητο είναι ήδη νοικιασμένο σε '+cname(clash)+' ('+fd(clash.start)+' έως '+fd(clash.end)+'). Πάτα ξανά Αποθήκευση για να το κρατήσεις.';return}
  const old=ED.r||{};
  put('rentals',Object.assign({},old,{id:old.id||uid(),carId,customerId:$('rCust').value,start:s,end:en,payments:readPays(),kmOut:$('rKmOut').value===''?'':+$('rKmOut').value,fuelOut:$('rFuelOut').value,rate:$('rRate').value===''?'':+$('rRate').value,note:$('rNote').value.trim(),driver2:readD2()}));
  if(view==='imerologio'){const d=pd(s);if(d.getFullYear()!==Y||d.getMonth()!==M){Y=d.getFullYear();M=d.getMonth();render()}}
  $('dR').close()});

/* ---------- customer ---------- */
const KF={kName:'name',kPhone:'phone',kEmail:'email',kId:'idNo',kAfm:'afm',kLic:'license',kLicExp:'licExp',kAddr:'address',kNote:'note'};
function openCust(k){ED.k=k||null;$('kMsg').textContent=$('kUpMsg').textContent='';
  $('dKt').textContent=k?'Καρτέλα πελάτη':'Νέος πελάτης';
  Object.entries(KF).forEach(([id,f])=>$(id).value=k?k[f]||'':'');
  startFiles('k',k?files(k):[],'kFiles');
  const rs=k?S.rentals.filter(r=>r.customerId===k.id).sort((a,b)=>b.start.localeCompare(a.start)):[];
  $('kRents').innerHTML=rs.length?`<h3 style="margin-bottom:4px">Ενοικιάσεις</h3>${rs.map(rentItem).join('')}`:'';
  const b=$('kDel');b.hidden=!k;armDel(b,'Διαγραφή');
  document.querySelectorAll('[data-up]').forEach(x=>x.hidden=!A);
  $('dK').showModal();if(!k)$('kName').focus()}
$('kDel').onclick=()=>{if(S.rentals.some(r=>r.customerId===ED.k.id)){$('kMsg').textContent='Ο πελάτης έχει ενοικιάσεις. Διάγραψε πρώτα αυτές.';return}
  if(!sure($('kDel')))return;const fl=files(ED.k);FS.k.saved=true;if(A)fl.forEach(f=>A.delete(f.id).catch(()=>{}));del('customers',ED.k.id);$('dK').close()};
$('fK').addEventListener('submit',e=>{e.preventDefault();
  if(!$('kName').value.trim()){$('kMsg').textContent='Γράψε το ονοματεπώνυμο.';return}
  const o=Object.assign({},ED.k||{},{id:(ED.k&&ED.k.id)||uid()});Object.entries(KF).forEach(([id,f])=>o[f]=$(id).value.trim());
  o.files=commitFiles('k');put('customers',o);$('dK').close();
  if(onCustSaved){onCustSaved(o.id);onCustSaved=null}});
$('dK').addEventListener('close',()=>{setTimeout(()=>{onCustSaved=null},0)});
$('addCust').onclick=()=>openCust(null);
$('q').addEventListener('input',renderCust);

/* ---------- car log ---------- */
$('lType').innerHTML=Object.entries(LT).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
function rentOptions(carId,val){const rs=S.rentals.filter(r=>r.carId===carId).sort((a,b)=>b.start.localeCompare(a.start));
  $('lRent').innerHTML='<option value="">Καμία</option>'+rs.map(r=>`<option value="${esc(r.id)}">${esc(cname(r))}, ${fd(r.start)} έως ${fd(r.end)}</option>`).join('');$('lRent').value=val||''}
function openLog(l,carId){if(!S.cars.length){openCar(null);return}
  ED.l=l||null;$('lMsg').textContent=$('lUpMsg').textContent='';
  $('dLt').textContent=l?'Επεξεργασία καταχώρισης':'Νέα καταχώριση';
  $('lCar').innerHTML=sortedCars().map(c=>`<option value="${esc(c.id)}">${esc(c.plate)}</option>`).join('');
  $('lCar').value=l?l.carId:carId||selCar||sortedCars()[0].id;
  $('lType').value=l?l.type:'service';$('lDate').value=l?l.date:today;$('lKm').value=l?l.km||'':'';$('lCost').value=l?l.cost||'':'';$('lNote').value=l?l.note||'':'';
  rentOptions($('lCar').value,l&&l.rentalId);
  if(!l){const r=S.rentals.find(x=>x.carId===$('lCar').value&&x.start<=today&&x.end>=today);if(r)$('lRent').value=r.id}
  startFiles('l',l?files(l):[],'lFiles');
  const b=$('lDel');b.hidden=!l;armDel(b,'Διαγραφή');
  document.querySelectorAll('[data-up]').forEach(x=>x.hidden=!A);
  $('dL').showModal()}
$('lCar').addEventListener('change',()=>rentOptions($('lCar').value,''));
$('lDate').addEventListener('change',()=>{const r=S.rentals.find(x=>x.carId===$('lCar').value&&x.start<=$('lDate').value&&x.end>=$('lDate').value);$('lRent').value=r?r.id:''});
$('lDel').onclick=()=>{if(!sure($('lDel')))return;FS.l.saved=true;if(A)files(ED.l).forEach(f=>A.delete(f.id).catch(()=>{}));del('logs',ED.l.id);$('dL').close()};
$('fL').addEventListener('submit',e=>{e.preventDefault();
  if(!$('lDate').value){$('lMsg').textContent='Βάλε ημερομηνία.';return}
  const o=Object.assign({},ED.l||{},{id:(ED.l&&ED.l.id)||uid(),carId:$('lCar').value,type:$('lType').value,date:$('lDate').value,km:$('lKm').value===''?'':+$('lKm').value,cost:$('lCost').value===''?'':+$('lCost').value,rentalId:$('lRent').value,note:$('lNote').value.trim()});
  o.files=commitFiles('l');put('logs',o);$('dL').close()});

/* ---------- car ---------- */
function openCar(c){ED.c=c||null;$('cMsg').textContent='';$('dCt').textContent=c?'Στοιχεία αυτοκινήτου':'Νέο αυτοκίνητο';
  $('cPlate').value=c?c.plate:'';$('cModel').value=c?c.model||'':'';$('cYear').value=c?c.year||'':'';$('cVin').value=c?c.vin||'':'';$('cNote').value=c?c.note||'':'';$('cKteo').value=c?c.kteoNext||'':'';$('cIns').value=c?c.insExp||'':'';fillFixed(c);
  $('cUpMsg').textContent='';$('cExp').value='';startFiles('c',c?files(c):[],'cFiles');document.querySelectorAll('[data-up]').forEach(x=>x.hidden=!A);
  const b=$('cDel');b.hidden=!c;armDel(b,'Αφαίρεση');$('dC').showModal();if(!c)$('cPlate').focus()}
$('cDel').onclick=()=>{const id=ED.c.id;if(S.rentals.some(r=>r.carId===id)||S.logs.some(l=>l.carId===id)){$('cMsg').textContent='Το αυτοκίνητο έχει ενοικιάσεις ή ιστορικό και δεν αφαιρείται.';return}
  if(!sure($('cDel')))return;FS.c.saved=true;if(A)files(ED.c).forEach(f=>A.delete(f.id).catch(()=>{}));del('cars',id);$('dC').close()};
$('fC').addEventListener('submit',e=>{e.preventDefault();const p=$('cPlate').value.trim().toUpperCase();
  if(!p){$('cMsg').textContent='Γράψε την πινακίδα.';return}
  if(S.cars.some(c=>c.plate===p&&(!ED.c||c.id!==ED.c.id))){$('cMsg').textContent='Αυτή η πινακίδα υπάρχει ήδη.';return}
  const o=Object.assign({},ED.c||{},{id:(ED.c&&ED.c.id)||uid(),plate:p,model:$('cModel').value.trim(),year:$('cYear').value.trim(),vin:$('cVin').value.trim(),note:$('cNote').value.trim()});
  o.kteoNext=$('cKteo').value;o.insExp=$('cIns').value;readFixed(o);o.files=commitFiles('c');
  const lastExp=k=>o.files.filter(f=>f.kind===k&&f.exp).map(f=>f.exp).sort().pop()||'';
  if(!o.kteoNext)o.kteoNext=lastExp('ΚΤΕΟ');if(!o.insExp)o.insExp=lastExp('Ασφάλεια');
  if(!ED.c)selCar=o.id;put('cars',o);$('dC').close()});
$('addCar').onclick=()=>openCar(null);

/* ---------- ενοικιαστήριο, αντίγραφο Excel, σταθερά έξοδα ---------- */
async function saveFile(name,data,mime){
  if(window.claude&&window.claude.use){const dl=await window.claude.use('downloads');if(!dl)throw {code:'unavailable'};await dl.save({filename:name,data});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:mime}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const fname=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\wͰ-Ͽ]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40);

/* σταθερά έξοδα αυτοκινήτου */
const FX=[['insCost','cInsCost'],['taxCost','cTaxCost'],['instCost','cInstCost'],['since','cSince']];
$('cIns').closest('.two').insertAdjacentHTML('afterend',`<fieldset><legend>Σταθερά έξοδα</legend><div class="two"><label>Ασφάλιστρο τον χρόνο (€)<input type="number" min="0" step="0.01" inputmode="decimal" id="cInsCost"></label><label>Τέλη κυκλοφορίας τον χρόνο (€)<input type="number" min="0" step="0.01" inputmode="decimal" id="cTaxCost"></label></div><div class="two"><label>Δόση αγοράς τον μήνα (€)<input type="number" min="0" step="0.01" inputmode="decimal" id="cInstCost"></label><label>Το έχω από<input type="date" id="cSince"></label></div><p class="sub">Μοιράζονται ανά ημέρα στο κέρδος του αυτοκινήτου. Αν τα γράφεις εδώ, μην τα περνάς και στο ιστορικό, για να μη μετρηθούν δύο φορές.</p></fieldset>`);
function fillFixed(c){FX.forEach(([f,id])=>$(id).value=c&&c[f]!=null?c[f]:'')}
function readFixed(o){FX.forEach(([f,id])=>{const v=$(id).value;o[f]=f==='since'?v:(v===''?'':+v)})}
function fixedDaily(c){return ((+c.insCost||0)+(+c.taxCost||0)+(+c.instCost||0)*12)/365}
function fixedCost(c,a,b){const dd=fixedDaily(c);if(!dd)return 0;
  const first=c.since||[...S.rentals.filter(r=>r.carId===c.id).map(r=>r.start),...S.logs.filter(l=>l.carId===c.id).map(l=>l.date)].sort()[0]||today;
  const s=first>a?first:a,e=b<today?b:today;return s>e?0:Math.round(dd*span(s,e)*100)/100}

/* στοιχεία επιχείρησης */
const BIZ=()=>S.settings.find(x=>x.id==='biz')||{id:'biz'};
const DEF_TERMS=`1. Ο μισθωτής παραλαμβάνει το όχημα στην κατάσταση που περιγράφεται στο παρόν και το επιστρέφει στην ίδια κατάσταση, στον τόπο και την ημερομηνία που ορίζονται.
2. Το όχημα το οδηγεί μόνο ο μισθωτής ή οδηγός που δηλώνεται γραπτώς στον εκμισθωτή, με έγκυρο δίπλωμα οδήγησης.
3. Ο μισθωτής πληρώνει τα καύσιμα, τα διόδια, τις κλήσεις και τα πρόστιμα του διαστήματος της μίσθωσης.
4. Απαγορεύεται η υπεκμίσθωση, η μεταφορά επιβατών επί πληρωμή, η συμμετοχή σε αγώνες και η έξοδος από τη χώρα χωρίς γραπτή άδεια του εκμισθωτή.
5. Σε ατύχημα, κλοπή ή βλάβη ο μισθωτής ειδοποιεί αμέσως τον εκμισθωτή και, όπου χρειάζεται, τις αρχές.
6. Ζημιές που δεν καλύπτει η ασφάλιση και οφείλονται σε υπαιτιότητα του μισθωτή βαρύνουν τον μισθωτή.
7. Η καθυστέρηση επιστροφής χρεώνεται με το ημερήσιο μίσθωμα για κάθε ημέρα καθυστέρησης.
8. Για κάθε διαφορά αρμόδια είναι τα δικαστήρια της έδρας του εκμισθωτή.`;

const carSVG=()=>`<svg viewBox="0 0 320 170" xmlns="http://www.w3.org/2000/svg" font-family="Arial,sans-serif" font-size="9" fill="none" stroke="#222" stroke-width="1.5" stroke-linejoin="round">
<g fill="#fff"><rect x="62" y="22" width="40" height="13" rx="4"/><rect x="218" y="22" width="40" height="13" rx="4"/><rect x="62" y="135" width="40" height="13" rx="4"/><rect x="218" y="135" width="40" height="13" rx="4"/></g>
<path fill="#fff" d="M48 30C30 30 22 50 22 85C22 120 30 140 48 140L250 140C280 140 298 120 300 85C298 50 280 30 250 30Z"/>
<path d="M72 44L58 40Q50 85 58 130L72 126Q67 85 72 44Z"/><rect x="76" y="44" width="122" height="82" rx="10"/>
<path d="M202 42L228 37Q237 85 228 133L202 128Q209 85 202 42Z"/>
<path d="M232 36Q278 40 290 62M232 134Q278 130 290 108M234 50Q250 85 234 120" stroke-width="1"/>
<path d="M140 30V44M140 126V140M76 30V44M76 126V140M202 30V42M202 128V140" stroke-width="1"/>
<ellipse cx="206" cy="25" rx="8" ry="4" fill="#fff"/><ellipse cx="206" cy="145" rx="8" ry="4" fill="#fff"/>
<path d="M286 44L294 56M286 126L294 114M28 48L24 60M28 122L24 110" stroke-width="2.5"/>
<g fill="#555" stroke="none" text-anchor="middle"><text x="160" y="12">ΑΡΙΣΤΕΡΗ ΠΛΕΥΡΑ</text><text x="160" y="166">ΔΕΞΙΑ ΠΛΕΥΡΑ</text><text x="312" y="88" transform="rotate(90 312 85)">ΕΜΠΡΟΣ</text><text x="9" y="88" transform="rotate(-90 9 85)">ΠΙΣΩ</text></g>
</svg>`;
function contractHTML(r,b){const c=carOf(r.carId)||{},k=(r.customerId&&custOf(r.customerId))||{name:r.customer||''},h=r.handover||{},d2=r.driver2||{};
  const d=chargeDays(r.start,r.end),ps=pays(r),tot=ps.reduce((s,p)=>s+(+p.amount||0),0);
  const row=(l,v)=>`<tr><th>${esc(l)}</th><td>${v!==''&&v!=null?esc(v):'<span class="bl"></span>'}</td></tr>`;
  const no=String(r.id||'').slice(-6).toUpperCase();
  return `<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ενοικιαστήριο ${esc(c.plate||'')} ${esc(k.name||'')}</title><style>
@page{size:A4;margin:9mm 10mm}*{box-sizing:border-box}body{font:10.5pt/1.45 Arial,Helvetica,sans-serif;color:#111;margin:0;padding:14px;background:#fff}
h1{font-size:16pt;margin:0;text-align:center}p.s{text-align:center;margin:2px 0 12px;color:#444}
.g{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media (max-width:560px){.g{grid-template-columns:1fr}}
section{border:1px solid #999;border-radius:6px;padding:7px 10px;margin-bottom:10px;break-inside:avoid}h2{font-size:10pt;margin:0 0 5px;letter-spacing:.04em}
table{width:100%;border-collapse:collapse}th{text-align:left;font-weight:normal;color:#555;width:44%;padding:2px 6px 2px 0;vertical-align:top}td{padding:2px 0;font-weight:bold}
.bl{display:inline-block;width:100%;border-bottom:1px solid #aaa;height:1.1em}
table.p th,table.p td{border-bottom:1px solid #ddd;font-weight:normal;padding:3px 4px;width:auto;color:#111}table.p th{color:#555}
.terms{font-size:9pt;white-space:pre-wrap;margin:0}.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.g3 div{display:flex;gap:8px;align-items:baseline}.g3 .bl{flex:1;width:auto}.lb{color:#555}.pl{display:grid;grid-template-columns:repeat(3,1fr);gap:1px 14px;margin-top:6px;font-size:9pt}.pl .lb{grid-column:1/-1}@media (max-width:560px){.g3,.pl{grid-template-columns:1fr}}.sig.s3{grid-template-columns:1fr 1fr 1fr;gap:28px}.g2{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media (max-width:560px){.g2{grid-template-columns:1fr}}
.dmg{display:grid;grid-template-columns:1fr 1fr;gap:14px}.dmg figure{margin:0;text-align:center}.dmg svg{width:100%;height:auto;max-height:150px}.dmg figcaption{font-size:9pt;font-weight:bold;margin-top:2px}.dmg small{display:block;font-size:8.5pt;color:#444;margin-top:6px}.leg{font-size:8.5pt;color:#444;margin:6px 0 0}
.sig{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:34px;text-align:center}@media print{body{padding:0;font-size:9.5pt;line-height:1.3}h1{font-size:14pt}p.s{margin-bottom:8px}section{margin-bottom:6px;padding:5px 9px}th,td{padding:1px 0}.dmg svg{max-height:120px}.terms{font-size:8.5pt;columns:2;column-gap:18px}.leg{margin-top:3px}.sig{margin-top:16px}}.sig div{border-top:1px solid #111;padding-top:4px}
</style></head><body>
<h1>Συμφωνητικό μίσθωσης αυτοκινήτου</h1><p class="s">Αριθμός ${esc(no)}, ${esc(fdy(today))}</p>
<div class="g"><section><h2>ΕΚΜΙΣΘΩΤΗΣ</h2><table>${row('Επωνυμία',b.name)}${row('ΑΦΜ',b.afm)}${row('ΔΟΥ',b.doy)}${row('Διεύθυνση',b.addr)}${row('Τηλέφωνο',b.phone)}</table></section>
<section><h2>ΜΙΣΘΩΤΗΣ</h2><table>${row('Ονοματεπώνυμο',k.name)}${row('Αρ. ταυτότητας',k.idNo)}${row('Δίπλωμα οδήγησης',k.license)}${row('Λήξη διπλώματος',k.licExp?fdy(k.licExp):'')}${row('ΑΦΜ',k.afm)}${row('Διεύθυνση',k.address)}${row('Τηλέφωνο',k.phone)}</table></section></div>
<div class="g"><section><h2>ΟΧΗΜΑ</h2><table>${row('Πινακίδα',c.plate)}${row('Μάρκα και μοντέλο',c.model)}${row('Έτος',c.year)}${row('Αρ. πλαισίου',c.vin)}</table></section>
<section><h2>ΔΙΑΡΚΕΙΑ ΚΑΙ ΠΑΡΑΔΟΣΗ</h2><table>${row('Παραλαβή',fdy(r.start)+(h.time?' '+h.time:''))}${row('Επιστροφή',fdy(r.end))}${row('Ημέρες χρέωσης',String(d))}${row('Χιλιόμετρα παράδοσης',h.km||r.kmOut?(+(h.km||r.kmOut)).toLocaleString('el-GR'):'')}${row('Καύσιμο παράδοσης',h.fuel||r.fuelOut||'')}${row('Υπάρχουσες φθορές',h.damage||(r.handover?'Καμία':''))}</table></section></div>
<section><h2>ΠΡΟΣΘΕΤΟΣ ΟΔΗΓΟΣ</h2><div class="g2"><table>${row('Ονοματεπώνυμο',d2.name)}${row('Αρ. ταυτότητας',d2.idNo)}${row('Τηλέφωνο',d2.phone)}</table><table>${row('Δίπλωμα οδήγησης',d2.license)}${row('Λήξη διπλώματος',d2.licExp?fdy(d2.licExp):'')}</table></div></section>
<section><h2>ΜΙΣΘΩΜΑ</h2><div class="g3">${[['Τιμή ανά ημέρα',r.rate?money(r.rate):''],['Συνολικό μίσθωμα',tot?money(tot):''],['Εγγύηση','']].map(([l,v])=>`<div><span class="lb">${esc(l)}</span>${v?`<b>${esc(v)}</b>`:'<span class="bl"></span>'}</div>`).join('')}</div>
${ps.length>1?`<div class="pl"><span class="lb">Δόσεις</span>${ps.map((p,i)=>`<span>${i+1}. ${esc(p.date?fdy(p.date):'')}: <b>${esc(money(p.amount))}</b>${p.paid?' (εξοφλήθηκε)':''}</span>`).join('')}</div>`:''}</section>
<section><h2>ΣΗΜΕΙΩΣΗ ΖΗΜΙΩΝ</h2><div class="dmg"><figure>${carSVG()}<figcaption>Κατά την παράδοση</figcaption><small>Μονογραφές: εκμισθωτής ______ μισθωτής ______</small></figure><figure>${carSVG()}<figcaption>Κατά την επιστροφή</figcaption><small>Μονογραφές: εκμισθωτής ______ μισθωτής ______</small></figure></div><p class="leg">Σημείωσε πάνω στο σχέδιο το σημείο της ζημιάς: Χ για γρατζουνιά, Ο για βαθούλωμα, Σ για σπάσιμο ή ράγισμα.</p></section>
<section><h2>ΟΡΟΙ</h2><p class="terms">${esc(b.terms||DEF_TERMS)}</p></section>
<p>${d2.name?'Ο μισθωτής και ο πρόσθετος οδηγός δηλώνουν ότι το όχημα παραδόθηκε στην κατάσταση που περιγράφεται παραπάνω και αποδέχονται τους όρους.':'Ο μισθωτής δηλώνει ότι παρέλαβε το όχημα στην κατάσταση που περιγράφεται παραπάνω και αποδέχεται τους όρους.'}</p>
<div class="sig${d2.name?' s3':''}"><div>Ο εκμισθωτής</div><div>Ο μισθωτής</div>${d2.name?'<div>Ο πρόσθετος οδηγός</div>':''}</div>
</body></html>`}

document.body.insertAdjacentHTML('beforeend',`<dialog id="dT"><form id="fT" novalidate>
<h3>Ενοικιαστήριο</h3>
<details id="tBiz"><summary>Στοιχεία της επιχείρησής σου και όροι</summary>
<div class="two"><label>Επωνυμία<input id="tName" autocomplete="organization"></label><label>ΑΦΜ<input id="tAfm" inputmode="numeric"></label></div>
<div class="two"><label>ΔΟΥ<input id="tDoy"></label><label>Τηλέφωνο<input id="tPhone" inputmode="tel"></label></div>
<label>Διεύθυνση<input id="tAddr"></label>
<label>Όροι μίσθωσης<textarea id="tTerms" rows="9"></textarea></label>
<p class="sub">Οι όροι είναι γενικό πρότυπο. Καλό είναι να τους δει μία φορά ο δικηγόρος σου. Τα στοιχεία αποθηκεύονται και μπαίνουν σε κάθε ενοικιαστήριο.</p>
</details>
<iframe id="tPrev" title="Προεπισκόπηση ενοικιαστηρίου" style="width:100%;height:58vh;border:1px solid var(--line);border-radius:12px;background:#fff"></iframe>
<p class="sub" style="margin-top:6px">Για PDF: πάτα «Εκτύπωση ή PDF» και στον εκτυπωτή διάλεξε «Αποθήκευση ως PDF». Στο iPhone, στην οθόνη εκτύπωσης πάτα το κουμπί κοινοποίησης και μετά «Αποθήκευση στα Αρχεία».</p><p class="msg" id="tMsg"></p>
<div class="foot"><span></span><button type="button" class="ghost" data-close>Κλείσιμο</button><button type="button" class="ghost" id="tDl">Κατέβασμα</button><button type="button" class="pri" id="tPrint">Εκτύπωση ή PDF</button></div>
</form></dialog>`);
const TF={tName:'name',tAfm:'afm',tDoy:'doy',tPhone:'phone',tAddr:'addr',tTerms:'terms'};
let TR=null,tT=null;
const tBiz=()=>{const o=Object.assign({},BIZ());Object.entries(TF).forEach(([id,f])=>o[f]=$(id).value.trim());if(o.terms===DEF_TERMS.trim())o.terms='';return o};
const tDraw=()=>{if(TR)$('tPrev').srcdoc=contractHTML(TR,tBiz())};
function tKeep(){const n=tBiz(),o=BIZ();if(Object.keys(TF).some(id=>(n[TF[id]]||'')!==(o[TF[id]]||'')))put('settings',n)}
function openContract(r){TR=r;const b=BIZ();$('tMsg').textContent='';
  Object.entries(TF).forEach(([id,f])=>$(id).value=b[f]||'');if(!$('tTerms').value)$('tTerms').value=DEF_TERMS;
  $('tBiz').open=!b.name;tDraw();$('dT').showModal()}
Object.keys(TF).forEach(id=>$(id).addEventListener('input',()=>{clearTimeout(tT);tT=setTimeout(tDraw,300)}));
$('dT').addEventListener('close',()=>{if(TR)tKeep();TR=null});
const tFile=()=>{const c=carOf(TR.carId)||{};return 'Enoikiastirio_'+fname(c.plate)+'_'+TR.start+'.html'};
function printDoc(html){let pa=document.getElementById('printArea');
  if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa);pa.attachShadow({mode:'open'});
    const st=document.createElement('style');st.textContent='#printArea{display:none}@media print{body>*:not(#printArea){display:none!important}#printArea{display:block!important}@page{size:A4;margin:9mm 10mm}html,body{background:#fff!important;margin:0!important;padding:0!important}}';document.head.appendChild(st)}
  const css=html.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/@page\{[^}]*\}/,'').replace(/\bbody\{/g,':host{'),body=html.match(/<body>([\s\S]*)<\/body>/)[1];
  /* μέτρηση με τους κανόνες εκτύπωσης σε πλάτος Α4: αν δεν χωράει σε μία σελίδα, μικραίνει λίγο */
  const ms=document.createElement('div');ms.style.cssText='position:fixed;left:-10000px;top:0;width:190mm;visibility:hidden';document.body.appendChild(ms);
  ms.attachShadow({mode:'open'}).innerHTML='<style>'+css.replace(/@media \(max-width:560px\)\{(?:[^{}]*\{[^}]*\})*\}/g,'').replace(/@media print\{([\s\S]*?\})\}/,'$1')+'</style>'+body;
  const h=ms.getBoundingClientRect().height,avail=279*96/25.4-8;ms.remove();
  const z=h>avail?Math.floor(avail/h*100)/100:1;
  pa.shadowRoot.innerHTML='<style>'+css+(z<1?':host{zoom:'+z+'}':'')+'</style>'+body;
  window.print()}
$('tPrint').onclick=()=>{if(!TR)return;tKeep();const m=$('tMsg');m.style.color='';m.textContent='';
  try{printDoc(contractHTML(TR,tBiz()))}catch(e){m.textContent='Η εκτύπωση δεν άνοιξε εδώ. Πάτα «Κατέβασμα», άνοιξε το αρχείο και τύπωσέ το από εκεί.'}};
$('tDl').onclick=async()=>{if(!TR)return;tKeep();const m=$('tMsg');m.style.color='';
  try{await saveFile(tFile(),contractHTML(TR,tBiz()),'text/html;charset=utf-8');m.style.color='var(--blue)';m.textContent='Κατέβηκε. Άνοιξέ το και τύπωσέ το ή στείλ’ το ως PDF.'}
  catch(e){if(!e||e.code!=='declined')m.textContent='Δεν κατέβηκε το αρχείο. Δοκίμασε ξανά.'}};
{const b=document.createElement('button');b.type='button';b.id='rDoc';b.className='ghost';b.textContent='Ενοικιαστήριο';$('rHandBtn').before(b);
 b.onclick=()=>{const r=ED.r&&S.rentals.find(x=>x.id===ED.r.id);if(!r)return;$('dR').close();openContract(r)}}

/* αντίγραφο σε Excel */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zipBlob(files,type){const enc=new TextEncoder(),parts=[],cent=[];let off=0;
  files.forEach(([name,str])=>{const nb=enc.encode(name),db=enc.encode(str),crc=crc32(db);
    const l=new DataView(new ArrayBuffer(30));l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);l.setUint16(12,0x21,true);l.setUint32(14,crc,true);l.setUint32(18,db.length,true);l.setUint32(22,db.length,true);l.setUint16(26,nb.length,true);
    parts.push(new Uint8Array(l.buffer),nb,db);
    const h=new DataView(new ArrayBuffer(46));h.setUint32(0,0x02014b50,true);h.setUint16(4,20,true);h.setUint16(6,20,true);h.setUint16(8,0x0800,true);h.setUint16(14,0x21,true);h.setUint32(16,crc,true);h.setUint32(20,db.length,true);h.setUint32(24,db.length,true);h.setUint16(28,nb.length,true);h.setUint32(42,off,true);
    cent.push(new Uint8Array(h.buffer),nb);off+=30+nb.length+db.length});
  const cs=cent.reduce((s,u)=>s+u.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cent,new Uint8Array(e.buffer)],{type})}
const xe=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const colL=i=>{let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
function sheetXML(cols,rows){
  const cell=(v,t,ref)=>{if(v===''||v==null)return '';
    if(t==='d'&&/^\d{4}-\d{2}-\d{2}$/.test(v)){const [y,m,d]=v.split('-').map(Number);return `<c r="${ref}" s="1"><v>${(Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/864e5}</v></c>`}
    if((t==='m'||t==='n')&&isFinite(+v))return `<c r="${ref}"${t==='m'?' s="2"':''}><v>${+v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`};
  const head=`<row r="1">${cols.map((c,i)=>`<c r="${colL(i)}1" t="inlineStr" s="3"><is><t>${xe(c[0])}</t></is></c>`).join('')}</row>`;
  const body=rows.map((r,j)=>`<row r="${j+2}">${r.map((v,i)=>cell(v,cols[i][1],colL(i)+(j+2))).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${c[2]||14}" customWidth="1"/>`).join('')}</cols><sheetData>${head}${body}</sheetData></worksheet>`}
function workbook(sheets){const ns='http://schemas.openxmlformats.org/',n=sheets.length;
  const f=[['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${xe(s[0])}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${ns}package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${n+1}" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${ns}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]];
  sheets.forEach((s,i)=>f.push([`xl/worksheets/sheet${i+1}.xml`,sheetXML(s[1],s[2])]));
  return zipBlob(f,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
function backupBook(){const plate=id=>(carOf(id)||{}).plate||'',sum=(l,f)=>l.reduce((s,p)=>s+(f(p)?+p.amount||0:0),0);
  const byDate=(a,b,k)=>String(a[k]||'').localeCompare(String(b[k]||''));
  const rents=[...S.rentals].sort((a,b)=>byDate(a,b,'start')),pl=[];
  rents.forEach(r=>pays(r).forEach(p=>pl.push([p.date||'',plate(r.carId),cname(r),+p.amount||0,p.paid?'Πληρώθηκε':(p.date&&p.date<today?'Καθυστερεί':'Εκκρεμεί')])));
  pl.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  return workbook([
    ['Αυτοκίνητα',[['Πινακίδα','s',12],['Μοντέλο','s',20],['Έτος','s',7],['Αρ. πλαισίου','s',20],['Επόμενο ΚΤΕΟ','d',13],['Λήξη ασφάλειας','d',14],['Ασφάλιστρο τον χρόνο','m',14],['Τέλη τον χρόνο','m',12],['Δόση τον μήνα','m',12],['Το έχω από','d',12],['Σημειώσεις','s',30]],
      sortedCars().map(c=>[c.plate,c.model||'',c.year||'',c.vin||'',c.kteoNext||'',c.insExp||'',c.insCost,c.taxCost,c.instCost,c.since||'',c.note||''])],
    ['Ενοικιάσεις',[['Πινακίδα','s',12],['Πελάτης','s',22],['Πρόσθετος οδηγός','s',22],['Από','d',11],['Έως','d',11],['Ημέρες','n',8],['Τιμή ανά ημέρα','m',12],['Σύνολο','m',12],['Πληρώθηκε','m',12],['Εκκρεμεί','m',12],['Χλμ παράδοσης','n',12],['Χλμ επιστροφής','n',12],['Επιστράφηκε','d',12],['Ζημιά επιστροφής','s',26],['Σημειώσεις','s',30]],
      rents.map(r=>{const ps=pays(r),x=r.returned||{};return [plate(r.carId),cname(r),(r.driver2&&r.driver2.name)||'',r.start,r.end,chargeDays(r.start,r.end),r.rate,sum(ps,()=>1),sum(ps,p=>p.paid),sum(ps,p=>!p.paid),(r.handover&&r.handover.km)||r.kmOut,x.km,x.date||'',x.damage||'',r.note||'']})],
    ['Πληρωμές',[['Ημερομηνία','d',12],['Πινακίδα','s',12],['Πελάτης','s',22],['Ποσό','m',12],['Κατάσταση','s',13]],pl],
    ['Πελάτες',[['Ονοματεπώνυμο','s',24],['Τηλέφωνο','s',14],['Email','s',24],['Αρ. ταυτότητας','s',14],['ΑΦΜ','s',12],['Δίπλωμα','s',14],['Λήξη διπλώματος','d',14],['Διεύθυνση','s',30],['Σημειώσεις','s',30]],
      [...S.customers].sort((a,b)=>String(a.name).localeCompare(String(b.name),'el')).map(k=>[k.name||'',k.phone||'',k.email||'',k.idNo||'',k.afm||'',k.license||'',k.licExp||'',k.address||'',k.note||''])],
    ['Ιστορικό',[['Ημερομηνία','d',12],['Πινακίδα','s',12],['Είδος','s',12],['Χιλιόμετρα','n',12],['Κόστος','m',12],['Σημείωση','s',40]],
      [...S.logs].sort((a,b)=>byDate(a,b,'date')).map(l=>[l.date||'',plate(l.carId),LT[l.type]||'Άλλο',l.km,l.cost,l.note||''])]])}
{const b=document.createElement('button');b.type='button';b.id='bXls';b.className='ghost sm';b.textContent='Αντίγραφο σε Excel';b.title='Κατέβασε όλα τα στοιχεία σε αρχείο Excel';
 document.querySelector('header .acts').prepend(b);
 b.onclick=async()=>{const old=b.textContent;
   try{await saveFile('Enoikiaseis_'+today+'.xlsx',backupBook(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');b.textContent='Κατέβηκε ✓'}
   catch(e){b.textContent=e&&e.code==='declined'?old:'Δεν κατέβηκε'}
   setTimeout(()=>{b.textContent=old},2500)}}

/* πρόσθετος οδηγός */
$('rCust').closest('label').insertAdjacentHTML('afterend',`<details id="d2Box"><summary>Πρόσθετος οδηγός</summary><fieldset style="margin-top:8px"><label>Από τους πελάτες<select id="d2Pick"></select></label>
<div class="two"><label>Ονοματεπώνυμο<input id="d2Name" autocomplete="off"></label><label>Τηλέφωνο<input id="d2Phone" inputmode="tel" autocomplete="off"></label></div>
<div class="two"><label>Αρ. ταυτότητας<input id="d2Id" autocomplete="off"></label><label>Αρ. διπλώματος<input id="d2Lic" autocomplete="off"></label></div>
<div class="two"><label>Λήξη διπλώματος<input type="date" id="d2LicExp"></label><span></span></div><p class="msg" id="d2Msg"></p></fieldset></details>`);
const D2={d2Name:'name',d2Phone:'phone',d2Id:'idNo',d2Lic:'license',d2LicExp:'licExp'};
function d2Warn(){const e=$('d2LicExp').value,end=$('rE').value;$('d2Msg').textContent=e&&e<(end||today)?'Το δίπλωμα του πρόσθετου οδηγού λήγει πριν τελειώσει η ενοικίαση.':''}
function fillD2(r){const d=(r&&r.driver2)||{};Object.entries(D2).forEach(([id,f])=>$(id).value=d[f]||'');
  custOptions($('d2Pick'),'');$('d2Pick').options[0].textContent='Διάλεξε για να συμπληρωθεί μόνο του';$('d2Box').open=!!d.name;d2Warn()}
function readD2(){const o={};Object.entries(D2).forEach(([id,f])=>{const v=$(id).value.trim();if(v)o[f]=v});return o.name?o:null}
$('d2Pick').addEventListener('change',()=>{const k=custOf($('d2Pick').value);if(!k)return;Object.entries(D2).forEach(([id,f])=>$(id).value=k[f]||'');d2Warn()});
['d2LicExp','rE'].forEach(id=>$(id).addEventListener('input',d2Warn));
$('fR').addEventListener('submit',()=>{if($('d2Name').value.trim()===''&&Object.keys(D2).some(id=>$(id).value.trim())){$('d2Box').open=true}},true);

/* ---------- navigation ---------- */
$('bNew').onclick=()=>openRental(null);$('bNew2').onclick=()=>openRental(null);
$('prev').onclick=()=>{if(mode==='year'){Y--;render();return}M--;if(M<0){M=11;Y--}render()};
$('next').onclick=()=>{if(mode==='year'){Y++;render();return}M++;if(M>11){M=0;Y++}render()};
$('today').onclick=()=>{Y=new Date().getFullYear();M=new Date().getMonth();render()};
document.addEventListener('keydown',e=>{if(view!=='imerologio'||document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click()});
function route(){const h=location.hash.slice(1);view=['imerologio','autokinita','pelates','kerdi'].includes(h)?h:'imerologio';render()}
window.addEventListener('hashchange',route);

/* ---------- start ---------- */
const OKMSG='Αποθηκεύεται αυτόματα και φαίνεται σε όλες τις συσκευές σου.';
const SB=window.supabase.createClient(CONFIG.url,CONFIG.key,{auth:{persistSession:true,autoRefreshToken:true}});
let USER=null,signup=false,recovering=false;
A={
  async upload(file){const safe=file.name.replace(/[^\w.\-]+/g,'_').slice(-60);const path=USER.id+'/'+uid()+'_'+safe;
    const {error}=await SB.storage.from('files').upload(path,file,{contentType:file.type||undefined,upsert:false});if(error)throw error;
    const {data}=await SB.storage.from('files').createSignedUrl(path,60*60*24*7);URLS[path]=data&&data.signedUrl||'#';
    return {id:path,url:'',contentType:file.type}},
  async delete(id){await SB.storage.from('files').remove([id])}
};
function allFiles(){const out=[];const add=f=>{if(f&&f.id&&!URLS[f.id])out.push(f.id)};
  S.cars.forEach(c=>files(c).forEach(add));S.customers.forEach(c=>files(c).forEach(add));S.logs.forEach(l=>files(l).forEach(add));
  S.rentals.forEach(r=>{if(r.handover)files(r.handover).forEach(add);if(r.returned)files(r.returned).forEach(add)});return out}
async function signFiles(){const ids=allFiles();for(let i=0;i<ids.length;i+=100){const {data}=await SB.storage.from('files').createSignedUrls(ids.slice(i,i+100),60*60*24*7);(data||[]).forEach(d=>{if(d.signedUrl)URLS[d.path]=d.signedUrl})}render()}
async function loadAll(){setSync('Φόρτωση…');
  let rows=[],from=0;while(true){const {data,error}=await SB.from('items').select('id,kind,data').range(from,from+999);if(error){setSync('Δεν φορτώθηκαν τα στοιχεία. Έλεγξε τη σύνδεση στο ίντερνετ.',1);return}rows=rows.concat(data);if(data.length<1000)break;from+=1000}
  COLS.forEach(k=>S[k]=[]);rows.forEach(r=>{if(S[r.kind])S[r.kind].push(Object.assign({},r.data,{id:r.id}))});
  setSync(OKMSG);route();signFiles()}
function showLogin(v){$('login').hidden=!v;document.querySelector('header').hidden=v;document.querySelector('main').hidden=v;document.querySelector('.bnav').hidden=v}
$('lMode').onclick=()=>{signup=!signup;$('lBtn').textContent=signup?'Δημιουργία λογαριασμού':'Σύνδεση';$('lMode').textContent=signup?'Έχω ήδη λογαριασμό':'Πρώτη φορά; Δημιουργία λογαριασμού';$('lSub').textContent=signup?'Νέος λογαριασμός':'Σύνδεση στον λογαριασμό σου';$('lMsg').textContent='';$('lPass').autocomplete=signup?'new-password':'current-password'};
$('lForgot').onclick=async()=>{const e=$('lEmail').value.trim();if(!e){$('lMsg').textContent='Γράψε πρώτα το email σου.';return}
  const {error}=await SB.auth.resetPasswordForEmail(e,{redirectTo:location.origin+location.pathname});$('lMsg').style.color=error?'':'var(--blue)';$('lMsg').textContent=error?'Δεν στάλθηκε. Δοκίμασε ξανά.':'Σου στείλαμε email για νέο κωδικό.'};
$('fLogin').addEventListener('submit',async e=>{e.preventDefault();
  if(recovering){const pw=$('lPass').value;if(pw.length<6){$('lMsg').textContent='Τουλάχιστον 6 χαρακτήρες.';return}
    const {error}=await SB.auth.updateUser({password:pw});if(error){$('lMsg').textContent='Δεν άλλαξε ο κωδικός. Δοκίμασε ξανά.';return}
    recovering=false;$('lEmail').parentElement.hidden=false;$('lForgot').hidden=false;$('lBtn').textContent='Σύνδεση';const {data}=await SB.auth.getSession();if(data.session){USER=data.session.user;showLogin(false);loadAll()}return}const em=$('lEmail').value.trim(),pw=$('lPass').value;$('lMsg').style.color='';
  if(!em||pw.length<6){$('lMsg').textContent='Γράψε email και κωδικό τουλάχιστον 6 χαρακτήρων.';return}
  $('lBtn').disabled=true;const r=signup?await SB.auth.signUp({email:em,password:pw}):await SB.auth.signInWithPassword({email:em,password:pw});$('lBtn').disabled=false;
  if(r.error){const m=String(r.error.message||'');$('lMsg').textContent=/Invalid login/i.test(m)?'Λάθος email ή κωδικός.':/not allowed|disabled/i.test(m)?'Η δημιουργία νέων λογαριασμών είναι κλειστή.':/confirm/i.test(m)?'Επιβεβαίωσε πρώτα το email σου από το μήνυμα που σου ήρθε.':'Κάτι πήγε στραβά: '+m;return}
  if(signup&&!r.data.session){$('lMsg').style.color='var(--blue)';$('lMsg').textContent='Σου στείλαμε email επιβεβαίωσης. Πάτα τον σύνδεσμο και μετά συνδέσου.';}});
$('lMode').hidden=true;
$('bOut').onclick=async()=>{await SB.auth.signOut()};
SB.auth.onAuthStateChange((ev,session)=>{
  if(ev==='PASSWORD_RECOVERY'){recovering=true;showLogin(true);$('lSub').textContent='Γράψε νέο κωδικό';$('lBtn').textContent='Αποθήκευση νέου κωδικού';$('lEmail').parentElement.hidden=true;$('lMode').hidden=$('lForgot').hidden=true;return}
  if(recovering)return;
  const u=session&&session.user;if(u&&(!USER||USER.id!==u.id)){USER=u;showLogin(false);loadAll()}else if(!u){USER=null;COLS.forEach(k=>S[k]=[]);showLogin(true)}});
SB.auth.getSession().then(({data})=>{if(!data.session)showLogin(true)});
window.addEventListener('focus',()=>{if(USER&&document.visibilityState==='visible')loadAll()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
