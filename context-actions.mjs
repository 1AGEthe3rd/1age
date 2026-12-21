// Host contract: keep the normal href, set data-held during a long press,
// and use an async items function returning {label,href} or {label,action}.
export function contextualActions(anchor,items){
 const panel=document.createElement('nav');
 panel.hidden=true;
 panel.setAttribute('aria-label',anchor.textContent.trim()+' shortcuts');
 document.body.append(panel);
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let start,timer,epoch=0;
 anchor.setAttribute('aria-expanded','false');
 anchor.setAttribute('aria-keyshortcuts','ArrowDown');
 anchor.title='Hold or press ↓ for shortcuts';
 anchor.style.webkitTouchCallout='none';
 function animate(node,reverse,index){
  const a=anchor.getBoundingClientRect(),b=node.getBoundingClientRect();
  if(motion.matches)return Promise.resolve();
  const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2;
  return node.animate([{transform:'translate('+x+'px,'+y+'px) scale(.18)',opacity:0},{transform:'none',opacity:1}],
   {duration:reverse?130:200,delay:reverse?0:index*25,easing:'ease-out',direction:reverse?'reverse':'normal',fill:'both'}).finished.catch(()=>{});
 }
 function stop(){clearTimeout(timer);start=null;}
 async function close(){
  stop();const last=++epoch;
  if(panel.hidden)return;
  panel.inert=true;
  anchor.setAttribute('aria-expanded','false');
  await Promise.all([...panel.children].map((node,i)=>animate(node,true,i)));
  if(last===epoch){panel.hidden=true;panel.style.display='none';panel.replaceChildren();}
 }
 async function open(){
  stop();
  const now=++epoch;
  anchor.dataset.held='true';
  anchor.setAttribute('aria-expanded','true');
  const list=await items();
  if(epoch!==now)return;
  const a=anchor.getBoundingClientRect(),x=a.x+a.width/2,y=a.y+a.height/2;
  const wide=innerWidth>=660 && !(anchor.matches('.project-planet[data-slot="7"]') && innerHeight<54*list.length+20);
  const width=wide?184:Math.min(340,innerWidth-20);
  const h=54*(wide?list.length:Math.ceil(list.length/2));
  const left=wide?(x>innerWidth/2?innerWidth-width-12:12):(innerWidth-width)/2;
  const top=wide?Math.max(10,Math.min(innerHeight-h-10,y-h/2)):(y>innerHeight/2?10:innerHeight-h-10);
  panel.style.cssText='display:grid;position:fixed;gap:7px;z-index:2147483640;grid-template-columns:repeat('+(wide?1:2)+',minmax(0,1fr));left:'+left+'px;top:'+Math.max(8,top)+'px;width:'+width+'px';
  panel.replaceChildren();
  panel.hidden=panel.inert=false;
  for(const item of list){
   const button=document.createElement(item.href?'a':'button');
   if(item.href)button.href=item.href;
   button.textContent=item.label;
   button.style.cssText='color:#1bfd9c;background:black;border-radius:30px;border:1px solid #1bfd9c;min-height:46px;box-shadow:0 0 12px #1bfd9c38;padding:11px 8px;text-decoration:none;text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:600 14px system-ui;cursor:pointer';
   button.onclick=()=>{item.action?.();close();};
   panel.append(button);
  }
  [...panel.children].forEach((node,i)=>animate(node,false,i));
  panel.firstChild.focus({preventScroll:true});
 }
 anchor.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  delete anchor.dataset.held;start=e;timer=setTimeout(open,490);
 });
 document.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>7)stop();},true);
 for(const name of ['pointerup','pointercancel'])document.addEventListener(name,stop,true);
 anchor.addEventListener('contextmenu',e=>e.preventDefault());
 anchor.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();open();}
  if(e.key==='Enter')delete anchor.dataset.held;
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){close();anchor.focus();}});
 document.addEventListener('pointerdown',e=>{if(!panel.contains(e.target))close();},true);
 window.addEventListener('resize',close);
 window.addEventListener('pagehide',close);
 return close;
}
