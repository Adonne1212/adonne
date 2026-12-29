// 本站编写的模拟，不复现研究参与者的记录。
export function decide(state, action) {
  if (!['unknown','moved'].includes(state) || !['inspect','ask','wait','answer'].includes(action)) throw new RangeError('invalid choice');
  if (action === 'inspect') return {state:'moved', text:'查看当前页面：学生已重新选择变量，尚未解释为什么这样选。可以据此调整接下来的话。'};
  if (action === 'ask') return {state, text:state === 'unknown' ? '老师准备提问。还没有查看当前页面，先确认学生是否仍停在警报出现时的步骤。' : '老师请学生解释这次准备改变什么、为什么。学生是否会回答，需要进一步观察。'};
  if (action === 'wait') return {state, text:'这次先不打断。记录为暂未回应；这本身无法告诉我们教师是否认同警报，也没有提供学生理解的证据。'};
  return {state, text:'老师直接说出该改的变量。学生可以继续操作，但变量选择已由老师完成，后面需要另找机会检查学生能否自己选择。'};
}
export function units(answer) {
  if(answer === 'clauses') return '对。190 是从 40 段录音中编码的教师分句数；不能当成学生数或独立教学次数。';
  return '再看数据单位：研究者把 40 段录音拆成分句，190 数的是教师说的话中的分句。';
}
export const trFigures = {'tr-alert-followup':()=>`<div class="tr-lab" data-tr-lab="tr-alert-followup"><p class="tr-lead">本站模拟 · 警报提示学生的试验可能没有针对假设里的变量。</p><p>此时只知道警报发出。学生的页面可能已经变化。</p><div class="tr-actions" role="group" aria-label="选择教师行动"><button type="button" data-tr-action="inspect">先查看当前页面</button><button type="button" data-tr-action="ask">准备提问</button><button type="button" data-tr-action="wait">暂不打断</button><button type="button" data-tr-action="answer">直接指出变量</button></div><p class="tr-result" data-tr-result role="status" aria-live="polite">请选择一次行动。查看页面后，可以再选一种回应。</p><fieldset><legend>回到真实研究：190 代表什么？</legend><label><input type="radio" name="tr-unit" value="students"> 学生人数</label><label><input type="radio" name="tr-unit" value="clauses"> 教师话语分句数</label><label><input type="radio" name="tr-unit" value="alerts"> 未回应的警报数</label><p data-tr-unit-result role="status" aria-live="polite">选择一个答案后查看反馈。</p></fieldset></div><figcaption>前半部分是虚构情境，仅展示信息与行动的区别；后半部分依据论文的录音编码。选择不会生成真实学生结果。</figcaption>`};
export function mountTrLab(root) {
  if (root.dataset.trReady === 'true') return;
  let state = 'unknown';
  for (const button of root.querySelectorAll('[data-tr-action]')) button.addEventListener('click', () => {const outcome = decide(state,button.dataset.trAction); state=outcome.state; root.querySelector('[data-tr-result]').textContent=outcome.text;});
  for (const input of root.querySelectorAll('input[name="tr-unit"]')) input.addEventListener('change', () => {if(input.checked) root.querySelector('[data-tr-unit-result]').textContent=units(input.value);});
  root.dataset.trReady='true';
}
if (typeof document !== 'undefined') document.querySelectorAll('[data-tr-lab="tr-alert-followup"]').forEach(mountTrLab);
