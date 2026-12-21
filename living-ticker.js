(()=>{const descriptions={homes:'Residential Properties',plus:'Optional membership · $3.33 per month',page:'Social identity',space:'Virtual properties',games:'Discover games',quest:'Explore. Learn. Earn.',work:'Discover opportunities',forum:'Community discussions',shop:'Discover products',exchange:'Virtual finance',cash:'Ecosystem credits',design:'Creative tools',world:'Explore a 3D open world on foot or by spaceship.'};
document.querySelectorAll('.living-ticker').forEach(t=>{const h=t.querySelector('.ticker-headline'),v=h.parentElement,d=t.querySelector('details'),summary=d?.querySelector('summary');if(summary){const strip=document.createElement('div');strip.className='ticker-summary';strip.append(...summary.childNodes);d.replaceWith(strip);}t.querySelector('.ticker-pause')?.remove();v.style.cssText+=';overflow:hidden;touch-action:pan-y;cursor:grab;user-select:none';h.style.cssText+=';display:inline-flex;align-items:center;gap:.35em;white-space:nowrap;max-width:none;width:max-content;text-overflow:clip';let x=0,drag=null,last=0,hold=0,frame=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');function render(){h.style.transform='translateX('+x+'px)';}let direction=-1;
function leftEdge(){return Math.min(0,v.clientWidth-h.scrollWidth);}
function tick(now){
 const dt=last?Math.min(50,now-last):0;
 last=now;
 if(!t.hidden&&!drag&&!document.hidden){
  const min=leftEdge();
  const previous=x;
  if(min<0&&!reduced.matches&&now>hold){
   x+=direction*dt*.035;
   if(x<=min||x>=0){
    direction=x>=0?-1:1;
    hold=now+1800;
   }
  }
  x=Math.max(min,Math.min(0,x));
  if(x!==previous)render();
 }
 frame=requestAnimationFrame(tick);
}
function restart(){
 x=0;direction=-1;hold=performance.now()+1800;render();
}
new MutationObserver(restart).observe(t,{attributes:true,attributeFilter:['hidden']});
function select(slug,accent){const p=[...document.querySelectorAll('.project-planet')].find(p=>{try{return new URL(p.href).hostname==='1age.'+slug}catch{return false}});const c=slug==='world'?'#1BFD9C':(p?getComputedStyle(p).getPropertyValue('--accent').trim():accent)||'#1bfd9c';t.style.setProperty('--ticker-accent',c);const logo=document.createElement('img');logo.src=slug==='homes'?'/assets/homes.svg':'/assets/1age-logo.svg';logo.alt=slug==='homes'?'':'1AGE';logo.draggable=false;logo.style.cssText='height:2em;width:2em;object-fit:contain;flex:none';const title=document.createElement('span');title.className='ticker-app-name';title.style.color=c;title.textContent=slug==='homes'?'1AGE.Homes':slug[0].toUpperCase()+slug.slice(1);h.replaceChildren(logo,title,document.createTextNode(' — '+(descriptions[slug]||'Explore applications')));restart();}
let showingWorld=false;
if(document.documentElement.dataset.mainDial==='ten'){
 const globe=document.querySelector('.world-globe');
 function world(){
  showingWorld=true;
  select('world','#1BFD9C');
 }
 globe.addEventListener('1age-globe-contact',world);
 window.addEventListener('1age-globe-activated',world);
 window.addEventListener('1age-dial-contact',()=>{
  if(showingWorld)select('page','#55B8FF');
  showingWorld=false;
 });
}
window.addEventListener('1age-project-selected',e=>{const {slug,accent}=e.detail||{};if(slug&&!showingWorld)select(slug,accent);});v.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;drag={id:e.pointerId,start:e.clientX,x};v.setPointerCapture(e.pointerId);v.style.cursor='grabbing';});v.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;x=Math.max(leftEdge(),Math.min(0,drag.x+e.clientX-drag.start));render();});for(const type of ['pointerup','pointercancel','lostpointercapture'])v.addEventListener(type,e=>{if(drag?.id!==e.pointerId)return;drag=null;v.style.cursor='grab';hold=performance.now()+1800;});v.addEventListener('dragstart',e=>e.preventDefault());select('world','#1bfd9c');frame=requestAnimationFrame(tick);window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));window.addEventListener('pageshow',e=>{if(e.persisted){last=0;frame=requestAnimationFrame(tick);}});});})();