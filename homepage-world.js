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
  const texture = document.querySelector('.globe-texture');
  const cities = [
    {name: 'Portland · HQ1', latitude: 45.5152, longitude: -122.6784, url: 'https://1age.space/hq1/'},
    {name: 'Washington, D.C. · HQ2', latitude: 38.86717, longitude: -76.98844, url: 'https://1age.space/hq2/'},
  ];
  const cityLayer = document.createElement('div');
  cityLayer.className = 'world-city-layer';
  cityLayer.setAttribute('role', 'group');
  cityLayer.setAttribute('aria-label', 'Enter a 1AGE World city');
  scene.append(cityLayer);
  const pins = cities.map(city => {
    const link = document.createElement('a');
    link.href = city.url;
    link.className = 'world-city-pin';
    link.title = 'Enter ' + city.name;
    link.setAttribute('aria-label', link.title);
    cityLayer.append(link);
    return link;
  });
  let cityZoom = 1;
  let surfaceTurn = -100 / 360;
  let zoomX=50,zoomY=50;
  const safariStyle=document.createElement('style');safariStyle.textContent="\n/* Safari viewport repair */\n.homepage-geography .home-map-view{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;z-index:1;opacity:0}\n.homepage-geography[data-map-ready=\"true\"] .home-map-view{opacity:1}\n.homepage-geography .home-map-fallback{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;background:radial-gradient(ellipse at center,#111020,#000 72%)}\n.home-map-fallback canvas,.home-map-fallback img{display:block;width:min(76vw,60dvh);height:min(76vw,60dvh);border-radius:50%;border:1px solid #b48cff;box-shadow:0 0 35px #9945ff80;object-fit:cover}\n.homepage-geography[data-map-ready=\"true\"] .home-map-fallback{visibility:hidden}\n.homepage-geography .home-map-status{z-index:3}\n.home-map-city-fallback{position:absolute;z-index:2;top:calc(50% + min(38vw,30dvh) + 12px);left:50%;transform:translateX(-50%);display:flex;gap:8px;white-space:nowrap}\n.homepage-geography[data-map-ready=\"true\"] .home-map-city-fallback{display:none}\nhtml[data-home-site][data-touch-layout]:not([data-touch-layout=\"portrait\"]) body.home-screen:not(.results-open):not(.information-open) .universe{inset:12px 0 12px!important}\nhtml[data-home-site][data-touch-layout]:not([data-touch-layout=\"portrait\"]) body.home-screen .world-scene :is(.world-globe,.project-orbit,.project-planet){box-sizing:border-box!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important}\n";document.head.append(safariStyle);
  const globeDialog=document.createElement('dialog');
  globeDialog.className='homepage-geography';
  globeDialog.setAttribute('aria-label','Explore real geography');
  globeDialog.innerHTML='<div class="home-map-fallback"></div><div class="home-map-view"></div><div class="home-map-city-fallback"></div><button class="home-map-close" type="button" aria-label="Return to homepage">×</button><div class="home-map-status" role="status">Loading geographic detail…</div><a class="home-map-enter" href="https://1age.world/">Enter</a>';
  document.body.append(globeDialog);
  const mapView=globeDialog.querySelector('.home-map-view'), mapStatus=globeDialog.querySelector('.home-map-status');
  let map=null, library=null, generation=0, mapTimeout=0;
  const fallback=globeDialog.querySelector('.home-map-fallback');
  for(const city of cities){const a=document.createElement('a');a.href=city.url;a.className='home-map-city';a.textContent=city.name;globeDialog.querySelector('.home-map-city-fallback').append(a);}
  function showLocalEarth(){fallback.replaceChildren();const source=globe.querySelector('canvas.globe-texture');if(source){const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;canvas.getContext('2d').drawImage(source,0,0);fallback.append(canvas);}else{const image=document.createElement('img');image.src='/assets/world-surface.png';image.alt='Local Earth map';fallback.append(image);}}
  function failMap(token){if(token!==generation||!globeDialog.open)return;clearTimeout(mapTimeout);mapTimeout=0;globeDialog.dataset.mapReady='false';mapStatus.hidden=false;mapStatus.textContent='Live geographic detail unavailable. Return to the globe or enter a city below.';if(map){map.remove();map=null;}mapView.replaceChildren();}
  function loadMapLibrary(){
    if(library)return library;
    const base='https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.2/dist/';
    function asset(tag,props){
      return new Promise((resolve,reject)=>{
        const el=document.createElement(tag);Object.assign(el,props);
        el.onload=resolve;el.onerror=()=>{el.remove();reject(new Error('Map assets unavailable'));};document.head.append(el);
      });
    }
    library=Promise.all([asset('link',{rel:'stylesheet',href:base+'maplibre-gl.css'}),asset('script',{src:base+'maplibre-gl.js',async:true})]).then(()=>window.maplibregl).catch(error=>{library=null;throw error;});
    return library;
  }
  function focusCoordinates(x,y){
    const r=globe.getBoundingClientRect();
    const nx=Math.max(-1,Math.min(1,(x-r.left-r.width/2)/(r.width/2)));
    const ny=Math.max(-.99,Math.min(.99,(r.top+r.height/2-y)/(r.height/2)));
    const latitude=Math.asin(ny)*180/Math.PI;
    const longitude=surfaceTurn*360+Math.asin(Math.max(-1,Math.min(1,nx/Math.sqrt(1-ny*ny))))*180/Math.PI;
    return [((longitude+540)%360)-180,Math.max(-80,Math.min(80,latitude))];
  }
  function openGeography(x,y){
    if(globeDialog.open)return;
    const center=focusCoordinates(x,y), token=++generation;
    globeDialog.dataset.mapReady='false';showLocalEarth();mapStatus.hidden=false;mapStatus.textContent='Loading geographic detail…';
    globeDialog.showModal();clearTimeout(mapTimeout);mapTimeout=setTimeout(()=>failMap(token),18000);
    loadMapLibrary().then(lib=>{
      if(token!==generation||!globeDialog.open||!mapTimeout)return;
      if(!lib)throw new Error('Map library unavailable');
      map=new lib.Map({container:mapView,style:'https://tiles.openfreemap.org/styles/liberty',center,zoom:1.7,minZoom:0,maxZoom:19,attributionControl:true,renderWorldCopies:false,dragRotate:false});
      const active=map;
      active.on('style.load',()=>{try{active.setProjection({type:'globe'});}catch(error){console.warn('Globe projection unavailable',error);}});
      active.once('load',()=>{
        if(active!==map)return;
        active.resize();
        for(const city of cities){
          const link=document.createElement('a');link.className='home-map-city';link.href=city.url;
          link.setAttribute('aria-label','Enter '+city.name);link.title='Enter '+city.name;link.textContent=city.name;
          new lib.Marker({element:link,anchor:'bottom'}).setLngLat([city.longitude,city.latitude]).addTo(active);
        }
      });
      active.on('error',()=>{if(active===map&&!active.loaded()){mapStatus.hidden=false;mapStatus.textContent='Some geographic data is unavailable. Try again or return to the homepage.';}});
      active.on('idle',()=>{if(active!==map||!active.isStyleLoaded()||!active.areTilesLoaded())return;const cv=active.getCanvas();if(cv.width<2||cv.height<2||mapView.clientWidth<2||mapView.clientHeight<2)return;clearTimeout(mapTimeout);mapTimeout=0;globeDialog.dataset.mapReady='true';mapStatus.hidden=true;});
      active.getCanvas().addEventListener('webglcontextlost',()=>failMap(token),{once:true});
      active.getCanvas().setAttribute('aria-label','Geographic globe. Drag to explore; scroll or pinch to zoom.');
      requestAnimationFrame(()=>{if(active===map)active.resize();requestAnimationFrame(()=>{if(active===map)active.resize();});});
    }).catch(()=>failMap(token));
  }
  globeDialog.querySelector('.home-map-close').addEventListener('click',()=>globeDialog.close());
  globeDialog.addEventListener('close',()=>{generation++;clearTimeout(mapTimeout);mapTimeout=0;if(map){map.remove();map=null;}mapView.replaceChildren();globe.focus({preventScroll:true});});
  for (const event of ['pointerdown', 'pointermove', 'pointerup', 'click']) {
    cityLayer.addEventListener(event, e => e.stopPropagation());
  }
  function wheelZoom(event){if(event.deltaY>=0)return;event.preventDefault();event.stopImmediatePropagation();openGeography(event.clientX,event.clientY);}
  globe.addEventListener('wheel',wheelZoom,{passive:false,capture:true});
  cityLayer.addEventListener('wheel',wheelZoom,{passive:false,capture:true});
  globe.addEventListener('dblclick',event=>{event.preventDefault();openGeography(event.clientX,event.clientY);});
  globe.addEventListener('keydown',event=>{if(event.key==='+'||event.key==='='){event.preventDefault();const r=globe.getBoundingClientRect();openGeography(r.left+r.width/2,r.top+r.height/2);}});
  let pinchStart=0;
  globe.addEventListener('touchstart',event=>{
    if(event.touches.length===2){const [a,b]=event.touches;pinchStart=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);event.preventDefault();}
  },{passive:false,capture:true});
  globe.addEventListener('touchmove',event=>{
    if(event.touches.length!==2||!pinchStart)return;
    const [a,b]=event.touches;
    const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(d>pinchStart*1.08){event.preventDefault();event.stopImmediatePropagation();pinchStart=0;openGeography((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);}
  },{passive:false,capture:true});
  for(const event of ['touchend','touchcancel'])globe.addEventListener(event,()=>{pinchStart=0;});
  function updateCities(turn) {
    surfaceTurn = turn;
    const rect = globe.getBoundingClientRect();
    const parent = scene.getBoundingClientRect();
    cityLayer.style.left = (rect.left - parent.left) + 'px';
    cityLayer.style.top = (rect.top - parent.top) + 'px';
    cityLayer.style.width = rect.width + 'px';
    cityLayer.style.height = rect.height + 'px';
    const canvas = globe.querySelector('canvas.globe-texture');
    if (canvas) {
      canvas.style.transformOrigin = `${zoomX}% ${zoomY}%`;
      canvas.style.transform = 'scale(' + cityZoom + ')';
    }
    cities.forEach((city, i) => {
      const latitude = city.latitude * Math.PI / 180;
      const angle = city.longitude * Math.PI / 180 - turn * 2 * Math.PI;
      const x = Math.cos(latitude) * Math.sin(angle) * cityZoom + (1-zoomX/50)*(cityZoom-1);
      const y = -Math.sin(latitude) * cityZoom + (1-zoomY/50)*(cityZoom-1);
      const pin = pins[i];
      pin.hidden = !canvas || Math.cos(angle) <= 0 || Math.hypot(x, y) > 0.96;
      pin.style.left = (50 + 50 * x) + '%';
      pin.style.top = (50 + 50 * y) + '%';
    });
  }
  // Project one continuous world map onto the sphere. No atlas handoff or fade.
  function movingGlobe() {
    const canvas = document.createElement('canvas');
    if (!canvas.getContext || !window.Image) return null;
    const context = canvas.getContext('2d');
    if (!context) return null;
    canvas.width = canvas.height = 336;
    canvas.className = 'globe-texture'; canvas.style.backgroundImage = 'none';
    canvas.style.width = canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    const strip = document.createElement('canvas'), stripContext=strip.getContext('2d');
    if (!stripContext) return null;
    const image = new window.Image(); let ready = false;
    image.onload = () => {
      strip.width=image.width*3;strip.height=image.height;
      for(let i=0;i<3;i++) stripContext.drawImage(image,i*image.width,0);
      ready=true;texture.after(canvas);texture.hidden=true;render(surfaceTurn);updateCities(surfaceTurn);
    };
    image.src = '/assets/world-surface.png';
    const tiles=[];
    for(let row=0;row<32;row++) {
      const top=-1+row/16,bottom=-1+(row+1)/16;
      const limit=Math.sqrt(Math.max(0,1-((top+bottom)/2)**2));
      const v1=.5+Math.asin(top)/Math.PI,v2=.5+Math.asin(bottom)/Math.PI;
      for(let column=0;column<24;column++) {
        const a=-Math.PI/2+column*Math.PI/24,b=-Math.PI/2+(column+1)*Math.PI/24;
        tiles.push({left:limit*Math.sin(a),right:limit*Math.sin(b),top,bottom,
          u:1+a/(Math.PI*2),du:(b-a)/(Math.PI*2),v:v1,dv:v2-v1});
      }
    }
    function render(turn) {
      if (!ready) return false;
      context.clearRect(0,0,336,336);
      context.save();context.beginPath();context.arc(168,168,168,0,Math.PI*2);context.clip();
      context.fillStyle='#000';context.fillRect(0,0,336,336);
      for(const tile of tiles) context.drawImage(strip,(tile.u+turn)*image.width,tile.v*image.height,
        tile.du*image.width,tile.dv*image.height,
        (1+tile.left)*168-.3,(1+tile.top)*168-.3,(tile.right-tile.left)*168+.6,(tile.bottom-tile.top)*168+.6);
      context.restore();return true;
    }
    return render;
  }
  const renderSurface = movingGlobe();
  let elapsed = 0, last = performance.now(),manualTurn=0;
  window.addEventListener?.('1age-world-turn',event=>{manualTurn+=event.detail;});
  window.setInterval(() => {
    const now = performance.now(), delta = Math.min(.25, (now-last)/1000); last = now;
    if (document.hidden || globeDialog.open) return;
    if (!reduced.matches && cityZoom === 1 && !cityLayer.matches(':hover, :focus-within')) elapsed += delta;
    const turn = ((elapsed / 120 + manualTurn - 100 / 360)%1+1)%1;
    const lettering=document.querySelector('.world-letter');
    if(lettering){if(!lettering.children.length){lettering.textContent='';for(const char of '1AGE WORLD'){const span=document.createElement('b');span.textContent=char===' '?'\u00a0':char;lettering.appendChild(span);}}[...lettering.children].forEach((letter,i)=>{const phase=-turn*Math.PI*2+(i-4.5)*.18,depth=Math.cos(phase);letter.style.transform=`translate(-50%,-50%) translateX(${Math.sin(phase)*globe.clientWidth*.46}px) scaleX(${Math.max(.04,depth)})`;letter.style.opacity=depth>.04?'1':'0';});}
    updateCities(turn);
    if (renderSurface && renderSurface(turn)) return;
    texture.style.backgroundPosition = `${turn*100}% center`;
  }, 100);
})();
