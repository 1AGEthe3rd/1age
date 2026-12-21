import {contextualActions} from './context-actions.mjs';
const page=document.querySelector('.project-planet[data-slot="0"]');
const plus=document.querySelector('.project-planet[data-app="plus"]');
const origin='https://1age.page';
const api='https://page-identity-api-staging.up.railway.app/api/plus/';
function metric(event){
 if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return;
 fetch(api+'metric',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
 headers:{'Content-Type':'application/json'},body:JSON.stringify({event,source:'home'})}).catch(()=>{});
}
metric('visit');
document.addEventListener('pointerup',e=>{
 if(document.elementFromPoint(e.clientX,e.clientY)?.closest('.project-planet')===plus)metric('plus_menu');
},true);
plus.addEventListener('keydown',e=>{if(e.key==='Enter')metric('plus_menu');});
let status,resolve,accountWindow,expires;
const account=origin+'/identity/plus.html?surface=page';
function openAccount(register){
 const url=account+'&from=menu'+(register?'&register=1':'');
 accountWindow=window.open(url,'_blank','popup,width=510,height=720');
 if(!accountWindow)location.assign(url);
}
const frame=document.createElement('iframe');
frame.hidden=true;
frame.title='Page sign-in status';
frame.referrerPolicy='no-referrer';
frame.src=origin+'/identity/plus.html?surface=home';
addEventListener('message',e=>{
 if(e.origin!==origin||e.data?.kind!=='plus-panel')return;
 if(accountWindow&&e.source===accountWindow&&e.data.confirmed===true){
  update(e.data);
  page.focus({preventScroll:true});return;
 }
 if(e.source!==frame.contentWindow)return;
 if(e.data.ready)frame.contentWindow.postMessage('init-plus',origin);
 if('handle'in e.data&&(!status?.handle||e.data.handle))update(e.data);
});
function update(data){
 status=data;resolve?.();
 clearTimeout(expires);
 expires=setTimeout(()=>{status=null;frame.remove();},120000);
 const nav=document.querySelector('nav[aria-label="Page shortcuts"]');
 if(nav&&!nav.hidden&&data.handle){
  nav.children[0].textContent='@'+data.handle;
  nav.children[1].textContent='Account';
  nav.children[4].textContent=data.active?'Plus · Active':'Plus · Inactive';
 }
}
function check(){
 if(!frame.isConnected)document.body.append(frame);
}
page.addEventListener('pointerdown',check);
page.addEventListener('focus',check);
window.addEventListener('pageshow',e=>{if(e.persisted){status=null;frame.remove();}});
contextualActions(page,async()=>{
 check();
 if(!status)await new Promise(done=>{resolve=done;setTimeout(done,400);});

 return [
  {label:status?.handle?'@'+status.handle:'Sign in',action:()=>status?.handle?location.assign(account):openAccount(false)},
  {label:status?.handle?'Account':'Register',action:()=>status?.handle?location.assign(account):openAccount(true)},
  {label:'Profile',href:'https://1age.world/?entry=page&utility=profile'},
  {label:'Character',href:'https://1age.world/?entry=page&utility=character'},
  {label:status?.active?'Plus · Active':status?.handle?'Plus · Inactive':'Manage Plus',href:plus.href,action:()=>metric('plus_menu')},
  {label:'Close',action:()=>page.focus()}
 ];
});

const exchange=document.querySelector('.project-planet[data-slot="7"]');
if(exchange)contextualActions(exchange,()=>['Swap','Convert','Trade','Collateral','Assets','Transactions'].map(label=>({
 label,href:'https://1age.exchange/application.html?tool='+label
})));
