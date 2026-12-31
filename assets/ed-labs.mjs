import {dataPath,memoryBudget,timeline,quantization} from './ed-model.mjs?v=0.5.2';
const pctLabel=v=>Number(v.toFixed(3)).toString();
const slider=(name,label,min,max,step,value,unit)=>`<label>${label} <output data-ed-value="${name}">${value} ${unit}</output><input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const out=html=>`<div class="ed-result" role="status" aria-live="polite">${html}</div>`;
const check=(name,text,checked=false)=>`<label><input type="checkbox" name="${name}" ${checked?'checked':''}>${text}</label>`;
function pathView(options){
 const r=dataPath(options),flows=r.flows.length?`<ul>${r.flows.map(x=>`<li><b>${x.to}</b>：${x.data}</li>`).join('')}</ul>`:'<p><b>没有模拟的跨设备发送。</b></p>';
 return `<p>${r.available?'所选推理方式在这个假设里可用。':'需要联网的云端推理不可用；保留草稿并提示学生。'}</p>${flows}${r.blocked?'<p>网络关闭，已选的联网步骤无法执行；不能把这当作一次完成的请求。</p>':''}<p>本机仍保存这次模拟中的题目、草稿、求助要求和预置教材；关闭联网不等于删除本地记录。</p>`;
}
function memoryView(bits,tokens,sessions){
 const m=memoryBudget(bits,tokens,sessions),g=2**30,mi=2**20;
 return `<p>权重本体：<b>${(m.weightBytes/g).toFixed(3)} GiB</b>。每个会话的缓存：<b>${(m.cachePerSession/mi).toFixed(1)} MiB</b>；${sessions} 个会话共 <b>${(m.cacheBytes/mi).toFixed(1)} MiB</b>。</p><p>两项合计 ${(m.totalBytes/g).toFixed(3)} GiB。程序、量化元数据、临时张量和系统内存尚未计入。</p>`;
}
function timelineView(prepare,count,interval,stream){
 const t=timeline(prepare,count,interval,stream);
 return `<ol class="ed-clock"><li><b>0 毫秒</b>提交请求</li><li><b>${t.firstToken} 毫秒</b>产生第一个 token</li><li><b>${t.firstVisible} 毫秒</b>界面首次显示文字</li><li><b>${t.complete} 毫秒</b>完整显示</li></ol><p>后续 ${count-1} 个 token，按每个 ${interval} 毫秒计算。本例不加入完成后的额外延迟。</p>`;
}
const choices={hint:'选择线索',answer:'选择答案',tie:'两项同分，无法按分数区分'};
function quantView(step,answer){
 const q=quantization(step,answer);
 return `<p>原权重：${q.weights.join(' + ')} = <b>${pctLabel(q.original)}</b>；取整后：${q.rounded.map(pctLabel).join(' + ')} = <b>${pctLabel(q.compressed)}</b>。</p><p>答案分数为 ${pctLabel(q.answerScore)}。取整前：<b>${choices[q.originalChoice]}</b>；取整后：<b>${choices[q.compressedChoice]}</b>。</p><p>这些只是虚构分数，不能推断真实模型哪句更好。</p>`;
}
const path=()=>`<div data-ed-lab="ed-data-path"><p>选择推理位置，再检查网络和其他通道。改变选项只更新这张示意图，不发送数据。</p><fieldset><legend>本例的运行方式</legend><label>模型运行位置<select name="route"><option value="local">本机</option><option value="cloud">云端</option></select></label>${check('online','网络可用')}${check('lookup','使用外部教材检索')}${check('sync','同步对话记录')}</fieldset>${out(pathView({cloud:false,online:false,sync:false,lookup:false}))}</div><figcaption>本站假设的请求字段及服务名称。并未访问设备、教材服务或网络；实际应用必须另行核对。</figcaption>`;
const memory=()=>`<div data-ed-lab="ed-memory"><p>改变权重位数、保存的词元数和会话数量。权重按一份共享，缓存按每个会话各算一份。</p><div class="ed-controls"><label>权重精度<select name="bits"><option value="4">4 bit</option><option value="8">8 bit</option><option value="16">16 bit</option></select></label>${slider('tokens','每个会话保存',512,8192,512,2048,'词元')}${slider('sessions','同时会话',1,4,1,1,'个')}</div>${out(memoryView(4,2048,1))}</div><figcaption>假设十亿参数、24 层、4 个键值头、每头 64 个数，缓存每数 2 字节。未测量任何设备。</figcaption>`;
const timing=()=>`<div data-ed-lab="ed-timeline"><p>调整准备时间和生成长度，再切换显示方式。这里规定流式情况下每个 token 到达时都能立即显示。</p><div class="ed-controls">${slider('prepare','准备与输入处理',100,3000,100,1000,'毫秒')}${slider('count','输出长度',1,100,1,40,'个 token')}${slider('interval','后续每个 token 间隔',10,200,10,50,'毫秒')}<label>显示方式<select name="display"><option value="stream">逐个显示</option><option value="buffer">全部完成后显示</option></select></label></div>${out(timelineView(1000,40,50,true))}</div><figcaption>固定间隔的合成时间线。真实系统可能分块、缓冲或产生不可独立显示的片段，需在界面上另行计时。</figcaption>`;
const quant=()=>`<div data-ed-lab="ed-quantize"><p>选择取整间隔，改变另一个候选的分数，比较取整前后的选择。</p><div class="ed-controls"><label>权重取整间隔<select name="step"><option value="0.2">0.20</option><option value="0.05">0.05</option><option value="0.1">0.10</option><option value="0.25">0.25</option></select></label>${slider('answer','答案候选分数',.3,.7,.01,.48,'分')}</div>${out(quantView(.2,.48))}</div><figcaption>两项手工权重与一个阈值的取整例子，不是 GPTQ 或任何语言模型的真实推理结果。</figcaption>`;
export const edFigures={'ed-data-path':path,'ed-memory':memory,'ed-timeline':timing,'ed-quantize':quant};
export function mountEdLab(root){
 if(root.dataset.edReady==='true')return;
 const kind=root.dataset.edLab,el=name=>root.querySelector(`[name="${name}"]`),result=root.querySelector('.ed-result');
 function value(name,unit){const item=el(name);root.querySelector(`[data-ed-value="${name}"]`).textContent=item.value+' '+unit;return item.valueAsNumber;}
 function draw(){
  if(kind==='ed-data-path')result.innerHTML=pathView({cloud:el('route').value==='cloud',online:el('online').checked,sync:el('sync').checked,lookup:el('lookup').checked});
  if(kind==='ed-memory')result.innerHTML=memoryView(Number(el('bits').value),value('tokens','词元'),value('sessions','个'));
  if(kind==='ed-timeline')result.innerHTML=timelineView(value('prepare','毫秒'),value('count','个 token'),value('interval','毫秒'),el('display').value==='stream');
  if(kind==='ed-quantize')result.innerHTML=quantView(Number(el('step').value),value('answer','分'));
 }
 root.addEventListener('input',draw);root.addEventListener('change',draw);root.dataset.edReady='true';draw();
}
if(typeof document!=='undefined')for(const root of document.querySelectorAll('[data-ed-lab]'))mountEdLab(root);
