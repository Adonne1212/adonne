import {mountPolicy} from './tutor-panels.mjs?v=0.5.3';
import {mountLesson} from './lesson-rehearsal.mjs?v=0.5.3';
import {mountPrior,mountExam} from './evidence-figures.mjs?v=0.5.3';
// Two records, oldest on the left. The optional three earlier records are zeros.
export function recentSuccess(d, coldStart = false) {
  const weights = Array.from({length:coldStart ? 5 : 2}, (_,i)=>d**i);
  const total = weights.reduce((a,b)=>a+b, 0);
  return {weights: weights.reverse(), values: [1/total, d/total]};
}
const percent = v => (100*v).toFixed(1)+'%';
export function weightText(weights) {
  return weights.map(v=>String(+v.toFixed(4))).join(' + ');
}
function mount(root) {
  if(['small-tutor','hint-replay','assistant-checks'].includes(root.dataset.studyFigure))return mountPolicy(root);
  if(root.dataset.studyFigure==='lesson-rehearsal')return mountLesson(root);
  if(root.dataset.studyFigure==='brain-prior')return mountPrior(root);
  if(root.dataset.studyFigure==='fixed-exam')return mountExam(root);
  const key='adonne-fieldnotes-v1:'+location.pathname+':'+root.dataset.studyFigure;
  let state;
  try { state=JSON.parse(sessionStorage.getItem(key)); } catch {}
  function save(data){try {sessionStorage.setItem(key,JSON.stringify(data));} catch {}}
  if(root.dataset.studyFigure==="move-marker")return mountMarker(root,state,save);
  if(root.dataset.studyFigure==="ramp-test")return mountRamp(root,state,save);
  if(root.dataset.studyFigure==="screen-cue")return mountCue(root,state,save);
  const buttons=[...root.querySelectorAll('[data-fn-choice]')];
  const sections=[...root.querySelectorAll('[data-fn-panel]')];
  if(buttons.length){
    function show(i){
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      sections.forEach((p,j)=>p.hidden=i!==j);
    }
    const index = state?.index;
    show(Number.isInteger(index)&&index>=0&&index<sections.length?index:0);
    buttons.forEach((b,i)=>b.addEventListener('click',()=>{show(i);save({index:i});}));
    return;
  }
  const slider=root.querySelector('[type=range]'), init=root.querySelector('[type=checkbox]');
  if(!slider||!init)return;
  if(Number.isInteger(state?.t)&&state.t>=1&&state.t<=10)slider.value=state.t;
  init.checked=state?.zeros===true;
  function display(){
    const t = Number(slider.value);
    const {weights,values}=recentSuccess(t/10,init.checked);
    slider.setAttribute('aria-valuetext','保留 '+t*10+'%');
    root.querySelector('[data-fn-weight]').textContent=t*10+'%';
    root.querySelector('[data-fn-sum]').textContent=weightText(weights);
    root.querySelectorAll('[data-fn-bar]').forEach((el,i)=>{
      el.querySelector('b').textContent=percent(values[i]);
      el.querySelector('i').style.width=percent(values[i]);
    });
    root.querySelector('[data-fn-insight]').textContent=t===10
      ? '各题分量相同，调换对错顺序，比例不变。'
      : init.checked?'三个零只加在分母里。两人的比例一起降低，最近答对的小林仍然更高。':'小林答对的是最近一题。把滑块拖到 100%，两题就一样重了。';
    save({t,zeros:init.checked});
  }
  slider.addEventListener('input',display);
  init.addEventListener('change',display);
  display();
}
if(typeof document!=='undefined')document.querySelectorAll('[data-study-figure]').forEach(mount);

