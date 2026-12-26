// The two conditional reporting rates are fixed to Poldrack (2006), Table 1.
export const corpusPrior=869/(869+2353);
export function reverseInference(p) {
  if(!Number.isFinite(p)||p<0||p>1)throw RangeError("先验必须在 0 与 1 之间");
  const lang=p*166/869, other=(1-p)*199/2353;
  return {lang,other,posterior:lang/(lang+other)};
}
export const gaps=[
  {ri:7, recall:1, recognition:1, fit:3, options:[0,1,2,7,21,105]},
  {ri:35, options:[0, 1, 4, 7, 11, 21, 105], recall:11, recognition:7, fit:8},
  {ri:70, options:[0, 1, 7, 14, 21, 105], recall:21, recognition:7, fit:12},
  {ri:350, options:[0, 1, 7, 21, 35, 70, 105], recall:21, recognition:21, fit:27}
];
const pct=value=>(value*100).toFixed(1)+'%';
export function mountPrior(root) {
  const slider=root.querySelector('[data-prior]');
  const buttons=root.querySelectorAll('[data-prior-value]');
  const set=(p)=>{
    const {lang,other,posterior}=reverseInference(p);
    slider.value=String(p*100);
    slider.setAttribute('aria-valuetext',pct(p));
    for(const [k,num] of Object.entries({prior:p,post:posterior})) {
      root.querySelector('[data-'+k+'-score]').textContent=pct(num);
      root.querySelector('[data-'+k+'-ink]').style.width=pct(num);
    }
    root.querySelector('[data-expected]').textContent='假设有 1,000 个对比，预计报告激活的语言类约有 '+(lang*1000).toFixed(1)+' 个，其他类约有 '+(other*1000).toFixed(1)+' 个。两者合在一起，语言类占 '+pct(posterior)+'。';
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(Number(btn.dataset.priorValue)===p));
  };
  for(const btn of buttons)btn.onclick=()=>set(Number(btn.dataset.priorValue));
  slider.oninput=()=>set(slider.valueAsNumber/100);
  set(corpusPrior);
}

export function examIntervals(days,total=21) {
  if(!Number.isInteger(days)||!Number.isInteger(total)||days<1||days>=total)throw RangeError('请在初学和考试之间选一天');
  return {days,retention:total-days};
}
export function mountExam(root) {
  const input=root.querySelector('[data-exam-day]');
  let total=21;
  const deadlines=root.querySelectorAll('[data-deadline]');
  function render(){
    const {days,retention}=examIntervals(input.valueAsNumber,total);
    root.querySelector('[data-last-day]').textContent=total;
    for(const btn of deadlines)btn.setAttribute('aria-pressed',String(Number(btn.dataset.deadline)===total));
    root.querySelector('[data-review-day]').textContent=days;
    input.setAttribute('aria-valuetext','第 '+days+' 天复习');
    root.querySelector('[data-gap]').textContent=days;
    root.querySelector('[data-ri]').textContent=retention;
    root.querySelector('.exam-bar i').style.width=(100*days/total)+'%';
    const match=gaps.find(group=>group.ri===retention&&group.options.includes(days));
    root.querySelector('[data-horizon]').textContent='第 '+days+' 天复习，隔 '+retention+' 天考试。'+(match?'论文中也有这一组。':'论文里没有这一组。');
  }
  for(const btn of deadlines)btn.addEventListener('click',()=>{
    total=Number(btn.dataset.deadline);
    input.max=String(total-1);
    if(input.valueAsNumber>=total)input.value=input.max;
    render();
  });
  input.addEventListener('input',render);
  render();
}
