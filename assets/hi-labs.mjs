import {interval,repair,repairSummary,dataLayer,automaticNotice,requestedHelp} from './hi-model.mjs?v=0.5.3';
const times='<option value="0">0 分钟</option><option value="2">2 分钟</option><option value="4">4 分钟</option><option value="6">6 分钟</option>';
const figures={
 'hi-select-interval':()=>`<div data-hi-lab="interval"><p>选择时间区间，核对助教复述和两个端点。</p><svg class="hi-chart" viewBox="0 0 360 185" role="img" aria-label="累计路程折线图：0 分钟 0 米，2 分钟 100 米，4 分钟 100 米，6 分钟 200 米。"><path d="M45 15V155H330" fill="none" stroke="currentColor"/><polyline points="45,155 135,85 225,85 315,15" fill="none" stroke="#b34e29" stroke-width="3"/><g fill="#b34e29"><circle cx="45" cy="155" r="4"/><circle cx="135" cy="85" r="4"/><circle cx="225" cy="85" r="4"/><circle cx="315" cy="15" r="4"/></g><g fill="currentColor" font-size="12"><text x="5" y="18">200 米</text><text x="5" y="89">100 米</text><text x="25" y="158">0</text><text x="42" y="175">0</text><text x="132" y="175">2</text><text x="222" y="175">4</text><text x="298" y="175">6 分钟</text></g></svg><div class="hi-controls"><label>起点<select data-start>${times}</select></label><label>终点<select data-end>${times}</select></label><button type="button" data-run>核对区间</button></div><p data-output role="status" aria-live="polite">起点要早于终点。</p></div><figcaption>本站构造的路程数据。复述区间并不代表学生已经理解图表。</figcaption>`,
 'hi-repair-reference':()=>`<div data-hi-lab="repair"><p>学生说的是“2–4 分钟，停着”；助教误记为“4–6 分钟，慢走”。请选择一项来纠正。</p><div class="hi-controls"><label>纠正内容<select data-field><option value="segment">时间区间</option><option value="meaning">学生的意思</option></select></label><label>改为<select data-value></select></label><button type="button" data-run>保存这一处</button><button type="button" data-reset>重新开始</button></div><p data-output role="status" aria-live="polite"></p></div><figcaption>两处错误须分别纠正；原记录保留在反馈中。这只是对话记录的模拟。</figcaption>`,
 'hi-data-layers':()=>`<div data-hi-lab="layers"><p>选择读取轴或一个点。趋势说明会揭示哪段不变，可自行决定何时读取。</p><div class="hi-controls"><button type="button" data-layer="axes">读取坐标轴</button><label>时刻<select data-time>${times}</select></label><button type="button" data-layer="point">读取该点</button><button type="button" data-layer="trend">读取趋势说明</button></div><p data-output role="status" aria-live="polite">尚未选择。</p></div><figcaption>交互输出文本供读屏使用；没有语音播放或朗读行为记录。</figcaption>`,
 'hi-take-turn':()=>`<div data-hi-lab="turn"><p>设置自动提醒、移动时间，再自行请求帮助。</p><div class="hi-controls"><label><input type="checkbox" data-auto checked> 打开自动提醒</label><label class="hi-range">停顿时间 <output data-seconds>0</output> 秒<input type="range" data-time min="0" max="30" value="0" step="1"></label></div><p data-policy role="status" aria-live="polite"></p><div class="hi-controls"><button type="button" data-help="values">请求两点读数</button><button type="button" data-help="question">请求一个问题</button></div><p data-output role="status" aria-live="polite">尚未请求帮助。</p></div><figcaption>本站模拟 10 秒的提醒规则；不测量真实停顿，也不判断学生是否理解。</figcaption>`
};
export const hiFigures=figures;
const options={segment:['0–2 分钟','2–4 分钟','4–6 分钟'],meaning:['停着','慢走','走平路']};
function connect(root){
 if(root.dataset.hiReady==='true')return;
 const type=root.dataset.hiLab,output=root.querySelector('[data-output]');
 if(type==='interval'){
  const start=root.querySelector('[data-start]'),end=root.querySelector('[data-end]');start.value='2';end.value='4';
  root.querySelector('[data-run]').addEventListener('click',()=>{output.textContent=interval(start.value,end.value).text;});
 } else if(type==='repair'){
  const field=root.querySelector('[data-field]'),value=root.querySelector('[data-value]');let state={segment:'4–6 分钟',meaning:'慢走'};
  const choices=()=>{value.replaceChildren(...options[field.value].map(v=>{const option=document.createElement('option');option.value=v;option.textContent=v;return option;}));};
  const draw=()=>{output.textContent=repairSummary(state);};
  field.addEventListener('change',choices);root.querySelector('[data-run]').addEventListener('click',()=>{state=repair(state,field.value,value.value);draw();});
  root.querySelector('[data-reset]').addEventListener('click',()=>{state={segment:'4–6 分钟',meaning:'慢走'};field.value='segment';choices();draw();});choices();draw();
 } else if(type==='layers'){
  for(const button of root.querySelectorAll('[data-layer]'))button.addEventListener('click',()=>{output.textContent=dataLayer(button.dataset.layer,root.querySelector('[data-time]').value);});
 } else if(type==='turn'){
  const auto=root.querySelector('[data-auto]'),time=root.querySelector('[data-time]'),policy=root.querySelector('[data-policy]');
  const draw=()=>{root.querySelector('[data-seconds]').textContent=time.value;policy.textContent=automaticNotice(auto.checked,time.value);};
  auto.addEventListener('change',draw);time.addEventListener('input',draw);
  for(const button of root.querySelectorAll('[data-help]'))button.addEventListener('click',()=>{output.textContent=requestedHelp(button.dataset.help);});draw();
 }
 root.dataset.hiReady='true';
}
export function mountHiLabs(container){for(const lab of container.querySelectorAll('[data-hi-lab]'))connect(lab);}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mountHiLabs(document),{once:true});
 else mountHiLabs(document);
}
