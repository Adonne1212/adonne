const decision=document.getElementById('decision');
const steps=Array.from(document.querySelectorAll('.case-body > section'));
const toc=Array.from(document.querySelectorAll('.case-layout nav li a'));

const drafts=document.querySelector('[data-drafts]');
const picker=drafts.querySelector('select');
const field=drafts.querySelector('textarea');
const copy=drafts.querySelector('[data-copy-note]');
const feedback=drafts.querySelector('[role="status"]');
const sample=document.querySelector('.case-end-note');
const key='adonne-guide-choice';
const radios=[...decision.querySelectorAll('input[name=help]')];
const notes=new Map();
function limited(){
  document.getElementById('draft-info').textContent='浏览器没有开放暂存。离开本页前，请复制要保留的便条。';
}
function remember(name,value){
  try{sessionStorage.setItem(name,value);}catch{limited();}
}
let active='';
function choose(choice){
  const radio=radios.find(r=>r.value===choice)||radios[0];
  radio.checked=true;
  picker.value=radio.value;
  if(active!==radio.value){
    active=radio.value;
    field.value=notes.get(active)||'';
    feedback.textContent='';
    sample.open=false;
  }
  for(const text of document.querySelectorAll('[data-choice],[data-recall]')){
    text.hidden=(text.dataset.choice||text.dataset.recall)!==active;
  }
  copy.disabled=!field.value.trim();
  remember(key,active);
}
function restore(){
  let choice=decision.querySelector('input:checked').value;
  try{
    choice=sessionStorage.getItem(key)||choice;
    for(const r of radios){
      const text=sessionStorage.getItem(key+'-'+r.value);
      if(text!==null)notes.set(r.value,text.slice(0,field.maxLength));
    }
  }catch{limited();}
  choose(choice);
}
decision.addEventListener('change',()=>choose(decision.querySelector('input:checked').value));
picker.addEventListener('change',()=>choose(picker.value));
field.addEventListener('input',()=>{
  notes.set(active,field.value);
  remember(key+'-'+active,field.value);
  copy.disabled=!field.value.trim();
  feedback.textContent='';
});
copy.addEventListener('click',async()=>{
  const choice=active,text=field.value;
  try{
    await navigator.clipboard.writeText(text);
    if(choice===active&&field.value===text)feedback.textContent='已复制';
  }catch{
    if(choice===active&&field.value===text){
      field.focus();field.select();
      feedback.textContent='已选中，请手动复制';
    }
  }
});
restore();
window.addEventListener('pageshow',event=>{if(event.persisted)restore();});
drafts.hidden=false;

const bills=document.querySelector('[data-bills]');
const response=bills.querySelector('[role="status"]');
bills.addEventListener('submit',event=>{
  event.preventDefault();
  const a=bills.elements.a.valueAsNumber,b=bills.elements.b.valueAsNumber;
  if(a===17&&b===7)response.textContent='两笔账都对。两家都付了 5 元打底，哪几个字让甲店多出了 10 页？';
  else if(a===8||b===8)response.textContent='租车时加的 1 是头一个小时。这里的 5 元分别买到了什么？在两张收据上找一找。';
  else if(a===7&&b===17)response.textContent='两个数都有来历。再核对一次，哪家店的 5 元用来付制版费？';
  else if(a===17)response.textContent='甲店算对了。乙店那 5 元只够制版，剩下的钱够印几页？';
  else if(b===7)response.textContent='乙店算对了。在甲店，7 元付的是超出的页数。前面还有几页？';
  else response.textContent='先从两张账单各减去 5 元，剩下的钱各够印几页？再看最先付的那笔钱。';
});
bills.addEventListener('input',()=>{response.textContent=''});
bills.hidden=false;

function highlight(){
  const level=Math.min(180,innerHeight/3);
  let index=0;
  for(let i=1;i<steps.length;i++)if(steps[i].getBoundingClientRect().top<=level)index=i;
  if(toc[index].hasAttribute('aria-current'))return;
  for(const a of toc)a.removeAttribute('aria-current');
  toc[index].setAttribute('aria-current','location');
}
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',highlight);
highlight();
