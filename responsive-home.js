(() => {
 'use strict';
 const root=document.documentElement;
 const landscape=matchMedia('(orientation: landscape)');
 // A touchscreen does not make a laptop a phone.
 const isMobile=()=>navigator.userAgentData?.mobile===true||/Android|iPhone|iPod|iPad|Mobile/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 // Use physical orientation rather than the keyboard-resized CSS viewport.
 const editing=()=>Boolean(document.activeElement?.matches?.('input,textarea,[contenteditable="true"]')||document.body?.classList.contains('search-open'));
 function mode(){
  if(!isMobile())return 'desktop';
  const type=window.screen?.orientation?.type;
  if(type?.startsWith('portrait'))return 'portrait';
  if(type?.startsWith('landscape'))return 'landscape';
  if(typeof window.orientation==='number')return Math.abs(window.orientation)%180===90?'landscape':'portrait';
  const previous=root.dataset.touchLayout;
  if(editing()&&(previous==='portrait'||previous==='landscape'))return previous;
  const visual=window.visualViewport;
  if(previous==='portrait'&&visual&&visual.height<window.innerHeight*.8)return previous;
  return landscape.matches?'landscape':'portrait';
 }
 function sync(){const next=mode();if(root.dataset.touchLayout===next)return;root.dataset.touchLayout=next;root.dataset.orbitDepth='flat';window.dispatchEvent(new Event('1age-layout-change'));}
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 function dimensions(w,h,flat,portrait){
  // Base metrics before homepage enlargement.
  if(flat&&!portrait&&root.dataset.homeSite==='search'&&root.dataset.touchLayout==='desktop'){
   const side=Math.max(1,Math.min(w,h));
   // Match the founder's desktop reference: large navigation ring, substantial
   // app buttons, and an Earth approximately 58% of the ring diameter.
   const planet=Math.max(24,side*.16);
   const diameter=Math.max(32,Math.min(side*.83,side-planet-8));
   const earth=Math.max(16,diameter*.58);
   return {planet,orbitW:diameter,orbitH:diameter,earth};
  }
  if(flat&&!portrait&&root.dataset.homeSite==='search'&&root.dataset.touchLayout==='landscape'){
   const side=Math.max(1,Math.min(w,h));
   const shortEdge=Math.min(screen.width,screen.height,innerWidth);
   const planet=Math.min(clamp(shortEdge*.13,30,100),side*.18);
   const diameter=Math.max(24,side-planet-8);
   return {planet,orbitW:diameter,orbitH:diameter,earth:Math.max(16,Math.min(diameter*.74,diameter-planet-30))};
  }
  if(flat&&!portrait){const side=Math.max(1,Math.min(w,h)-16),planet=Math.min(112,side*.18),diameter=side-planet;return {planet,orbitW:diameter,orbitH:diameter,earth:Math.max(1,diameter-planet-12)};}
  // Homepage portrait only: fill the available stage with a circular ten-app dial.
  if(flat&&portrait&&root.dataset.homeSite==='search'){
   const side=Math.max(1,Math.min(w,h-16));
   const planet=Math.min(100,side*.15);
   const diameter=Math.max(1,side-planet-16);
   return {planet,orbitW:diameter,orbitH:diameter,earth:Math.max(1,Math.min(diameter-planet-12,diameter*.64))};
  }
  if(flat){const p=clamp(Math.min(w*.13,h*.15),30,100),d=Math.max(80,Math.min(w-p-24,h-p-55));return {planet:p,orbitW:d,orbitH:d,earth:Math.min(d-p-18,w*.58)};}
  const p=clamp(Math.min(w*.075,h*.17),44,98);
  const earth=Math.max(84,Math.min(h*.73,w*(portrait?.62:.48),620));
  const orbitW=Math.max(earth+Math.min(p,32),Math.min(w-p*1.35-18,w*(portrait?.82:.74),earth*2.25));
  const orbitH=Math.min(h-p-30,earth*.57);
  return {planet:p,orbitW,orbitH,earth};
 }
 // Use remaining scene area for the portrait orbit.
 function expandDial(d,w,h,flat){
  const margin=flat?12:24;
  if(flat){const maxDiameter=Math.max(d.orbitW,Math.min(w-d.planet-margin,h-d.planet-38));d.orbitW=d.orbitH=maxDiameter;}
  else {d.orbitW=Math.max(d.orbitW,Math.min(w-d.planet*1.06-margin,Math.max(d.orbitW*1.18,d.earth*1.8)));d.orbitH=Math.max(d.orbitH,Math.min(h-d.planet*1.06-24,Math.max(d.orbitH*1.35,d.earth*.85)));}
  return d;
 }
 function fit(scene){
  const w=scene.clientWidth,h=scene.clientHeight;
  if(w<1||h<1)return;
  const flat=root.dataset.orbitDepth==='flat';
  const portrait=root.dataset.touchLayout==='portrait';
  const d=dimensions(w,h,flat,portrait);
  const globe=scene.querySelector('.world-globe'),orbit=scene.querySelector('.project-orbit');
  const main=root.dataset.mainDial==='ten' && orbit?.querySelector('.project-planet');
  if(portrait && main)expandDial(d,w,h,flat);
  // The former enlarged globe is now the resting size. Keep header controls independent.
  root.style.setProperty('--ui-planet-size',d.planet+'px');
  if(flat && main && globe){
   const side=Math.min(w,h);
   // Reserve the existing orbit envelope independently of the menu-sized circles.
   const slot=Math.min(d.planet*1.17,side*.20);
   // Use the desktop stage margins without moving the dial center.
   const extra=root.dataset.touchLayout==='desktop'?Math.min(8,Math.max(0,(innerHeight-h)*.1)):0;
   d.orbitW=d.orbitH=Math.min(w-4,h+extra-4)-slot;
   if(root.dataset.touchLayout==='landscape'){
    const button=parseFloat(getComputedStyle(document.body).getPropertyValue('--key')) || 48;
    d.orbitW=d.orbitH=side-button-2;
   }
   d.earth*=1.17;
   orbit.style.setProperty('--ui-planet-size','calc(var(--home-corner) * var(--menu-scale, 1))');
   // Keep a radial gap on narrow screens without affecting the resting or zoomed globe.
   const gap=Math.min(42,Math.max(14,side*.046));
   scene.style.setProperty('--dial-clearance',Math.max(1,d.orbitW-slot-2*gap)+'px');
  }
  scene.style.setProperty('--rest-earth',d.earth+'px');
  scene.style.setProperty('--earth',d.earth+'px');
  scene.style.setProperty('--orbit-diameter',d.orbitW+'px');
  scene.style.setProperty('--orbit-height',d.orbitH+'px');
  for(const [el,width,height] of [[globe,'var(--earth)','var(--earth)'],[orbit,d.orbitW+'px',d.orbitH+'px']]){
   if(!el)continue;
   for(const [key,value] of [['width',width],['height',height]]){
    if(!portrait)el.style.setProperty(key,value,'important');
    else el.style.removeProperty(key);
   }
  }
 }
 window.OneAGEHomeLayout=Object.freeze({mode,dimensions,expandDial,fit,depth:()=>root.dataset.orbitDepth==='spatial'});
 landscape.addEventListener('change',sync);window.addEventListener('resize',sync,{passive:true});window.addEventListener('pageshow',sync);window.addEventListener('orientationchange',sync);window.screen?.orientation?.addEventListener?.('change',sync);sync();
})();
