const form=document.querySelector('form'), {q,edition,year}=form.elements;
const cards=[...document.querySelectorAll('#entries article')];
const byId=id=>document.getElementById(id);
const subjects=byId('subjects'),more=byId('more'),clear=byId('clear');
const params=new URLSearchParams(location.search);
const groups=['Artificial intelligence','Gravity & spacetime','Fields & particles','Quantum & many-body','Classical physics','Mathematics','Research practice'];
const shelves=byId('shelves');
const buttons=[...shelves.querySelectorAll('button')];
let section=buttons.find(b=>b.dataset.section===params.get('section'))?.dataset.section||'';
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
// Old links targeted the original format, before editions had their own filter.
const oldKind=params.get('kind');
let legacy=cards.some(c=>c.dataset.kind===oldKind)?oldKind:'';
const inSection=c=>!section||c.dataset.section===section;
let limit=history.state?.limit||batch, matches=[];
const dateOf=c=>c.querySelector('time').textContent.slice(0,4);
for(const y of new Set(cards.map(dateOf)))year.add(new Option(y));
for(const el of [q,year,edition]){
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
  total.textContent=cards.filter(inSection).length;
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
  if(f && f!==field && !cards.some(c=>inSection(c)&&belongs(c,f)))continue;
  filterButton(f||'All subjects',f);
  if(f&&field===f){
   const ts=[...topics].filter(([t,g])=>g===f).map(([t])=>t).sort();
   for(const t of ts)if(t===topic||cards.some(c=>inSection(c)&&tags(c).includes(t)))filterButton(t,t,true);
  }
 }
}
function show(){
 matches.slice(0,limit).forEach(c=>c.hidden=false);
 more.hidden=limit>=matches.length;
 byId('end').hidden=!more.hidden||!matches.length;
 document.querySelector('output').textContent=matches.length?
   matches.length+(matches.length===1?' piece':' pieces')+(legacy?' · '+legacy:''):'No matches. Try a broader search.';
 history.replaceState({limit},'',location.href);
}
function refresh(initial=false){
 if(!initial)limit=batch;
 for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.section===section));
 const words=q.value.trim().toLowerCase().split(/\s+/);
 matches=cards.filter(c=>{
  c.hidden=true;
  return inSection(c)&&(!legacy||legacy===c.dataset.kind)&&(topic?tags(c).includes(topic):belongs(c,field))&&(!year.value||dateOf(c)===year.value)
   &&(!edition.value||edition.value===c.dataset.edition)
   &&words.every(w=>(c.textContent+' '+c.dataset.tags+' '+c.dataset.field).toLowerCase().includes(w));
 });
 const url=new URL(location.href);
 for(const [key,val] of Object.entries({section,field,topic,q:q.value,kind:legacy,edition:edition.value,year:year.value})){
  if(val)url.searchParams.set(key,val);else url.searchParams.delete(key);
 }
 clear.hidden=!(field||topic||q.value||edition.value||legacy||year.value||section);
 history.replaceState({limit},'',url);
 menu();show();
}
for(const button of buttons){
 button.onclick=()=>{
  section=button.dataset.section;
  legacy='';
  if(field&&!cards.some(c=>inSection(c)&&(topic?tags(c).includes(topic):belongs(c,field))))field=topic='';
  refresh();
 };
}
shelves.hidden=false;
form.hidden=false;
form.oninput=e=>{if(e.target===edition)legacy='';refresh()};
form.onsubmit=e=>e.preventDefault();
clear.onclick=()=>{field=topic=section=legacy='';form.reset();refresh()};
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
