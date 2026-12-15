const form=document.querySelector('form'), {q,kind,year}=form.elements;
const cards=[...document.querySelectorAll('#entries article')];
const byId=id=>document.getElementById(id);
const subjects=byId('subjects'),more=byId('more'),clear=byId('clear');
const params=new URLSearchParams(location.search);
const groups=['Artificial intelligence','Gravity & spacetime','Fields & particles','Quantum & many-body','Classical physics','Mathematics','Research practice'];
const topics=new Map();
for(const c of cards)topics.set(c.dataset.topic,c.dataset.field);
const tags=c=>c.dataset.tags.split('|');
const physics='Theoretical physics';
const belongs=(c,f)=>!f||tags(c).some(t=>topics.get(t)===f)||
 (f===physics&&tags(c).some(t=>groups.slice(1,5).includes(topics.get(t))));
let topic=params.get('topic')||'',field=params.get('field')||'';
if(!topics.has(topic))topic='';
if(topic)field=topics.get(topic);
if(!groups.includes(field)&&field!==physics)field='';
const batch=16;
let limit=history.state?.limit||batch, matches=[];
const dateOf=c=>c.querySelector('time').textContent.slice(0,4);
for(const y of new Set(cards.map(dateOf)))year.add(new Option(y));
for(const el of [q,year,kind]){
 el.value=params.get(el.name)||'';
 if(el.selectedIndex===-1)el.selectedIndex=0;
}
function filterButton(label,value,sub=false){
 const button=document.createElement('button');
 button.type='button';
 button.className=sub?'sub':'';
 button.dataset.filter=value;
 button.textContent=label;
 if(!value){
  const total=document.createElement('span');
  total.textContent=cards.length;
  button.append(total);
 }
 button.setAttribute('aria-pressed',sub?topic===value:field===value&&!topic);
 button.onclick=()=>{
  if(sub)topic=topic===value?'':value;
  else{field=value;topic=''}
  refresh();
  subjects.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  if(innerWidth<=900)byId('archive').scrollIntoView();
 };
 subjects.append(button);
}
function menu(){
 subjects.replaceChildren();
 for(const f of ['',groups[0],physics,...groups.slice(1)]){
  filterButton(f||'All subjects',f);
  if(f&&field===f){
   const ts=[...topics].filter(([t,g])=>g===f).map(([t])=>t).sort();
   for(const t of ts)filterButton(t,t,true);
  }
 }
}
function show(){
 matches.slice(0,limit).forEach(c=>c.hidden=false);
 more.hidden=limit>=matches.length;
 byId('end').hidden=!more.hidden||!matches.length;
 document.querySelector('output').textContent=matches.length?
   (matches.length===cards.length?'Archive':'Filtered results'):'No matches. Try a broader search.';
 history.replaceState({limit},'',location.href);
}
function refresh(initial=false){
 if(!initial)limit=batch;
 const words=q.value.trim().toLowerCase().split(/\s+/);
 matches=cards.filter(c=>{
  c.hidden=true;
  return (topic?tags(c).includes(topic):belongs(c,field))&&(!year.value||dateOf(c)===year.value)
   &&(!kind.value||kind.value===c.dataset.kind)
   &&words.every(w=>(c.textContent+' '+c.dataset.tags+' '+c.dataset.field).toLowerCase().includes(w));
 });
 const url=new URL(location.href);
 for(const [key,val] of Object.entries({field,topic,q:q.value,kind:kind.value,year:year.value})){
  if(val)url.searchParams.set(key,val);else url.searchParams.delete(key);
 }
 clear.hidden=!url.search;
 history.replaceState({limit},'',url);
 menu();show();
}
form.hidden=false;
form.oninput=()=>refresh();
form.onsubmit=e=>e.preventDefault();
clear.onclick=()=>{field=topic='';form.reset();refresh()};
more.onclick=()=>{if(!more.hidden){limit+=batch;show()}};
refresh(true);
// Only show the next batch when the visitor approaches the end.
function loadNearEnd(){
 if(!more.hidden && more.getBoundingClientRect().top <= innerHeight+420)more.click();
}
addEventListener('scroll',loadNearEnd,{passive:true});
addEventListener('resize',loadNearEnd);
addEventListener('pageshow',()=>{if(history.state?.limit>limit){limit=history.state.limit;show()}});

loadNearEnd();

const copyWeChat = byId('copy-wechat');
copyWeChat.addEventListener('click', async () => {
  const id = copyWeChat.previousElementSibling;
  try {
    await navigator.clipboard.writeText(id.textContent);
    copyWeChat.textContent = 'Copied';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(id);
    copyWeChat.textContent = 'Copy manually';
  }
  setTimeout(() => { copyWeChat.textContent = 'Copy'; }, 2200);
});
