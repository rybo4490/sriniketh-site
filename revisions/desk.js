'use strict';
const $=id=>document.getElementById(id), frame=document.querySelector('iframe');
const endpoint='https://revisions-mdcitkkqpa-uc.a.run.app/api';
const code=new URLSearchParams(location.hash.slice(1)).get('activate');
let token=sessionStorage.getItem('revisionSession'), roster;
if(code){
 history.replaceState(null,'',location.pathname);
 sessionStorage.removeItem('revisionSession');token=null;
 $('heading').textContent='Set your password';
 $('passwordLabel').firstElementChild.textContent='New password';
 $('password').autocomplete='new-password';$('password').minLength=12;
 $('hint').textContent='Use your invited email address and a new password of at least 12 characters. This link works once.';
 $('enter').textContent='Set password and sign in';
}
function warn(text){$('warning').textContent=text;$('warning').hidden=false}
function sync(ok){$('online').textContent=ok?'':'Reconnecting…'}
function clearSession(){
 sessionStorage.removeItem('revisionSession');token=null;window.initial=null;
 frame.remove();location.replace(location.pathname);
}
async function api(payload){
 const headers={'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(payload),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(payload.op==='watch'?75000:45000)});
 if(!res.ok){
  if(token&&res.status===401)clearSession();
  throw Object.assign(Error('Request failed'),{status:res.status});
 }
 return res.json();
}
function reason(e){
 if(e.status===429)return 'Too many attempts. Please wait ten minutes and try again.';
 if(e.status===401)return code?'Check your invited email or ask for a fresh setup link.':'Check your email address and password.';
 if(e.status===400)return 'Check the details. For new accounts, use a unique email and select at least one paper.';
 if(e.status===403)return 'This account does not have permission for that action.';
 return 'The checklist server is unavailable. Please try again shortly.';
}
async function openBoard(){
 const data=await api({op:'load'});
 window.initial=data;
 $('user').textContent=data.name;$('manage').hidden=!data.owner;
 document.body.classList.add('active');$('tools').hidden=false;
 frame.srcdoc=data.board;frame.hidden=false;
}
$('login').onsubmit=async e=>{
 e.preventDefault();$('notice').textContent='';$('enter').disabled=true;
 try{
  const v=await api({op:code?'activate':'signin',email:$('email').value.trim(),password:$('password').value,code});
  $('password').value='';token=v.token;sessionStorage.setItem('revisionSession',token);
  await openBoard();
 }catch(e){$('notice').textContent=token?'Signed in. Reload this page to reconnect.':reason(e)}
 finally{$('enter').disabled=false}
};
$('exit').onclick=async()=>{try{await api({op:'logout'})}finally{clearSession()}};
window.addEventListener('pageshow',ev=>{if(ev.persisted)location.reload()});
const modal=document.querySelector('dialog');
function option(label,id){$('person').add(new Option(label,id))}
function selected(){return roster.users.find(u=>u.uid===$('person').value)}
function checkboxes(){
 const u=selected();
 $('message').textContent='';$('share').hidden=true;$('link').value='';
 $('display').disabled=$('address').disabled=$('add').hidden=!!u;
 $('generate').hidden=!u||!u.papers.length;
 $('generate').textContent=u?.active?'Create reset link':'Create setup link';
 $('save').textContent=u?'Save access':'Create account and link';
 $('choices').replaceChildren();
 for(const p of roster.papers){
  const label=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';box.value=p.id;box.checked=!!u?.papers.includes(p.id);
  label.append(box,p.title);$('choices').append(label);
 }
}
async function loadRoster(id){
 roster=await api({op:'roster'});$('person').replaceChildren();
 for(const u of roster.users)option(u.name+' · '+u.email,u.uid);
 option('Add a coauthor…','');
 if(id!==undefined)$('person').value=id;
 $('editor').reset();checkboxes();
}
$('manage').onclick=async()=>{try{await loadRoster();modal.showModal()}catch(e){warn(reason(e))}};
$('close').onclick=()=>modal.close();
modal.onclose=()=>{$('link').value='';$('share').hidden=true};
$('person').onchange=checkboxes;
async function update(op){
 const u=selected(),papers=Array.from($('choices').querySelectorAll('input:checked'),x=>x.value);
 if(op==='link'&&papers.slice().sort().join()!==u.papers.join()){$('message').textContent='Save your changes to paper access first.';return}
 if(op==='invite'&&!papers.length){$('message').textContent='Select a paper to share.';return}
 const email=$('address').value.trim().toLowerCase();
 $('save').disabled=$('generate').disabled=$('person').disabled=true;
 $('share').hidden=true;
 try{
  const r=await api({op,uid:u?.uid,name:$('display').value.trim(),email,papers});
  if(op==='invite'||op==='access'){
   await loadRoster(u?.uid);
   if(op==='invite'){$('person').value=roster.users.find(x=>x.email===email).uid;checkboxes()}
  }
  if(r.link){$('link').value=r.link;$('share').hidden=false;$('message').textContent='Link created for '+selected().name+'.';$('link').focus();$('link').select()}
  else $('message').textContent='Access saved. Reload the board to refresh the list of collaborators.';
 }catch(e){$('message').textContent=reason(e)}
 finally{$('save').disabled=$('generate').disabled=$('person').disabled=false}
}
$('editor').onsubmit=e=>{e.preventDefault();update(selected()?'access':'invite')};
$('generate').onclick=()=>update('link');
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);$('message').textContent='Copied for '+selected().name+'.'}catch{$('link').select();$('message').textContent='Copy the selected link.'}};
if(token)openBoard().catch(e=>{$('notice').textContent=reason(e)});
$('change').onclick=()=>{
 $('pwForm').reset();$('accountEmail').value=window.initial.email;
 $('pwNotice').textContent='';$('pw').showModal();
};
$('cancelPW').onclick=()=>$('pw').close();
$('pw').onclose=()=>$('pwForm').reset();
$('pwForm').onsubmit=async e=>{
 e.preventDefault();
 const current=$('current').value,password=$('newPW').value,notice=$('pwNotice');
 if(password!==$('confirmPW').value){notice.textContent='The new passwords do not match.';return}
 if(current===password){notice.textContent='Choose a different password.';return}
 $('submitPW').disabled=true;
 try{
  const r=await api({op:'password',current,password});
  token=r.token;sessionStorage.setItem('revisionSession',token);
  $('pwForm').reset();notice.textContent='Password changed. You can close this window.';
 }catch(e){notice.textContent=e.status===403?'The current password is incorrect.':reason(e)}
 finally{$('submitPW').disabled=false}
};
