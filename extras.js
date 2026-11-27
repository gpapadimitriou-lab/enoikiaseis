(()=>{
const coarse=matchMedia('(pointer:coarse)').matches;
let canDT=false;try{new DataTransfer();canDT=true}catch(e){}
document.querySelectorAll('.upbtn.cam').forEach(l=>{if(l.firstChild&&l.firstChild.nodeType===3)l.firstChild.textContent='Βγάλε φωτογραφία'});
async function shrink(f){
  if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type)||f.size<600*1024)return f;
  try{const bmp=await createImageBitmap(f,{imageOrientation:'from-image'});const s=Math.min(1,2000/Math.max(bmp.width,bmp.height));
    const c=document.createElement('canvas');c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.82));if(!b||b.size>=f.size)return f;
    return new File([b],f.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'})}catch(e){return f}}
function setFiles(inp,list){const dt=new DataTransfer();list.forEach(f=>dt.items.add(f));inp.files=dt.files;inp.dataset.done='1';inp.dispatchEvent(new Event('change',{bubbles:true}))}
if(canDT)document.addEventListener('change',async e=>{const inp=e.target;
  if(!(inp instanceof HTMLInputElement)||inp.type!=='file')return;
  if(inp.dataset.done==='1'){inp.dataset.done='';return}
  const fl=[...(inp.files||[])];if(!fl.some(f=>/^image\//i.test(f.type)&&f.size>=600*1024))return;
  e.stopImmediatePropagation();const out=[];for(const f of fl)out.push(await shrink(f));setFiles(inp,out)},true);
const framed=(()=>{try{return window.self!==window.top}catch(e){return true}})();
if(coarse||framed||!canDT||!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))return;
const d=document.createElement('dialog');d.id='dCam';
d.innerHTML='<form class="camf" method="dialog"><h3>Κάμερα υπολογιστή</h3><video id="camV" autoplay playsinline muted></video><p class="msg" id="camMsg"></p><div class="foot"><span></span><button type="button" class="ghost" id="camClose">Κλείσιμο</button><button type="button" class="pri" id="camShot">Λήψη φωτογραφίας</button></div></form>';
document.body.appendChild(d);
let stream=null,target=null,n=0;
const stop=()=>{if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}};
d.addEventListener('close',stop);
d.querySelector('#camClose').onclick=()=>d.close();
d.querySelector('#camShot').onclick=()=>{const v=d.querySelector('#camV');if(!stream||!v.videoWidth)return;
  const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);
  c.toBlob(b=>{if(!b||!target)return;n++;setFiles(target,[new File([b],'foto-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.jpg',{type:'image/jpeg'})]);
    const m=d.querySelector('#camMsg');m.style.color='var(--blue)';m.textContent=n===1?'Ανέβηκε 1 φωτογραφία. Μπορείς να βγάλεις κι άλλες.':'Ανέβηκαν '+n+' φωτογραφίες.'},'image/jpeg',0.85)};
document.querySelectorAll('[data-up]').forEach(row=>{const inp=row.querySelector('.upbtn:not(.cam) input[type=file]');if(!inp||!/image/.test(inp.accept))return;
  const b=document.createElement('button');b.type='button';b.className='upbtn camweb';b.textContent='Βγάλε φωτογραφία';
  b.onclick=async()=>{target=inp;n=0;const m=d.querySelector('#camMsg');m.textContent='';m.style.color='';d.showModal();
    try{stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1920},height:{ideal:1080}},audio:false});d.querySelector('#camV').srcObject=stream}
    catch(err){m.textContent='Δεν βρέθηκε κάμερα ή δεν δόθηκε άδεια. Επίτρεψε την κάμερα από τη γραμμή διευθύνσεων του browser.'}};
  row.querySelector('.upbtn:not(.cam)').before(b)});
})();
(()=>{
const K='cr-theme',root=document.documentElement;let t=null;try{t=localStorage.getItem(K)}catch(e){}
const sys=()=>matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
const cur=()=>t||root.getAttribute('data-theme')||sys();
const SUN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
const MOON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
const b=document.createElement('button');b.type='button';b.id='bTheme';b.className='thm';
const acts=document.querySelector('header .hrow .acts');if(acts)acts.prepend(b);
function paint(){const d=cur()==='dark';b.innerHTML=d?SUN:MOON;const l=d?'Ανοιχτό θέμα':'Σκοτεινό θέμα';b.title=l;b.setAttribute('aria-label',l);
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=d?'#0a0d0f':'#1d2226'}
function apply(){if(t&&root.getAttribute('data-theme')!==t)root.setAttribute('data-theme',t);paint()}
b.onclick=()=>{t=cur()==='dark'?'light':'dark';try{localStorage.setItem(K,t)}catch(e){}apply()};
new MutationObserver(apply).observe(root,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',paint);
apply();
})();
