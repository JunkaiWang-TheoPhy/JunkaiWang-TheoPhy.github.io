const form=document.querySelector('form'), {q,topic,kind,year}=form.elements;
const cards=[...document.querySelectorAll('article')];
const subjects=document.querySelector('#subjects'), more=document.querySelector('#more'), clear=document.querySelector('#clear');
const params=new URLSearchParams(location.search);
let field=params.get('field')||'', limit=16;
const fields=['','Artificial intelligence','Theoretical physics','Research practice'];
if(!fields.includes(field))field='';
function options(){
 topic.length=1;
 const topics=cards.filter(c=>!field||c.dataset.field===field).map(c=>c.dataset.topic);
 for(const t of [...new Set(topics)].sort())topic.add(new Option(t));
}
for(const f of fields){
 const button=document.createElement('button');
 button.type='button';
 button.textContent=f||'All subjects';
 button.onclick=()=>{field=f;options();refresh()};
 subjects.append(button);
}
const dateOf=c=>c.querySelector('time').textContent.slice(0,4);
for(const y of new Set(cards.map(dateOf)))year.add(new Option(y));
options();
for(const el of [q,topic,year,kind]){
 el.value=params.get(el.name)||'';
 if(el.selectedIndex===-1)el.selectedIndex=0;
}
function refresh(append=false){
 if(!append)limit=16;
 [...subjects.children].forEach((b,i)=>b.setAttribute('aria-pressed',fields[i]===field));
 const words=q.value.toLowerCase().trim().split(/\s+/);
 let count=0;
 for(const card of cards){
  const d=card.dataset;
  const match=(!field||d.field===field)&&(!topic.value||d.topic===topic.value)&&(!year.value||dateOf(card)===year.value)
   &&(!kind.value||(kind.value==='local'?!d.kind.startsWith('Zhihu'):kind.value===d.kind))
   &&words.every(w=>card.textContent.toLowerCase().includes(w));
  card.hidden=!match||++count>limit;
 }
 more.hidden=count<=limit;
 document.querySelector('output').textContent=count?Math.min(limit,count)+' of '+count+' entries':'No matches. Try a broader topic.';
 const url=new URL(location.href);
 for(const [key,val] of Object.entries({field,q:q.value,topic:topic.value,kind:kind.value,year:year.value})){
  if(val)url.searchParams.set(key,val);else url.searchParams.delete(key);
 }
 clear.hidden=!url.search;
 history.replaceState(null,'',url);
}
form.hidden=false;
form.oninput=()=>refresh();
form.onsubmit=e=>e.preventDefault();
clear.onclick=()=>{field='';form.reset();options();refresh()};
more.onclick=()=>{limit+=16;refresh(true)};
refresh();
