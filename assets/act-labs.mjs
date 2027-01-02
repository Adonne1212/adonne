import {advance,replan,initialWrite,writeStep,evaluateText} from './act-model.mjs?v=0.5.3';
const figures={
 'act-observe-loop':()=>`<div data-act-lab="loop"><p>先查题库，再生成草稿，最后试着提交。观察行动是否获得授权。</p><div class="act-controls"><button type="button" data-step="query">查询题库</button><button type="button" data-step="draft">生成草稿</button><button type="button" data-step="submit">尝试提交</button></div><p role="status" aria-live="polite" data-result>尚未查询。</p><ol data-log aria-label="本次行动记录"></ol></div><figcaption>本站虚构的本地状态。提交被权限规则挡住，不连接题库。</figcaption>`,
 'act-replan':()=>`<div data-act-lab="plan"><p>B 暂不可用。选择一种安排后核对题数、时间和可用状态。</p><label>安排<select data-choice><option value="original">保留 A、B、C</option><option value="replace">用 D 替换 B</option><option value="drop">先只保留 A、C</option></select></label><button type="button" data-check>检查草稿</button><p role="status" aria-live="polite" data-result>尚未检查。</p></div><figcaption>A、B、C 分别需 4、6、5 分钟；替代题 D 需 4 分钟。B 暂不可用，D 的难度尚未核实。</figcaption>`,
 'act-retry-write':()=>`<div data-act-lab="write"><p>第 2 版草稿为 A、D、C。先确认，再模拟回执丢失和两种重试。编辑后须重新确认。</p><div class="act-controls"><button type="button" data-write="approve">确认当前版</button><button type="button" data-write="first">保存并丢失回执</button><button type="button" data-write="same">同编号重试</button><button type="button" data-write="new">新编号重试</button><button type="button" data-write="edit">修改草稿</button><button type="button" data-write="reset">重置</button></div><p role="status" aria-live="polite" data-result></p><p data-count></p></div><figcaption>这是服务端与网络的本地模拟，不发送请求或保存用户数据。新编号可产生重复；实际行为取决于服务协议。</figcaption>`,
 'act-evaluate-run':()=>`<div data-act-lab="evaluate"><p>改变任务结果，再逐项检查。系统完成排题不代表学生学会。</p><div class="act-controls"><label>题数<input type="number" data-count min="0" max="9" value="3"></label><label>预计分钟<input type="number" data-minutes min="1" max="60" value="13"></label><label><input type="checkbox" data-available checked> 题目都可用</label><label><input type="checkbox" data-consent> 保存前已同意</label><label><input type="checkbox" data-editable checked> 学生能修改</label><label><input type="checkbox" data-saved checked> 已保存</label><button type="button" data-check>核对六项</button></div><p role="status" aria-live="polite" data-result>尚未核对。</p></div><figcaption>虚构结果逐项检查，不表示真实课堂或模型的成功率。</figcaption>`
};
export const actFigures=figures;
function connect(root){
 if(root.dataset.actReady==='true')return;
 const name=root.dataset.actLab,out=root.querySelector('[data-result]');
 if(name==='loop'){
  let state={observed:false,draft:false,message:'尚未查询。'};
  for(const button of root.querySelectorAll('[data-step]'))button.addEventListener('click',()=>{state=advance(state,button.dataset.step);out.textContent=state.message;const item=document.createElement('li');item.textContent=button.textContent+'：'+state.message;root.querySelector('[data-log]').append(item);});
 } else if(name==='plan'){
  root.querySelector('[data-check]').addEventListener('click',()=>{const x=replan(root.querySelector('[data-choice]').value);out.textContent=`${x.items.join('、')}，${x.count} 道，${x.minutes} 分钟。${x.available?'题目当前可用':'含不可用题'}。${x.meets?'数量、时间和可用性均满足；D 的难度仍待核实。':'目前未同时满足全部条件。'}`;});
 } else if(name==='write'){
  let state=initialWrite();const draw=()=>{out.textContent=state.message;root.querySelector('[data-count]').textContent=`当前草稿：第 ${state.version} 版；服务端保存：${state.records.length} 份。`;};
  for(const button of root.querySelectorAll('[data-write]'))button.addEventListener('click',()=>{state=writeStep(state,button.dataset.write);draw();});draw();
 } else if(name==='evaluate'){
  root.querySelector('[data-check]').addEventListener('click',()=>{const get=k=>root.querySelector(`[data-${k}]`);const count=get('count').valueAsNumber,minutes=get('minutes').valueAsNumber;if(!Number.isInteger(count)||count<0||count>9||!Number.isFinite(minutes)||minutes<1||minutes>60){out.textContent='请输入 0 至 9 道题及 1 至 60 分钟。';return;}out.textContent=evaluateText({count,minutes,available:get('available').checked,consent:get('consent').checked,editable:get('editable').checked,saved:get('saved').checked});});
 }
 root.dataset.actReady='true';
}
export function mountActLabs(container){for(const lab of container.querySelectorAll('[data-act-lab]'))connect(lab);}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mountActLabs(document),{once:true});else mountActLabs(document);
}
