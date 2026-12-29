const key=(a,b)=>[a,b].sort().join('|');
export function validatePairs(studies,pairs){
 const known=new Set(studies.map(x=>x.id));
 if(known.size!==studies.length||known.size<2)throw Error('研究标识重复或不足');
 const seen=new Set();
 for(const {a,b,question,insight} of pairs){
  if(!known.has(a)||!known.has(b)||a===b||seen.has(key(a,b))||!question?.trim()||!insight?.trim())throw Error('无效的对读组合 '+key(a,b));
  seen.add(key(a,b));
 }
 if(seen.size!==known.size*(known.size-1)/2)throw Error('对读组合不完整');
}
export function chooseStudies(ids,a,b,previous,changed){
 const first=ids.includes(a)?a:ids[0];
 const second=ids.includes(b)?b:ids.find(id=>id!==first);
 if(first!==second)return [first,second];
 const prior=previous?.find(id=>id!==first&&ids.includes(id))||ids.find(id=>id!==first);
 return changed==='b'?[prior,first]:[first,prior];
}
export function mountComparison(root){
 const view=root.querySelector('#compare'),form=view.querySelector('form'),{a,b}=form.elements;
 const list=root.querySelector('#all-papers'),compare=root.querySelector('#all-pairs');
 const records=new Map([...list.querySelectorAll('[data-trial]')].map(el=>[el.dataset.trial,el]));
 const ids=[...records.keys()],insights=new Map([...compare.querySelectorAll('[data-first]')].map(el=>[key(el.dataset.first,el.dataset.second),el]));
 const address=(left,right)=>{
  const url=new URL(location.href);
  url.searchParams.set('a',left);
  url.searchParams.set('b',right);
  url.hash='compare';
  return url.href;
 };
 let previous;
 function show(state){
  previous=state;
  [a.value,b.value]=state;
  const pair=insights.get(key(...state));
  view.querySelector('[data-inquiry]').textContent=pair.querySelector('h3').textContent;
  view.querySelector('[data-insight]').textContent=pair.querySelector('p').textContent;
  for(const row of view.querySelectorAll('[data-dimension]')){
   const kind=row.dataset.dimension;
   for(const [i,id] of state.entries()){
    const content=records.get(id).querySelector('[data-piece="'+kind+'"]').cloneNode(true);
    const caption=document.createElement('span');
    caption.className='which-study';
    caption.textContent=form.elements[i].selectedOptions[0].textContent;
    row.children[i+1].replaceChildren(caption,content);
   }
  }
  view.querySelector('[data-permalink]').href=address(...state);
  for(const el of root.querySelectorAll('[data-preset]')){
   const [x,y]=el.dataset.preset.split('-');
   if(key(x,y)===key(...state))el.setAttribute('aria-current','true');
   else el.removeAttribute('aria-current');
  }
 }
 const restore=()=>{
  const params=new URLSearchParams(location.search);
  show(chooseStudies(ids,params.get('a'),params.get('b')));
 };
 form.addEventListener('change',ev=>{
  const next=chooseStudies(ids,a.value,b.value,previous,ev.target.name);
  history.pushState(null,'',address(...next));show(next);
 });
 form.addEventListener('submit',e=>e.preventDefault());
 root.addEventListener('click',event=>{
  const el=event.target.closest('[data-preset], #all-pairs h3 a');
  if(!el||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
  event.preventDefault();
  history.pushState(null,'',el.href);
  restore();
  view.scrollIntoView({block:'start'});
  if(!event.detail)a.focus({preventScroll:true});
 });
 window.addEventListener('popstate',restore);
 window.addEventListener('pageshow',restore);
 restore();
 list.open=location.hash==='#all-papers';
 compare.open=location.hash==='#all-pairs';
 view.hidden=false;
 if(location.hash==='#compare')requestAnimationFrame(()=>view.scrollIntoView({block:'start'}));
}
if(typeof document!=='undefined'){
 const root=document.querySelector('.compare-page');
 if(root)mountComparison(root);
}
