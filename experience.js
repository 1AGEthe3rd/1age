// 1AGE shared home controls. Canonical source: 1age/experience.js.
document.addEventListener("DOMContentLoaded", () => {
  const $ = selector => document.querySelector(selector);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // Each menu builds a fresh track. Animate after its initial scroll position is set.
  const wings = $('.header-wings');
  if (wings) new MutationObserver(() => {
    const track = wings.querySelector('.header-slider-track');
    if (!track) return;
    const buttons = [...track.querySelectorAll('.header-planet')];
    // Replace the landscape-only fan so two animations never compete.
    for (const button of buttons) button.style.animation = 'none';
    if (motion.matches) return;
    requestAnimationFrame(() => {
      if (!track.isConnected || motion.matches) return;
      const brand = track.querySelector('.brand');
      if (!brand) return;
      const center = brand.getBoundingClientRect();
      const positions = buttons.map(button => button.getBoundingClientRect());
      buttons.forEach((button, index) => {
        const box = positions[index];
        const x = center.left + center.width / 2 - box.left - box.width / 2;
        const y = center.top - box.top;
        button.animate([
          { translate: x + 'px ' + y + 'px', scale: .65, opacity: 0 },
          { translate: '0px 0px', opacity: 1 }
        ], { duration: 320, easing: 'cubic-bezier(.2,.85,.25,1)' });
      });
    });
  }).observe(wings, { childList: true });
  // Animate only the red center. The ring and hit target stay still.
  function addLiveEye(button) {
    const eye = document.createElement('span');
    eye.className = 'live-eye';
    eye.setAttribute('aria-hidden', 'true');
    button.append(eye);
    const lid = document.createElement('span');
    lid.className = 'live-lid';
    lid.setAttribute('aria-hidden', 'true');
    button.append(lid);
  }
  function pressFeedback(button) {
    if (!button) return;
    // Touch browsers can defer :active until release on a scrollable page.
    const clearPress = () => button.classList.remove('is-pressing');
    button.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0) button.classList.add('is-pressing');
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) {
      button.addEventListener(type, clearPress);
    }
    window.addEventListener('blur', clearPress);
  }
  const orbit = $('.project-orbit');
  if (orbit && $('.world-globe')) {
    const search = $('.search-circle');
    if (search) search.innerHTML = '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><circle cx="19" cy="13" r="9"/><path d="M12.6 19.4 4 28"/></svg>';
    const live = document.createElement('a');
    live.href = 'https://1age.live/';
    live.className = 'age-live';
    live.setAttribute('aria-label', '1AGE Live');
    live.title = '1AGE Live';
    document.body.append(live);
    addLiveEye(live);
    pressFeedback(live);
    pressFeedback(search);
    pressFeedback($('.brand'));

    const platform = document.body.dataset.helpPlatform;
    const help = document.createElement('a');
    if (['1age','gold','mom'].includes(platform)) {
      const url = new URL('https://1age.help/');
      url.searchParams.set('platform', platform);
      help.href = url.href;
      help.referrerPolicy = 'no-referrer';
      help.className = 'age-help';
      help.setAttribute('aria-label','1AGE Help');
      help.textContent = '?';
      document.body.append(help);
      const sizeHelp = () => help.style.setProperty('--size', live.offsetWidth + 'px');
      new ResizeObserver(sizeHelp).observe(live);
      sizeHelp();
    }

    // Follow the measured control, including safe areas and landscape layout.
    function place() {
      if (!search || live.inert) return;
      const r = search.getBoundingClientRect();
      if (r.width > 0) {
        live.style.width = live.style.height = r.width + 'px';
        live.style.left = r.left + 'px';
        live.style.top = (r.bottom + Math.max(9,r.width*.23)) + 'px';
      }
    }
    function visibility() {
      const hide = Boolean(!orbit.hidden || $('dialog[open]') ||
        $('#ring button[aria-current="true"]:not(:first-child)') ||
        document.body.matches('.search-open,.results-open,.information-open') ||
        ($('.header-wings:not([hidden])') && !search));
      live.inert = hide;
      // Search can move without resizing. Re-anchor before the first visible frame.
      if (!hide) place();
      live.tabIndex = hide ? -1 : 0;
      live.setAttribute('aria-hidden',String(hide));
      help.inert = hide;
      help.setAttribute('aria-hidden',String(hide));
    }
    const observer = new MutationObserver(visibility);
    for (const node of [orbit,document.body,$('.header-wings')]) {
      if(node) observer.observe(node,{attributes:true,attributeFilter:['hidden','class']});
    }
    if ($('#ring')) observer.observe(orbit,{subtree:true,attributes:true,attributeFilter:['hidden','class','aria-current']});
    for (const dialog of document.querySelectorAll('dialog')) {
      observer.observe(dialog,{attributes:true,attributeFilter:['open']});
    }
    visibility();
    if(search){
      const resize = new ResizeObserver(place);
      resize.observe(search);
      resize.observe(document.documentElement);
      for(const type of ['resize','pageshow','1age-layout-change','load'])addEventListener(type,()=>requestAnimationFrame(place));
    }
  }
  let sky = $('.starfield');
  if(!sky && $('#ring')){
    sky=document.createElement('div');
    sky.className='starfield';
    document.body.prepend(sky);
  }
  if (!sky) return;
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  sky.replaceChildren(canvas);
  sky.setAttribute('aria-hidden','true');
  let w,h,time=0,last=0,frame=0,stars=[];
  const rand=Math.random;
  function size(){
    w=innerWidth;h=innerHeight;
    const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(2400000/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    stars=Array.from({length:Math.min(340,Math.max(95,Math.floor(w*h/4900)))},(_,i)=>{
      const depth=[.24,.52,1][i%3];
      return {x:rand()*w,y:rand()*h,depth,r:.32+depth*(.35+rand()*.5),
        phase:rand()*Math.PI*2,rate:.42+rand()*.92,light:.33+rand()*.55};
    });
    draw();
  }
  function draw(){
    ctx.clearRect(0,0,w,h);ctx.fillStyle='white';
    for (const s of stars) {
      const x=(s.x+time*s.depth*2.1)%w;
      const y=(s.y+time*s.depth*.72)%h;
      ctx.globalAlpha=s.light*(.8+.2*Math.sin(s.phase+time*s.rate))*
        Math.min(1,x/10,y/10,(w-x)/10,(h-y)/10);
      ctx.beginPath();ctx.arc(x,y,s.r,0,Math.PI*2);ctx.fill();
    }
  }
  function tick(now){
    if(now-last>=50){
      if(last) time+=Math.min(150,now-last)/1000;
      last=now;draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function resume(){
    cancelAnimationFrame(frame);last=0;
    if(!motion.matches&&!document.hidden&&!$('dialog[open]')&&sky.getClientRects().length)
      frame=requestAnimationFrame(tick);
  }
  addEventListener('resize',()=>{size();resume()});
  document.addEventListener('visibilitychange',resume);
  motion.addEventListener('change',resume);
  const pause=new MutationObserver(resume);
  pause.observe(document.body,{attributes:true,attributeFilter:['class']});
  document.querySelectorAll('dialog').forEach(d=>pause.observe(d,{attributes:true,attributeFilter:['open']}));
  size();resume();
}, {once:true});
