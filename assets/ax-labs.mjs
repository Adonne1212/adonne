// 自编情境的纯状态逻辑；所有容量均为本地设定。
export function capacityDecision(choice, outlet) {
  const validChoices = ['enough', 'not-enough', 'ask'];
  if (!validChoices.includes(choice)) throw new RangeError('unknown first choice');
  if (outlet !== 6 && outlet !== 15) throw new RangeError('unknown outlet capacity');
  const total = 3 * 4;
  const throughput = Math.min(total, outlet);
  return {
    choice, outlet, total, throughput,
    enough: throughput >= 9,
    firstJudgment: choice === 'ask' ? '先补充出口容量，才能判断。' : '出口容量未知时，还不能作出这个判断。'
  };
}

const labels = {enough:'够用', 'not-enough':'不够用', ask:'先问出口容量'};
function resultHtml(choice, outlet) {
  const r = capacityDecision(choice, outlet);
  return `<p>你一开始选了<strong>${labels[choice]}</strong>。${r.firstJudgment}</p>
    <p>现在设出口每分钟最多放行 <strong>${r.outlet}</strong> 单。操作员合计最多处理 ${r.total} 单，整个流程最多完成 <strong>${r.throughput}</strong> 单，${r.enough ? '能够' : '不能'}跟上每分钟 9 单。</p>
    <p>同时假设订单可以自由分配，操作员和出口保持稳定。试试另一种出口容量，看看结论是否改变。</p>`;
}
export const axFigures = {
  'ax-shared-bottleneck': () => `<div class="ax-lab" data-ax-lab="shared-bottleneck">
    <p>三个操作员各可每分钟处理 4 单，订单到共同出口后才能完成。每分钟来了 9 单，出口容量尚未给出。</p>
    <fieldset><legend>先做一次判断</legend>
      <button type="button" data-ax-choice="enough" aria-pressed="false">够用</button>
      <button type="button" data-ax-choice="not-enough" aria-pressed="false">不够用</button>
      <button type="button" data-ax-choice="ask" aria-pressed="false">先问出口容量</button>
    </fieldset>
    <fieldset data-ax-outlets disabled><legend>再补充一条条件</legend>
      <button type="button" data-ax-outlet="6" aria-pressed="false">出口每分钟 6 单</button>
      <button type="button" data-ax-outlet="15" aria-pressed="false">出口每分钟 15 单</button>
    </fieldset>
    <div class="ax-result" data-ax-result role="status" aria-live="polite">先选一个判断，再查看不同出口容量带来的结果。</div>
    </div><figcaption>本站自编情境，不是论文原题。可以改选第一步或第二步，比较条件变化。</figcaption>`
};
function connect(root) {
  if (root.dataset.axReady === 'true') return;
  let choice = null;
  let outlet = null;
  const result = root.querySelector('[data-ax-result]');
  const outletField = root.querySelector('[data-ax-outlets]');
  const setPressed = (selector, attr, value) => root.querySelectorAll(selector).forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset[attr] === String(value))));
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.axChoice) {
      choice = button.dataset.axChoice;
      setPressed('[data-ax-choice]', 'axChoice', choice);
      outletField.disabled = false;
      result.textContent = `你一开始选了“${labels[choice]}”。现在选一个出口容量继续。`;
      outlet = null;
      setPressed('[data-ax-outlet]', 'axOutlet', '');
    } else if (button.dataset.axOutlet && choice) {
      outlet = Number(button.dataset.axOutlet);
      setPressed('[data-ax-outlet]', 'axOutlet', outlet);
      result.innerHTML = resultHtml(choice, outlet);
    }
  });
  root.dataset.axReady = 'true';
}
if (typeof document !== 'undefined') document.querySelectorAll('[data-ax-lab]').forEach(connect);
