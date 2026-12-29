const HINTS = [
  '运费是每买一本都要再付一次，还是这次购买只付一次？',
  '买 x 本的书价是 4x 元，再考虑一次性的运费。',
  '一种表达式是 4x + 6。请自己检查每一项对应什么。'
];
export function initial(policy = 'demand') {
  if (!['demand','automatic'].includes(policy)) throw new RangeError('unknown policy');
  return {policy, hints: [], events: [], solved: false};
}
export function transition(state, action) {
  if (!['wrong','ask','correct'].includes(action)) throw new RangeError('unknown action');
  if (state.solved) return state;
  const next = {...state, hints:[...state.hints], events:[...state.events]};
  const showHint = origin => {
    if (next.hints.length === HINTS.length) {next.events.push('没有更多提示。'); return;}
    const i=next.hints.length;
    next.hints.push(HINTS[i]);
    next.events.push(`${origin}显示第 ${i+1} 条提示。`);
  };
  if (action === 'wrong') {
    next.events.push('提交 4(x + 6)，系统判为错误。');
    if (state.policy === 'automatic') showHint('答错后自动');
  } else if (action === 'ask') {
    next.events.push('学生主动请求提示。');
    showHint('应请求');
  } else {
    next.events.push('提交 4x + 6，系统判为正确。');
    next.solved = true;
  }
  return next;
}
export const agFigures = {'ag-help-timing':()=>`<div class="ag-lab" data-ag-lab="ag-help-timing"><p><b>本站自拟题</b>：每本练习册 4 元，运费一共 6 元。买 <i>x</i> 本，要付多少钱？</p><fieldset><legend>先选一套演示规则</legend><label><input type="radio" name="ag-policy" value="demand" checked> 请求时才显示</label><label><input type="radio" name="ag-policy" value="automatic"> 答错后自动显示</label></fieldset><div class="ag-actions" role="group" aria-label="练习中的动作"><button type="button" data-ag-act="wrong">提交 4(x + 6)</button><button type="button" data-ag-act="ask">主动求助</button><button type="button" data-ag-act="correct">提交 4x + 6</button><button type="button" data-ag-reset>重新开始</button></div><div class="ag-output" role="status" aria-live="polite" aria-atomic="true"><p data-ag-status>先选规则，再选择一个动作。</p><ol data-ag-log></ol><div data-ag-hints></div></div><p class="ag-next">自查：如果换成每本 7 元、运费共 3 元，关闭提示后你会怎样列式？</p></div><figcaption>本地模拟。自动规则在本例中仍允许主动请求，以便比较动作顺序；这不是研究界面的完整复刻。演示不判定是否阅读或学会。</figcaption>`};
export function mountAgLab(root) {
  if (root.dataset.agReady === 'true') return;
  let state=initial();
  const log=root.querySelector('[data-ag-log]'), hints=root.querySelector('[data-ag-hints]'), status=root.querySelector('[data-ag-status]');
  const actions=[...root.querySelectorAll('[data-ag-act]')];
  const draw=()=>{
    log.replaceChildren(...state.events.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
    hints.replaceChildren(...state.hints.map((text,i)=>{const p=document.createElement('p');p.textContent=`提示 ${i+1}：${text}`;return p;}));
    status.textContent=state.solved?'本题已结束。提交正确表达式只表示这次输入正确。':`已显示 ${state.hints.length} 条提示。`;
    actions.forEach(b=>{b.disabled=state.solved;});
  };
  actions.forEach(b=>b.addEventListener('click',()=>{state=transition(state,b.dataset.agAct);draw();}));
  root.querySelectorAll('input[name="ag-policy"]').forEach(input=>input.addEventListener('change',()=>{if(input.checked){state=initial(input.value);draw();}}));
  root.querySelector('[data-ag-reset]').addEventListener('click',()=>{state=initial(state.policy);draw();});
  root.dataset.agReady='true'; draw();
}
if(typeof document!=='undefined') document.querySelectorAll('[data-ag-lab="ag-help-timing"]').forEach(mountAgLab);
