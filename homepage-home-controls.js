(() => {
 'use strict';
 const $=selector=>document.querySelector(selector),brand=$('.brand'),wings=$('.header-wings');
 let group='closed';
 const paths={social:'<circle cx="20" cy="19" r="6"/><circle cx="44" cy="19" r="6"/><circle cx="32" cy="43" r="6"/><path d="m24 22 6 15m10-15-6 15M26 19h12"/>',about:'<circle cx="32" cy="32" r="24"/><path d="M32 29v18M32 18v2"/>',store:'<path d="M12 24h40l-4 30H16zM22 24v-7a10 10 0 0 1 20 0v7"/>',blog:'<rect x="10" y="10" width="44" height="44" rx="4"/><path d="M20 21h24M20 31h24M20 41h16"/>',contact:'<rect x="8" y="14" width="48" height="36" rx="6"/><path d="m9 16 23 18 23-18"/>'};
 let socials=[{name:'GitHub',symbol:'GH',url:'https://github.com/1AGEthe3rd/1age'}];
 const studioLogo='https://1agethe3rd.com/assets/1agethe3rd-logo.png?v=studio-003';
 const studio={name:'Studio',fullName:'1AGETHE3RD Studio',url:'https://1agethe3rd.com/',image:studioLogo};
 const studioLinks=[
  {name:'NNB',fullName:'No Name Besuto',url:'https://nonamebesuto.com/',image:'/assets/studio-besuto.svg'},
  {name:'NLC',fullName:'NorthLeftChef',url:'https://northleftchef.com/',image:'/assets/studio-northleftchef.svg'},
 ];
 let holdTimer,heldPointer=null,blockRelease=false;
 function cancelHold(){clearTimeout(holdTimer);heldPointer=null;}
 // End the hold even if the finger lifts outside the icon.
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(type,e=>{
   if(e.pointerId===heldPointer)cancelHold();
  },true);
 }
 window.addEventListener('blur',cancelHold);
 function bindStudio(node){
  node.style.cssText='-webkit-touch-callout:none;-webkit-user-select:none;user-select:none';
  node.title='1AGETHE3RD Studio — Hold or press Arrow Down for NNB and NLC';
  node.setAttribute('aria-description','Hold or press Arrow Down for NNB and NLC');
  node.addEventListener('contextmenu',e=>e.preventDefault());
  node.addEventListener('keydown',e=>{
   if(e.key==='ArrowDown'){e.preventDefault();header('studio');}
  });
  let x,y;
  node.addEventListener('pointerdown',e=>{
   cancelHold();
   if(e.button!==0||!e.isPrimary)return;
   heldPointer=e.pointerId;
   node.setPointerCapture(heldPointer);
   x=e.clientX;y=e.clientY;
   holdTimer=setTimeout(()=>{
    if(!node.isConnected||group!=='main'||heldPointer!==e.pointerId||!node.hasPointerCapture(e.pointerId))return;
    blockRelease=true;
    header('studio');
   },500);
  });
  node.addEventListener('pointermove',e=>{
   if(Math.hypot(e.clientX-x,e.clientY-y)>8)cancelHold();
  });
  node.addEventListener('pointerleave',cancelHold);
 }
 function header(next){
  cancelHold();
  if(!brand||!wings)return;
  const hub=wings.parentElement,restoreFocus=document.activeElement===brand;
  if(wings.contains(brand))hub.append(brand);
  group=next;
  wings.classList.add('header-slider');wings.setAttribute('role','navigation');wings.setAttribute('aria-label','1AGE menu');
  wings.hidden=next==='closed';wings.replaceChildren();brand.setAttribute('aria-expanded',String(next!=='closed'));
  if(next==='closed'){if(restoreFocus)brand.focus({preventScroll:true});return;}
  const items=next==='studio'?studioLinks:next==='social'?[{name:'Back',symbol:'‹',action:()=>header('main')},...socials]:[studio,{name:'Cash',fullName:'1AGE Cash',url:'https://1age.cash/',art:'<circle cx="32" cy="32" r="25"/><path d="M32 13v38M41 22c-5-7-18-5-18 3 0 9 18 5 18 14 0 8-13 10-18 3"/>'},{name:'Gold',fullName:'1AGE Gold',url:'https://1age.gold/',image:'/assets/1ag.svg'},{name:'Plus',fullName:'1AGE Plus',url:'https://1age.plus/?src=home',art:'<path d="M32 10v44M10 32h44"/>'},{name:'Social',art:paths.social,action:()=>header('social')}];
  const track=document.createElement('div');track.className='header-slider-track';track.dataset.menu=next;track.tabIndex=0;track.setAttribute('aria-label','1AGE menu items');wings.append(track);
  const portrait=document.documentElement.dataset.touchLayout==='portrait'||document.body.classList.contains('results-open');
  const split=next==='main'?2:next==='studio'?1:portrait?Math.ceil(items.length/2):items.length;
  items.forEach((item,index)=>{
   if(index===split)track.append(brand);
   const node=document.createElement(item.url?'a':'button');node.className='header-planet';
   if(item.fullName){node.title=item.fullName;node.setAttribute('aria-label',item.fullName);}
   if(item.url){node.href=item.url;if(next==='social'){node.target='_blank';node.rel='noopener noreferrer';}}else{node.type='button';if(item.action)node.addEventListener('click',item.action);else node.disabled=true;}
   if(item===studio)bindStudio(node);
   const circle=document.createElement('span');circle.className='header-planet-circle';
   if(item===studio)circle.style.pointerEvents='none';
   if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='';img.style.cssText='width:78%;height:78%;object-fit:contain';circle.append(img);}else if(item.art)circle.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+item.art+'</svg>';else circle.textContent=item.symbol;
   const label=document.createElement('span');label.textContent=item.name;node.append(circle,label);track.append(node);
  });
  if(!track.contains(brand))track.append(brand);
  requestAnimationFrame(()=>{
   if(group==='closed'||!track.isConnected)return;
   if(getComputedStyle(track).flexDirection==='column'){
    track.scrollTop=brand.offsetTop-(track.clientHeight-brand.offsetHeight)/2;
   } else {
    track.scrollLeft=portrait?brand.offsetLeft-(track.clientWidth-brand.offsetWidth)/2:track.scrollWidth;
   }
  });
  if(next==='studio')track.querySelector('a').focus({preventScroll:true});
  else if(restoreFocus)brand.focus({preventScroll:true});
 }
 fetch('/data/header-links.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{socials=(data.socials||[]).filter(item=>{try{return new URL(item.url).protocol==='https:';}catch{return false;}}).map(item=>({name:item.name,symbol:item.symbol||item.name[0],url:item.url}));if(group==='social')header('social');}).catch(()=>{});
 window.addEventListener('1age-layout-change',()=>{if(group!=='closed')header(group);});
 window.addEventListener('1age-header-close',()=>header('closed'));

 brand?.addEventListener('click',()=>header(group==='closed'?'main':group==='main'?'closed':'main'));brand?.addEventListener('keydown',e=>{if(e.key==='Escape')header('closed');});
 if(wings){
  wings.addEventListener('keydown',e=>{
   const nodes=[...wings.querySelectorAll('a,button:not(:disabled)')];
   const current=nodes.indexOf(document.activeElement);
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();
   const index=e.key==='Home'?0:e.key==='End'?nodes.length-1:Math.max(0,Math.min(nodes.length-1,current+(e.key==='ArrowRight'?1:-1)));
   nodes[index]?.focus();nodes[index]?.scrollIntoView({block:'nearest',inline:'nearest'});
  });
  let slide=null;
  wings.addEventListener('pointerdown',e=>{blockRelease=false;const track=e.target.closest('.header-slider-track');if(track&&e.pointerType==='mouse'&&e.button===0)slide={track,x:e.clientX,left:track.scrollLeft,moved:false};});
  wings.addEventListener('pointermove',e=>{if(!slide)return;if(Math.abs(e.clientX-slide.x)>8){slide.moved=true;slide.track.scrollLeft=slide.left+slide.x-e.clientX;}});
  wings.addEventListener('click',e=>{if((blockRelease&&e.detail>0)||slide?.moved){e.preventDefault();e.stopImmediatePropagation();}slide=null;},true);
  wings.addEventListener('pointerleave',()=>{slide=null;});
  wings.addEventListener('dragstart',e=>e.preventDefault());
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&group!=='closed'){header('closed');brand.focus();}});
 document.addEventListener('pointerdown',e=>{if(group!=='closed'&&!e.target.closest('.header-hub'))header('closed');});

 const scene=$('.world-scene'),globe=$('.world-globe');if(!scene||!globe)return;
 const entry=$('.world-entry');
 let highlight=false,hover=false,drag=null,dragged=false,multi=false;const touches=new Set();
 globe.insertAdjacentHTML('beforeend','<span class="world-letter" aria-hidden="true">1AGE World</span>');
 function sync(){scene.classList.toggle('globe-selected',highlight);scene.classList.toggle('globe-hover',hover);globe.setAttribute('aria-pressed',String(highlight));globe.setAttribute('aria-label','1AGE World. Drag in any direction; pinch or scroll to zoom; press to toggle the rotating dial and Enter.');}
 function reset(){highlight=false;sync();}
 for(const node of [globe,entry]){node.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;sync();}});node.addEventListener('pointerleave',e=>{if(!e.relatedTarget?.closest('.world-globe,.world-entry')){hover=false;sync();}});}
 const positions=new Map();let pinchDistance=0, dialWasOpen=false;
 function pinch(e){const [a,b]=positions.values();if(!a||!b)return;const distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinchDistance>0&&distance>0)window.dispatchEvent(new CustomEvent('1age-world-zoom',{detail:{factor:distance/pinchDistance,x:(a.x+b.x)/2,y:(a.y+b.y)/2}}));pinchDistance=distance;}
 globe.addEventListener('pointerdown',e=>{if(e.button!==0)return;
   if(!positions.size)globe.dispatchEvent(new CustomEvent('1age-globe-contact',{detail:true}));
   // Opening on press changes aria-expanded before the click arrives.
   if(!positions.size)dialWasOpen=globe.getAttribute('aria-expanded')==='true';
   if(!dialWasOpen&&!positions.size&&!globe.classList.contains('enlarged')){
     window.dispatchEvent(new CustomEvent('1age-orbit-visibility',{detail:true}));
   }
   positions.set(e.pointerId,{x:e.clientX,y:e.clientY});if(e.pointerType==='touch'){touches.add(e.pointerId);hover=false;}globe.setPointerCapture(e.pointerId);if(positions.size>1){drag=null;multi=true;dragged=true;pinchDistance=0;pinch(e);scene.classList.remove('globe-pressed');reset();return;}multi=false;dragged=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};});
 globe.addEventListener('pointermove',e=>{if(!positions.has(e.pointerId))return;positions.set(e.pointerId,{x:e.clientX,y:e.clientY});if(positions.size>1){pinch(e);return;}if(!drag||drag.id!==e.pointerId||multi)return;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)dragged=true;if(dragged){reset();window.dispatchEvent(new CustomEvent('1age-world-turn',{detail:{x:-(e.clientX-drag.x)/Math.max(1,globe.clientWidth),y:(e.clientY-drag.y)/Math.max(1,globe.clientHeight)}}));}drag.x=e.clientX;drag.y=e.clientY;});
 const mainDial=document.documentElement.dataset.mainDial==='ten';
 const dialOpen=()=>mainDial&&globe.getAttribute('aria-expanded')==='true';
 let idleTimer;
 function scheduleGlobeReturn(){
   clearTimeout(idleTimer);
   if(positions.size||(!dialOpen()&&!globe.classList.contains('enlarged')))return;
   idleTimer=setTimeout(()=>{
     if(positions.size)return;
     globe.classList.remove('enlarged');
     hover=false;
     reset();
     window.dispatchEvent(new CustomEvent('1age-orbit-visibility',{detail:!mainDial}));
     if(mainDial)window.dispatchEvent(new Event('1age-globe-activated'));
   },5000);
 }
 if(mainDial){
   new MutationObserver(scheduleGlobeReturn).observe(globe,{attributes:true,attributeFilter:['aria-expanded']});
   scene.addEventListener('pointerdown',()=>clearTimeout(idleTimer),true);
   for(const type of ['pointerup','pointercancel','lostpointercapture','keydown','focusin']){
     scene.addEventListener(type,scheduleGlobeReturn,true);
   }
   window.addEventListener('1age-orbit-step',scheduleGlobeReturn);
 }
 for(const type of ['1age-world-turn','1age-world-zoom','1age-globe-activated']){
   window.addEventListener(type,scheduleGlobeReturn);
 }
 for(const target of [globe,scene.querySelector('.world-city-layer')]){
   target?.addEventListener('wheel',scheduleGlobeReturn,{passive:true});
 }
 globe.addEventListener('keydown',scheduleGlobeReturn);
 function release(e){if(positions.delete(e.pointerId)&&!positions.size)globe.dispatchEvent(new CustomEvent('1age-globe-contact',{detail:false}));touches.delete(e.pointerId);if(drag?.id===e.pointerId)drag=null;pinchDistance=0;scene.classList.remove('globe-pressed');scheduleGlobeReturn();}
 globe.addEventListener('pointerup',release);globe.addEventListener('pointercancel',e=>{release(e);multi=true;});globe.addEventListener('lostpointercapture',release);
 function resetGlobeInput(){const ids=[...positions.keys()];positions.clear();if(ids.length)globe.dispatchEvent(new CustomEvent('1age-globe-contact',{detail:false}));scheduleGlobeReturn();touches.clear();drag=null;pinchDistance=0;dragged=false;multi=false;for(const id of ids)if(globe.hasPointerCapture(id))globe.releasePointerCapture(id);scene.classList.remove('globe-pressed');}
 window.addEventListener('orientationchange',resetGlobeInput);window.addEventListener('blur',resetGlobeInput);window.addEventListener('pagehide',resetGlobeInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetGlobeInput();});
 globe.addEventListener('click',e=>{
   if(dragged||multi){dragged=false;return;}
   highlight=e.detail===0?globe.getAttribute('aria-expanded')!=='true':!dialWasOpen;
   if(!highlight)hover=false;
   sync();
   window.dispatchEvent(new CustomEvent('1age-orbit-visibility',{detail:highlight}));
   window.dispatchEvent(new Event('1age-globe-activated'));});
 globe.addEventListener('keydown',e=>{const d={ArrowLeft:{x:-.04},ArrowRight:{x:.04},ArrowUp:{y:-.04},ArrowDown:{y:.04}}[e.key];if(!d)return;e.preventDefault();reset();window.dispatchEvent(new CustomEvent('1age-world-turn',{detail:d}));});
 function fit(){
 if(document.visibilityState==='hidden'||document.body.classList.contains('results-open')||document.body.classList.contains('information-open')||document.activeElement?.matches('input,textarea,[contenteditable="true"]'))return;
 const w=scene.clientWidth,h=scene.clientHeight;if(w<1||h<1)return;
 wings?.style.setProperty('--menu-circle-size',brand.querySelector('.brand-circle').offsetWidth+'px');
 window.OneAGEHomeLayout.fit(scene);}


 let fitFrame = 0, restoreFrame = 0, restoreTimer = 0;
 function scheduleFit() {
   cancelAnimationFrame(fitFrame);
   fitFrame = requestAnimationFrame(fit);
 }
 // Back/Forward cache restores do not rerun load or necessarily emit resize.
 // Measure again after restored styles and browser toolbars have settled.
 function restoreFit() {
   scheduleFit();
   cancelAnimationFrame(restoreFrame);
   restoreFrame=requestAnimationFrame(()=>{restoreFrame=0;scheduleFit();});
   clearTimeout(restoreTimer);
   restoreTimer=setTimeout(scheduleFit,180);
 }
 window.addEventListener('pageshow',restoreFit);
 window.addEventListener('1age-home-restored',restoreFit);
 document.addEventListener('focusout',event=>{
   if(event.target.matches('input,textarea,[contenteditable="true"]'))restoreFit();
 });
 document.addEventListener('visibilitychange',()=>{
   if(document.visibilityState==='visible')restoreFit();
 });
 window.addEventListener('pagehide',()=>{
   cancelAnimationFrame(fitFrame);cancelAnimationFrame(restoreFrame);
   clearTimeout(restoreTimer);
 });
 new ResizeObserver(scheduleFit).observe(scene);
 window.addEventListener('load', scheduleFit, {once:true});
 window.addEventListener('resize', scheduleFit, {passive:true});
 window.addEventListener('1age-layout-change',()=>{resetGlobeInput();highlight=false;hover=false;sync();restoreFit();});
 window.addEventListener('orientationchange', scheduleFit);
 window.visualViewport?.addEventListener('resize', scheduleFit);
 document.fonts?.ready.then(scheduleFit);
 scheduleFit();
 sync();
})();
