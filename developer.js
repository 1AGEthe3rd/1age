// Canonical homepage module. Also served locally by Gold under its self-only CSP.
document.addEventListener('DOMContentLoaded', () => {
  const globe = document.querySelector('.world-globe');
  const live = document.querySelector('.age-live');
  if (!globe || !live) return;
  const central = /^(www\.)?1age\.dev$/.test(location.hostname);
  const gold = document.body.dataset.devContext === 'gold';
  const scope = gold ? 'Gold' : central ? 'Central' : 'Ecosystem';
  const types = gold ? ['Collectible viewer', 'Vault display', 'Market chart'] :
    ['Application', 'Game', '3D environment', 'Integration'];
  const host = document.createElement('div');
  host.id = 'age-developer';
  document.body.append(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <button id="toggle" aria-label="Developer Mode" aria-pressed="false" aria-controls="workspace">
      <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 10-6 6 6 6m14-12 6 6-6 6M19 6l-6 20"/></svg>
    </button>
    <dialog aria-labelledby="question">
      <small>1AGE DEV</small>
      <h2 id="question">Do you want to enter developer mode?</h2>
      <div class="row"><button id="no" autofocus>No</button><button id="yes" class="primary">Yes</button></div>
    </dialog>
    <div id="dock" hidden><button id="docs">Docs</button><button id="restore">Builder</button></div>
    <section id="workspace" hidden aria-label="Developer workspace">
      <div class="row"><small>1AGE DEV &nbsp; / &nbsp; ${scope}</small><button id="min" aria-label="Minimize developer tools">−</button></div>
      <h2>Build within 1AGE.</h2>
      <nav aria-label="Developer tools"></nav>
      <article aria-live="polite"></article>
    </section>`;
  const $ = s => root.querySelector(s);
  const toggle = $('#toggle'), panel = $('#workspace'), ask = $('dialog'), article = $('article');
  const style = document.createElement('style');
  style.textContent = `
    :host{--blue:#2468ff;position:fixed;inset:0;pointer-events:none;z-index:56;color:white;font:15px/1.45 system-ui,sans-serif;text-align:left}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    button,dialog,section{pointer-events:auto}
    button,input,select,textarea{font:inherit;color:inherit;background:#050a10;border:1px solid #29405a;border-radius:10px;padding:9px 13px}
    button{cursor:pointer;font-weight:600}
    button:hover,a,small,output{color:white}button:hover{border-color:var(--blue)}
    :focus-visible{outline:2px solid white;outline-offset:2px}
    #toggle{position:absolute;left:var(--x);top:var(--y);width:var(--d);height:var(--d);transform:translateX(-50%);padding:0;border:2px solid var(--blue);border-radius:50%;color:var(--blue);background:black;display:grid;place-items:center;transition:background .18s,color .18s,opacity .2s}
    #toggle svg{width:62%}
    #toggle:is(:active,[aria-pressed=true]),.primary,nav button[aria-current=true]{background:var(--blue);color:white;border-color:var(--blue)}
    #dock button{position:absolute;top:var(--y);height:var(--d);color:white;border-color:var(--blue);border-radius:32px;min-width:82px}
    #restore{left:calc(var(--x) + var(--d)*.5 + 12px)}
    #docs{right:calc(100% - var(--x) + var(--d)*.5 + 12px)}
    @media(prefers-reduced-motion:no-preference){#dock button{animation:reveal .34s ease-out}}
    section,dialog{background:rgba(3,9,16,.97);border:1px solid #315776;border-radius:20px;color:white;padding:clamp(14px,3vw,24px);box-shadow:0 18px 64px #0009}
    dialog{width:min(360px,90vw)}
    dialog::backdrop{background:#0009}
    section{position:absolute;left:50%;translate:-50% 0;bottom:calc(100% - var(--y) + 12px);width:min(480px,94vw);max-height:calc(var(--y) - 26px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
    @media(min-width:1100px){section{left:2vw;translate:0 -50%;top:50%;bottom:auto;width:min(390px,31vw);max-height:75dvh}}
    @media(prefers-reduced-motion:no-preference){section,dialog[open]{animation:reveal .38s cubic-bezier(.2,.8,.2,1)}}
    @keyframes reveal{from{opacity:0;transform:translateY(22px) scale(.96)}}
    .row{display:flex;align-items:center;justify-content:space-between;gap:10px}
    small{font:bold 12px monospace;letter-spacing:.1em;text-transform:uppercase}
    h2{font-size:clamp(21px,4vw,28px);letter-spacing:-.04em;line-height:1.15;margin:10px 0 18px}
    h3{margin:0 0 10px}p{margin:8px 0;color:#d0dfec}
    nav{display:flex;flex-wrap:wrap;gap:6px}
    nav button{font-size:13px;padding:7px 9px}
    article{margin-top:16px;border-top:1px solid #23384b;padding-top:14px}
    input,select,textarea{display:block;width:100%;font-size:16px;margin:5px 0 12px}
    textarea{font:14px/1.5 monospace;resize:vertical}
    output{display:block;margin-top:10px}
    #min{padding:3px 11px;font-size:20px}
  `;
  root.append(style);
  const sections = ['Projects','Builder','Documentation','GitHub','API and SDK','Sandbox','Console','Developer Settings'];
  let active = false, minimized = false, draft = '', name = '', type = types[0];
  function render(section) {
    for (const b of $('nav').children) b.setAttribute('aria-current',String(b.textContent===section));
    article.innerHTML = '<h3></h3>';
    $('h3').textContent = section;
    const add = (tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      article.append(el);
      return el;
    };
    const note = text => add('p',text);
    const action = (label,fn) => { add('button',label).onclick = fn; };
    const link = (text,url) => { const a=add('a',text); a.href=url; a.target='_blank'; a.rel='noopener noreferrer'; };
    switch (section) {
      case 'Documentation':
        note(gold ? 'Design a read-only Gold viewer. Use sample items and label all previews as demonstrations. No wallet or funds are connected.' :
          'Start in Builder. Name your project, choose a type, then create a test manifest. Open Sandbox to check the JSON before downloading it.');
        note('Drafts stay in this tab until reload. Never include credentials or private keys.');
        action('Open Builder',()=>render('Builder'));
        break;
      case 'Builder': {
        const input=add('input','');
        input.placeholder='Project name';
        input.setAttribute('aria-label','Project name');
        input.maxLength=64;
        input.value=name;
        input.oninput=()=>name=input.value;
        const select=add('select','');
        select.setAttribute('aria-label','Project type');
        for (const t of types) select.add(new Option(t,t));
        select.value=type;
        select.onchange=()=>type=select.value;
        action('Create test manifest',()=>{
          if (!name.trim()) { input.focus(); return; }
          draft=JSON.stringify({name:name.trim(),type,scope,environment:'sandbox'},null,2);
          render('Sandbox');
        });
        break;
      }
      case 'Projects':
        note(draft ? 'One local draft in this tab.' : 'No drafts yet. Start a project in Builder.');
        action(draft?'View draft':'New draft',()=>render(draft?'Sandbox':'Builder'));
        note('Shared projects · Building in Progress');
        break;
      case 'Sandbox': {
        note('Check a local manifest. No code runs or uploads.');
        const area=add('textarea',draft);
        area.rows=6;
        area.maxLength=2048;
        area.setAttribute('aria-label','Test manifest');
        action('Validate',()=>{
          try {
            const m=JSON.parse(area.value);
            if (!m || typeof m.name!=='string'||!m.name.trim()||m.name.length>64||m.scope!==scope||
                !types.includes(m.type)||m.environment!=='sandbox'||Object.keys(m).length!==4) throw Error();
            draft=area.value;
            result.textContent='Valid sandbox manifest.';
            download.href='data:application/json;charset=utf-8,'+encodeURIComponent(draft);
            download.hidden=false;
          } catch { result.textContent='Invalid manifest. Use Builder to generate the required fields.'; }
        });
        const result=add('output','');
        const download=add('a','Download JSON');
        download.download='1age-sandbox.json';
        download.hidden=true;
        area.oninput=()=>{draft=area.value;result.textContent='';download.hidden=true;};
        break;
      }
      case 'GitHub':
        link('Browse public 1AGE projects ↗','https://github.com/1AGEthe3rd');
        note('Repository connections · Building in Progress');
        break;
      case 'Developer Settings':
        note('Public access. Developer Mode grants no account or project permissions.');
        link('Open 1AGE Page ↗','https://1age.page/');
        note('Developer roles · Building in Progress');
        break;
      default:
        note('Building in Progress');
        note(section==='Console'?'Command execution is unavailable.':'No developer tokens or production endpoints are available.');
    }
    panel.scrollTop=0;
  }
  for (const section of sections) {
    const b=document.createElement('button');
    b.textContent=section;
    b.onclick=()=>render(section);
    $('nav').append(b);
  }
  render('Documentation');
  const scene = globe.closest('.world-scene');
  const help = document.querySelector('.age-help');
  let shift = 0;
  function layout(){
    const hidden=live.inert || globe.classList.contains('enlarged');
    host.hidden=hidden;
    if(hidden) {
      scene.style.removeProperty('translate');
      globe.style.removeProperty('--help-clearance');
      shift=0;
      return;
    }
    const d=live.offsetWidth;
    // Keep both controls below the globe on short screens without resizing the open dial.
    if (help) globe.style.setProperty('--help-clearance', Math.max(1,help.offsetTop-d-30)+'px');
    const r=globe.getBoundingClientRect();
    const upper=r.top-shift-live.offsetTop-live.offsetHeight;
    const lower=r.bottom-shift;
    const limit=(help ? help.offsetTop-10 : innerHeight-8)-d;
    // In landscape Live sits beside the globe. Reserve a vertical tap gap below it.
    shift=Math.min(0,limit-lower-10,(limit-lower-upper)/2);
    scene.style.translate=shift ? '0 '+shift+'px' : '';
    const top=lower+shift+Math.max(10,upper+shift);
    host.style.setProperty('--x',r.left+r.width/2+'px');
    host.style.setProperty('--d',d+'px');
    host.style.setProperty('--y',top+'px');
    panel.hidden=!active||minimized;
    $('#dock').hidden=!active||!minimized;
  }
  function mode(on){
    active=on;
    minimized=innerWidth<1100;
    document.body.classList.toggle('dev-active',on);
    toggle.setAttribute('aria-pressed',String(on));
    layout();
  }
  toggle.onclick=()=>active?mode(false):ask.showModal();
  $('#yes').onclick=()=>{ask.close();mode(true);};
  $('#no').onclick=()=>ask.close();
  $('#min').onclick=()=>{minimized=true;layout();$('#restore').focus();};
  function expand(section) {
    minimized=false;
    render(section);
    layout();
    $('#min').focus({preventScroll:true});
  }
  $('#restore').onclick=()=>expand('Builder');
  $('#docs').onclick=()=>expand('Documentation');
  host.addEventListener('keydown',e=>e.stopPropagation());
  const resize=new ResizeObserver(layout);
  for(const node of [globe,live,document.documentElement])resize.observe(node);
  if (help) resize.observe(help);
  const watch=new MutationObserver(layout);
  for(const node of [live,globe])watch.observe(node,{attributes:true,attributeFilter:['aria-hidden','class','style']});
  for(const event of ['pageshow','resize','1age-layout-change']) window.addEventListener(event,()=>requestAnimationFrame(layout));
  mode(central);
});