function mountCue(root,state,save){
  const get=s=>root.querySelector(s), buttons=[...root.querySelectorAll('[data-aid]')], picks=[...root.querySelectorAll('select')];
  const notes=['在心里记下你选的两个时刻。','记录仪开始走的时候，给定值已经变了吗？','圈出了输入改变和输出到达的时刻。现在还需要读出两个数，算出间隔。','0.5 − 0.2 = 0.3 秒。助教选了点，也替你做了减法。'];
  let aid=Number.isInteger(state?.aid)&&notes[state.aid]?state.aid:0;
  let retry=state?.retry===true;
  picks.forEach((p,i)=>{const v=state?.values?.[i];if(/^[0-8]$/.test(v))p.value=v;});
  const sync=()=>save({aid,retry,values:picks.map(p=>p.value)});
  function render(){
    root.classList.toggle('show-cues',aid>=2&&!retry);
    get('[data-practice]').hidden=retry;
    get('[data-retry]').hidden=!retry;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===aid)));
    get('[data-note]').textContent=notes[aid];
    get('[data-swap]').textContent=retry?'← 回看第一张图':'换一条曲线，撤掉提示 →';
    sync();
  }
  buttons.forEach((b,i)=>b.onclick=()=>{aid=i;render()});
  get('[data-swap]').onclick=()=>{retry=!retry;render();(retry?picks[0]:buttons[aid]).focus()};
  const result=get('[role=status]');
  picks.forEach(p=>p.onchange=()=>{result.textContent='';sync()});
  get('form').onsubmit=e=>{
    e.preventDefault();
    const [a,b,t]=picks.map(p=>Number(p.value));
    result.textContent=a!==3?'从深绿色台阶跳高的时刻开始。看看它对着横轴的哪个刻度。':b!==7?'起点找对了。沿棕色曲线向右，找到它第一次碰到虚线的位置。':t!==4?'两点都找对了。数数中间有几个 0.1 秒的间隔。':'对了。0.3 秒开始，0.7 秒到达，中间有四格，用时 0.4 秒。';
  };
  render();
}

export function rampVerdict([steep,smooth,golf]){
  const others=[smooth&&'表面',golf&&'球的种类'].filter(Boolean);
  if(!steep)return others.length?'两边一样陡。现在变的是'+others.join('和')+'，还没比较坡度。':'两边完全相同。重复试跑可以看结果稳不稳定，但缺少另一种坡度。';
  return others.length?'坡度不同，但'+others.join('和')+'也变了。球滚得更远，你还会想到哪种解释？':'现在只有坡度不同。可以比较两次滚动距离，看看在这种球和表面下，坡度有什么影响。';
}
function mountRamp(root,state,save){
  let mask=Number.isInteger(state?.mask)&&state.mask>=0&&state.mask<=7?state.mask:7;
  const labels=[['缓坡','陡坡'],['粗糙','光滑'],['橡胶球','高尔夫球']];
  const buttons=[...root.querySelectorAll('[data-set]')];
  function draw(){
    root.querySelectorAll('.ramp-pair>div').forEach((panel,j)=>{
      const bits=buttons.map((_,i)=>Number(j&&!!(mask&(1<<i))));
      const names=bits.map((v,i)=>labels[i][v]);
      panel.querySelector('[data-slope]').setAttribute('transform','rotate('+(bits[0]?28:12)+' 146 82)');
      panel.querySelector('[data-grain]').style.display=bits[1]?'none':'';
      panel.querySelector('[data-ball]').setAttribute('fill',bits[2]?'#fffdf6':'#b54f2e');
      panel.querySelector('[data-label]').textContent=names.join(' · ');
      if(j){
        buttons.forEach((b,i)=>b.textContent='换成'+labels[i][1-bits[i]]);
        root.querySelector('[data-check]').textContent=rampVerdict(bits);
      }
    });
    save({mask});
  }
  buttons.forEach((b,i)=>b.onclick=()=>{mask^=1<<i;draw()});
  root.querySelector('[data-reset]').onclick=()=>{mask=7;draw()};
  draw();
}

export function markerTime(t){
 return t+' − 2 = '+(t-2)+' 秒';
}
function mountMarker(root,state,save){
 const input=root.querySelector('input');
 if(Number.isInteger(state?.t)&&state.t>=2&&state.t<=11)input.value=state.t;
 function draw(){
  const t=Number(input.value);
  root.querySelector('[data-cursor]').setAttribute('transform','translate('+(18+t*28)+' 0)');
  root.querySelector('[data-time]').textContent=markerTime(t);
  root.querySelector('[data-end]').textContent=t<5?'还没碰到目标。':t===5?'第一次达到目标。再向右移动三秒。':t<8?'已经碰过目标，随后仍会离开允许范围。':t===8?'从这一刻到记录结束，转速都留在允许范围内。':'已经在允许范围内。试着找最早满足条件的时刻。';
  save({t});
 }
 input.oninput=draw;draw();
}
