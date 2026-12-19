(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stars = document.querySelector('.starfield');
  let seed=971837;const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
  for(let i=0;stars&&i<120;i++){const star=document.createElement('i');star.className='star';star.style.left=random()*100+'%';star.style.top=random()*100+'%';const size=.6+random()*1.7;star.style.width=star.style.height=size+'px';star.style.opacity=.2+random()*.65;star.style.animationDelay=-random()*13+'s';stars.appendChild(star);}
  const orbit = document.querySelector('.project-orbit');
  if (!orbit) return;
  const scene = document.querySelector('.world-scene');
  const planets = [...orbit.querySelectorAll('.project-planet')];
  const globe = document.querySelector('.world-globe');
  const dialSelection = document.querySelector('.dial-selection');
  const track = document.querySelector('#preview-track');
  const projectStrip = document.querySelector('.project-strip');
  const projectButtons = [...document.querySelectorAll('[data-project]')];
  const step = Math.PI * 2 / planets.length;
  let angle = 0, targetAngle = 0, gesture = null, moved = false, open = true;
  let selected = -1, animation = 0, hasTurned = false;

  const touchPointers=new Set();
  let suppressOrbitClick=false;
  function showPreview(index) {
    if (dialSelection) {dialSelection.textContent=planets[index].querySelector('span')?.textContent || '';dialSelection.hidden=!open;}
    if (selected === index) return;
    selected = index;
    projectButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.project) === index)));
    planets.forEach((planet, i) => {
      planet.classList.toggle('is-selected', i === index);
      if(i === index) planet.setAttribute('aria-current','true');
      else planet.removeAttribute('aria-current');
    });
    const planet = planets[index];
    const url=new URL(planet.href,location.href);const slug = url.pathname.match(/\/(?:home|apps)\/([^/]+)/)?.[1] || (url.hostname.startsWith('1age.')&&url.hostname!=='1age.com'?url.hostname.slice(5):document.body.dataset.homeApp);
    window.dispatchEvent(new CustomEvent('1age-project-selected', {detail:{slug, name:planet.querySelector('span')?.textContent || '1AGE', accent:planet.style.getPropertyValue('--accent')}}));
  }
  function nearestIndex(value) {
    return ((Math.round(-value / step) % planets.length) + planets.length) % planets.length;
  }
  const depthMode = {get matches(){return window.OneAGEHomeLayout.depth();}};
  function layout() {
    const rx = orbit.clientWidth / 2, ry = orbit.clientHeight / 2;
    if(rx<=0||ry<=0)return; // Hidden search/cache scenes must not collapse saved planet offsets.
    planets.forEach((planet, i) => {
      const a = (depthMode.matches ? Math.PI / 2 : -Math.PI / 2) + i * step + angle;
      planet.dataset.upper=String(Math.sin(a)<-.2);
      // Planet visibility is unchanged; avoid repeated DOM writes during rotation.
      planet.style.setProperty('--x', `${Math.cos(a) * rx}px`);
      planet.style.setProperty('--y', `${Math.sin(a) * ry}px`);
      if (depthMode.matches) {
        const depth = Math.sin(a);
        planet.style.setProperty('--depth-scale',
          (0.76 + (depth + 1) * 0.15).toFixed(3));
        planet.style.setProperty('--orbit-layer',
          depth >= 0 ? '7' : '2');
      } else {planet.style.setProperty('--depth-scale','1');planet.style.setProperty('--orbit-layer','6');}
    });
    if (hasTurned) showPreview(nearestIndex(angle));
  }
  function snap(screenDirection) {
    if (!open) return;
    hasTurned = true;
    // At the front/bottom of the orbit, move planets in the arrow's screen direction.
    const direction = -screenDirection;
    cancelAnimationFrame(animation);
    const basis = gesture ? angle : targetAngle;
    targetAngle = direction > 0 ? (Math.floor(basis / step + .00001) + 1) * step
                               : (Math.ceil(basis / step - .00001) - 1) * step;
    gesture = null;
    animateTo(targetAngle);
  }
  function animateTo(destination) {
    cancelAnimationFrame(animation);
    targetAngle = destination;
    const from = angle, to = targetAngle, started = performance.now();
    function tick(now) {
      const t = reduced.matches ? 1 : Math.min(1, (now - started) / 550);
      angle = from + (to - from) * (1 - Math.pow(1 - t, 3)); layout();
      if (t < 1) animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }
  function pointAngle(event) {
    const box = orbit.getBoundingClientRect();
    return Math.atan2((event.clientY - box.top - box.height / 2) / (box.height / 2),
                      (event.clientX - box.left - box.width / 2) / (box.width / 2));
  }
  scene.addEventListener('pointerdown', event => {
    suppressOrbitClick=false;
    if (event.button !== 0 || !open || event.target.closest('.world-globe,.world-entry,.console-controls,.side-menu,.preview-expand')) return;
    if(event.pointerType==='touch') {
      touchPointers.add(event.pointerId);
      if(touchPointers.size>1){suppressOrbitClick=true;cancel();return;}
    }
    if(gesture)return;
    const link = event.target.closest('.project-planet');
    const box = orbit.getBoundingClientRect();
    const radius = Math.hypot((event.clientX-box.left-box.width/2)/(box.width/2),
                              (event.clientY-box.top-box.height/2)/(box.height/2));
    const linear = depthMode.matches;
    // Landscape touch can start on the open scene, not only the thin ellipse.
    if (!linear && !link && (radius < .72 || radius > 1.30)) return;
    cancelAnimationFrame(animation); animation=0;targetAngle=angle;moved = false;
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY, last:pointAngle(event), pending:0, link,touch:event.pointerType==='touch',linear,lastX:event.clientX,intent:linear?'pending':'rotate'};
    if(!linear)scene.setPointerCapture(event.pointerId);
  });
  scene.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    if(gesture.linear){
      const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
      if(gesture.intent==='pending'){
        if(Math.abs(dy)>6 && Math.abs(dy)>Math.abs(dx)*1.15){suppressOrbitClick=true;cancel();return;}
        if(Math.abs(dx)<=6 || Math.abs(dx)<=Math.abs(dy)*1.15)return;
        gesture.intent='rotate';scene.setPointerCapture(event.pointerId);
      }
      gesture.pending -= (event.clientX-gesture.lastX)/Math.max(100,orbit.clientWidth*.25);
      gesture.lastX=event.clientX;moved=true;
    }else{
      const now = pointAngle(event);
      gesture.pending += Math.atan2(Math.sin(now-gesture.last), Math.cos(now-gesture.last));
      gesture.last = now;
      if (Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>(gesture.touch?6:10)) moved = true;
    }
    if (moved) { hasTurned = true; angle += gesture.pending; gesture.pending = 0; targetAngle = angle; layout(); }
  });
  scene.addEventListener('pointerup', event => {
    if(event.pointerType==='touch')touchPointers.delete(event.pointerId);
    if (!gesture || event.pointerId !== gesture.id) return;
    const link = gesture.link; gesture = null;
    suppressOrbitClick=true;
    if (scene.hasPointerCapture(event.pointerId)) scene.releasePointerCapture(event.pointerId);
    if (!moved && link && !link.dataset.held) window.location.assign(link.href);
    else if (moved) showPreview(nearestIndex(angle));
  });
  function cancel() { const id=gesture?.id;gesture = null; moved = true; targetAngle = angle;if(id!==undefined&&scene.hasPointerCapture(id))scene.releasePointerCapture(id); }
  scene.addEventListener('pointercancel', event=>{touchPointers.delete(event.pointerId);suppressOrbitClick=true;cancel();});
  scene.addEventListener('lostpointercapture', event => {
    touchPointers.delete(event.pointerId);
    if(gesture?.id===event.pointerId){gesture=null;moved=true;targetAngle=angle;}
  });
  // A pointer may finish outside the scene (especially an uncaptured landscape swipe).
  function finishOutside(event){
    touchPointers.delete(event.pointerId);
    if(gesture?.id===event.pointerId){suppressOrbitClick=true;cancel();}
  }
  window.addEventListener('pointerup',finishOutside);
  window.addEventListener('pointercancel',finishOutside);
  function resetOrbitInput(){
    cancelAnimationFrame(animation);animation=0;
    cancel();touchPointers.clear();moved=false;suppressOrbitClick=false;
  }
  window.addEventListener('blur',resetOrbitInput);
  window.addEventListener('orientationchange',resetOrbitInput);
  window.addEventListener('pagehide',resetOrbitInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)resetOrbitInput();});
  orbit.addEventListener('dragstart',event=>event.preventDefault());
  orbit.addEventListener('click', event => {
    if(event.detail>0&&suppressOrbitClick){event.preventDefault();suppressOrbitClick=false;return;}
    const link=event.target?.closest('.project-planet');
    if(link){event.preventDefault();if(!link.dataset.held)window.location.assign(link.href);}
  });
  window.addEventListener('1age-orbit-step',e=>snap(e.detail));
  orbit.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault(); snap(event.key === 'ArrowLeft' ? -1 : 1);
  });
  document.querySelectorAll('[data-preview-step]').forEach(button => button.addEventListener('click', () => {
    const card = track.querySelector('.preview-card');
    const gap = Number.parseFloat(window.getComputedStyle?.(track)?.columnGap) || 24;
    track.scrollBy({left:Number(button.dataset.previewStep) * (card.getBoundingClientRect().width + gap), behavior:reduced.matches?'instant':'smooth'});
  }));
  projectButtons.forEach(button => button.addEventListener('click', () => {
    open=true;orbit.hidden=false;globe.setAttribute('aria-expanded','true');
    document.querySelectorAll('[data-rotate]').forEach(arrow => {arrow.disabled=false;});
    const index = Number(button.dataset.project);
    hasTurned = true;
    const desired = -index*step;
    const shortest = Math.atan2(Math.sin(desired-angle), Math.cos(desired-angle));
    animateTo(angle+shortest);
  }));
  function dragScroll(node) {
    if (!node) return;
    let pointer = null, suppressClick = false;
    node.addEventListener('dragstart', event => event.preventDefault());
    node.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.pointerType === 'touch') return;
      pointer = {id:event.pointerId,x:event.clientX,scroll:node.scrollLeft,dragging:false};
      suppressClick = false;
    });
    node.addEventListener('pointermove', event => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const distance = event.clientX-pointer.x;
      if (!pointer.dragging && Math.abs(distance)>8) {
        pointer.dragging = true; node.classList.add('is-dragging'); node.setPointerCapture(event.pointerId);
      }
      if (pointer.dragging) {event.preventDefault();node.scrollLeft=pointer.scroll-distance;}
    });
    function release(event) {
      if (!pointer || event.pointerId !== pointer.id) return;
      suppressClick = pointer.dragging; pointer = null; node.classList.remove('is-dragging');
      if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
    }
    node.addEventListener('pointerup', release);
    node.addEventListener('pointercancel', release);
    node.addEventListener('lostpointercapture', () => {pointer=null;node.classList.remove('is-dragging');});
    node.addEventListener('click', event => {
      if (suppressClick) {event.preventDefault();event.stopPropagation();suppressClick=false;}
    }, true);
    node.addEventListener('keydown', event => {
      if (event.key!=='ArrowLeft' && event.key!=='ArrowRight') return;
      event.preventDefault();
      node.scrollBy({left:(event.key==='ArrowLeft'?-1:1)*node.clientWidth*.65,behavior:reduced.matches?'instant':'smooth'});
    });
  }
  dragScroll(track);dragScroll(projectStrip);
  const worldDialog = document.querySelector('#world-entry-dialog');
  document.querySelectorAll('[data-enter-world]').forEach(button => button.addEventListener('click', () => {
    if (worldDialog?.showModal) worldDialog.showModal();
    else window.location.assign('/world/#desktop-entry');
  }));
  document.querySelector('[data-browse-projects]')?.addEventListener('click', () => {
    worldDialog.close();
    if (projectStrip) {
      projectStrip.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
      projectStrip.focus({preventScroll:true});
    } else {
      open=true;orbit.hidden=false;globe.setAttribute('aria-expanded','true');
      document.querySelectorAll('[data-rotate]').forEach(arrow => {arrow.disabled=false;});
      orbit.focus({preventScroll:true});
    }
  });
  function setOrbitOpen(value){open=value;orbit.hidden=!open;if(dialSelection)dialSelection.hidden=!open;globe.setAttribute('aria-expanded',String(open));if(open){hasTurned=true;requestAnimationFrame(layout);}}
  let lastMode=null;
  function syncOrbitMode(){
    resetOrbitInput();
    const mode=document.documentElement.dataset.touchLayout;
    // Start collapsed only on a fresh portrait arrival; keep an already visible dial
    // available when the user turns the device instead of unexpectedly hiding it.
    const visible=mode!=='portrait'||(lastMode!==null&&open);
    lastMode=mode;
    setOrbitOpen(visible);
    layout();
    if(visible)requestAnimationFrame(()=>{window.OneAGEHomeLayout.fit(scene);layout();requestAnimationFrame(layout);});
  }
  window.addEventListener('1age-orbit-visibility',event=>{if(document.documentElement.dataset.touchLayout==='portrait')setOrbitOpen(event.detail);});
  window.addEventListener('1age-layout-change',syncOrbitMode);
  syncOrbitMode();
  new ResizeObserver(layout).observe(orbit);
  let layoutFrame=0,settleFrame=0;
  function restoreOrbitLayout(){
    cancelAnimationFrame(layoutFrame);cancelAnimationFrame(settleFrame);
    layoutFrame=requestAnimationFrame(()=>{layout();settleFrame=requestAnimationFrame(layout);});
  }
  window.addEventListener('pageshow',()=>{resetOrbitInput();restoreOrbitLayout();});
  window.addEventListener('1age-home-restored',restoreOrbitLayout);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')restoreOrbitLayout();});
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(layoutFrame);cancelAnimationFrame(settleFrame);});
  layout();
  // One continuous orthographic globe. All gestures change this same camera.
  const texture=document.querySelector('.globe-texture');
  const cities=[{name:'Portland, OR',lat:45.5152,lon:-122.6784,url:'https://1age.world/hq1/'},{name:'Washington, DC',lat:38.86717,lon:-76.98844,url:'https://1age.world/hq2/'}];
  const layer=document.createElement('div');layer.className='world-city-layer';layer.setAttribute('aria-label','Enter a 1AGE World city');scene.append(layer);
  const pins=cities.map(c=>{const a=document.createElement('a');a.className='world-city-pin';a.textContent=c.name;a.href=c.url;a.title='Enter '+c.name;a.setAttribute('aria-label',a.title);a.style.cssText='width:auto;height:auto;white-space:nowrap;padding:5px 8px;background:#07140f;color:#baffd8;border:1px solid #35d98b;border-radius:12px;font-size:12px;text-decoration:none';a.addEventListener('click',e=>e.stopPropagation());layer.append(a);return a;});
  const globeStyle=document.createElement('style');
  globeStyle.textContent='.home-screen .world-scene.globe-expanded .world-globe{width:min(82vw,76vh)!important;height:min(82vw,76vh)!important;max-width:none!important;max-height:none!important;z-index:20!important}.world-scene.globe-expanded .world-city-layer{z-index:21!important}.world-scene.globe-expanded .project-orbit,.world-scene.globe-expanded .dial-selection{visibility:hidden!important;pointer-events:none!important}.world-globe{transition:width .3s ease,height .3s ease}.world-letter{animation:oneage-letter-orbit 12s linear infinite!important;transform-origin:0 0}@keyframes oneage-letter-orbit{from{rotate:0deg}to{rotate:360deg}}@media(prefers-reduced-motion:reduce){.world-letter{animation:none!important}.world-globe{transition:none!important}}';
  globeStyle.textContent += '.world-scene.globe-expanded .world-globe{position:fixed!important;left:50vw!important;top:50dvh!important;transform:translate(-50%,-50%)!important;width:min(86vw,76dvh)!important;height:min(86vw,76dvh)!important;aspect-ratio:1!important}.world-scene.globe-expanded .world-globe::after{opacity:0!important}.world-scene.globe-expanded .world-city-layer{position:fixed!important;left:50vw!important;top:50dvh!important;transform:translate(-50%,-50%)!important}.world-globe .world-letter{display:none!important}.world-orbit-glyph{position:fixed;pointer-events:none;font-weight:700;color:#9dffb9;line-height:1;white-space:pre;text-shadow:0 0 6px #18a65b}';document.head.append(globeStyle);
  const glyphs=[...'1AGE WORLD'].map(ch=>{const el=document.createElement('span');el.className='world-orbit-glyph';el.textContent=ch;el.setAttribute('aria-hidden','true');document.body.append(el);return el;});
  function orbitLetters(now){const r=globe.getBoundingClientRect(),radius=r.width*.62;glyphs.forEach((el,i)=>{const a=now/4500+i*.16,z=Math.sin(a),x=Math.cos(a)*radius,y=z*radius*.35;Object.assign(el.style,{display:r.width&&r.height?'block':'none',left:(r.left+r.width/2+x)+'px',top:(r.top+r.height/2+y)+'px',fontSize:Math.max(10,r.width*.065)+'px',transform:'translate(-50%,-50%) scale('+(0.8+0.2*z)+')',zIndex:z>0?'24':'1',visibility:z<0&&Math.hypot(x,y)<r.width*.5?'hidden':'visible'});});requestAnimationFrame(orbitLetters);}requestAnimationFrame(orbitLetters);
  let expanded=false;
  function expandGlobe(value){expanded=value;scene.classList.toggle('globe-expanded',value);if(value){lon=-100*rad;lat=40*rad;zoom=1;}changed();}
  globe.addEventListener('pointerdown',()=>{if(!expanded)expandGlobe(true);},{capture:true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded)expandGlobe(false);});
  const PI=Math.PI,TAU=PI*2,rad=PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=v=>((v%TAU)+TAU)%TAU;
  let lon=-100*rad,lat=40*rad,zoom=1,dirty=true,lastInput=performance.now(),lastFrame=0;
  const n=384,half=n/2,canvas=document.createElement('canvas');canvas.width=canvas.height=n;canvas.className='globe-texture';canvas.style.cssText='background-image:none;width:100%;height:100%';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d',{alpha:false}),source=document.createElement('canvas'),sc=source.getContext('2d',{willReadFrequently:true});
  let pixels=null,output=ctx?.createImageData(n,n),rays=null,rayZoom=0;
  const image=new Image();
  image.onload=()=>{if(!ctx||!sc)return;source.width=image.naturalWidth;source.height=image.naturalHeight;sc.drawImage(image,0,0);pixels=sc.getImageData(0,0,source.width,source.height).data;texture.after(canvas);texture.hidden=true;dirty=true;};
  image.src='/assets/world-surface.png';
  function coordinates(x,y){const z=Math.sqrt(Math.max(0,1-x*x-y*y)),s=Math.sin(lat),c=Math.cos(lat);return {lat:Math.asin(clamp(y*c+z*s,-1,1)),lon:lon+Math.atan2(x,z*c-y*s)};}
  function render(){
    if(!pixels||!output)return;
    if(rayZoom!==zoom||!rays){rayZoom=zoom;rays=new Float32Array(n*n*3);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*3,a=(x+.5-half)/(half*zoom),b=(half-y-.5)/(half*zoom);rays[i]=a;rays[i+1]=b;rays[i+2]=a*a+b*b<=1?Math.sqrt(Math.max(0,1-a*a-b*b)):-1;}}
    const s=Math.sin(lat),c=Math.cos(lat),w=source.width,h=source.height,b=output.data;
    for(let i=0,j=0;i<b.length;i+=4,j+=3){const x=rays[j],y=rays[j+1],z=rays[j+2];if(z<0){b[i]=b[i+1]=b[i+2]=0;b[i+3]=255;continue;}const a=Math.asin(clamp(y*c+z*s,-1,1)),l=lon+Math.atan2(x,z*c-y*s);const u=Math.floor(w*wrap(l+PI)/TAU)%w,v=clamp(Math.floor(h*(.5-a/PI)),0,h-1),p=(v*w+u)*4;b[i]=pixels[p];b[i+1]=pixels[p+1];b[i+2]=pixels[p+2];b[i+3]=255;}ctx.putImageData(output,0,0);
  }
  function sync(){
    const rect=globe.getBoundingClientRect(),parent=scene.getBoundingClientRect();Object.assign(layer.style,{left:(rect.left-parent.left)+'px',top:(rect.top-parent.top)+'px',width:rect.width+'px',height:rect.height+'px'});
    const s=Math.sin(lat),c=Math.cos(lat);
    cities.forEach((city,i)=>{const a=city.lat*rad,d=city.lon*rad-lon,x=Math.cos(a)*Math.sin(d),y=Math.sin(a)*c-Math.cos(a)*Math.cos(d)*s,z=Math.sin(a)*s+Math.cos(a)*Math.cos(d)*c;const px=x*zoom,py=y*zoom;pins[i].hidden=zoom<2.2||!pixels||z<=0||Math.hypot(px,py)>.94;pins[i].style.left=(50+50*px)+'%';pins[i].style.top=(50-50*py)+'%';});
    globe.dataset.globeZoom=zoom.toFixed(3);globe.dataset.globeLatitude=(lat/rad).toFixed(3);globe.dataset.globeLongitude=(lon/rad).toFixed(3);
    
  }
  function changed(){lastInput=performance.now();dirty=true;sync();}
  window.addEventListener('1age-world-turn',e=>{const d=e.detail;if(typeof d==='number')lon+=d*TAU/zoom;else if(d){lon+=(Number(d.x)||0)*TAU/zoom;lat=clamp(lat+(Number(d.y)||0)*PI/zoom,-PI/2+.001,PI/2-.001);}lon=wrap(lon);changed();});
  function setZoom(factor,x,y){if(!Number.isFinite(factor)||factor<=0)return;const next=clamp(zoom*factor,1,16);if(next===zoom)return;if(next>zoom&&Number.isFinite(x)&&Number.isFinite(y)){const r=globe.getBoundingClientRect(),nx=(x-r.left-r.width/2)/(r.width/2*zoom),ny=(r.top+r.height/2-y)/(r.height/2*zoom);if(nx*nx+ny*ny<.97){const p=coordinates(nx,ny),f=1-zoom/next;lon+=Math.atan2(Math.sin(p.lon-lon),Math.cos(p.lon-lon))*f;lat=clamp(lat+(p.lat-lat)*f,-PI/2+.001,PI/2-.001);}}zoom=next;lon=wrap(lon);changed();}
  window.addEventListener('1age-world-zoom',e=>{const d=e.detail;if(d)setZoom(d.factor,d.x,d.y);});
  for(const type of ['pointerdown','pointermove','pointerup','click'])layer.addEventListener(type,e=>e.stopPropagation());
  function wheel(e){e.preventDefault();e.stopPropagation();setZoom(Math.exp(clamp(-e.deltaY*.002,-.5,.5)),e.clientX,e.clientY);}
  globe.addEventListener('wheel',wheel,{passive:false});layer.addEventListener('wheel',wheel,{passive:false});
  globe.addEventListener('dblclick',e=>{e.preventDefault();setZoom(1.5,e.clientX,e.clientY);});
  globe.addEventListener('keydown',e=>{if(['+','=','-','_','0'].includes(e.key)){e.preventDefault();setZoom(e.key==='0'?1/zoom:e.key==='-'||e.key==='_'?1/1.35:1.35);}});
  function tick(now){const delta=lastFrame?Math.min(100,now-lastFrame):0;if(!document.hidden&&now-lastFrame>=65){lastFrame=now;if(!reduced.matches&&zoom===1&&now-lastInput>2500&&!layer.matches(':hover,:focus-within')){lon=wrap(lon+delta*TAU/120000);dirty=true;}if(dirty){render();sync();dirty=false;}}requestAnimationFrame(tick);}
  new ResizeObserver(()=>{dirty=true;sync();}).observe(globe);sync();requestAnimationFrame(tick);
})();
