const decision=document.getElementById('decision');
const steps=Array.from(document.querySelectorAll('.case-body > section'));
const toc=Array.from(document.querySelectorAll('.case-layout nav li a'));

function reflect(){
  const choice=decision.querySelector('input:checked').value;
  for(const text of document.querySelectorAll('[data-choice]'))text.hidden=text.dataset.choice!==choice;
}
const lastChoice='adonne-guide-choice';
try{
  if(location.hash==='#note'){
    const remembered=sessionStorage.getItem(lastChoice);
    const radio=[...decision.querySelectorAll('input')].find(input=>input.value===remembered);
    if(radio)radio.checked=true;
  }
}catch{}
function sync(){
  reflect();
  try{sessionStorage.setItem(lastChoice,decision.querySelector('input:checked').value);}catch{}
}
decision.addEventListener('change',sync);
window.addEventListener('pagehide',sync);
window.addEventListener('pageshow',reflect);
reflect();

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
