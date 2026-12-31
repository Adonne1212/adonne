import {checkGraph,checkDifference,checkReasons,checkTransfer} from './le-model.mjs?v=0.5.2';

// Each fragment sits inside the site's existing figure. All values and feedback are local examples.
const figures={
  'le-graph-choice':()=>`<div data-le-lab="graph" class="le-lab">
    <p>已知累计路程在 0、2、4、6 分钟分别是 0、100、100、200 米。选出对应的折线。</p>
    <fieldset><legend>选择一张累计路程—时间图</legend><div class="le-choices">
      <label><input type="radio" name="le-graph" value="correct"><span>甲<svg viewBox="0 0 220 130" role="img" aria-label="先上升，中间水平，最后再上升"><path d="M25 10V110H210 M25 110L85 60L145 60L205 10" fill="none" stroke="currentColor" stroke-width="3"/><text x="24" y="126">0</text><text x="80" y="126">2</text><text x="140" y="126">4</text><text x="210" y="126" text-anchor="end">6 分钟</text><text x="0" y="62">100</text><text x="0" y="14">200</text></svg></span></label>
      <label><input type="radio" name="le-graph" value="up"><span>乙<svg viewBox="0 0 220 130" role="img" aria-label="持续上升"><path d="M25 10V110H210 M25 110L85 76L145 43L205 10" fill="none" stroke="currentColor" stroke-width="3"/><text x="24" y="126">0</text><text x="80" y="126">2</text><text x="140" y="126">4</text><text x="210" y="126" text-anchor="end">6 分钟</text><text x="0" y="62">100</text><text x="0" y="14">200</text></svg></span></label>
      <label><input type="radio" name="le-graph" value="down"><span>丙<svg viewBox="0 0 220 130" role="img" aria-label="先上升，中间水平，最后下降"><path d="M25 10V110H210 M25 110L85 60L145 60L205 110" fill="none" stroke="currentColor" stroke-width="3"/><text x="24" y="126">0</text><text x="80" y="126">2</text><text x="140" y="126">4</text><text x="210" y="126" text-anchor="end">6 分钟</text><text x="0" y="62">100</text><text x="0" y="14">200</text></svg></span></label>
    </div></fieldset><button type="button" data-action="check">检查选择</button><p class="le-feedback" role="status" aria-live="polite"></p></div>
    <figcaption>本站自拟数据。纵轴均为累计路程（米）；图线连接给定时刻的数值，练习不采集学生作答。</figcaption>`,
  'le-build-explanation':()=>`<div data-le-lab="difference" class="le-lab">
    <p>第 2 分钟累计走了 100 米，第 4 分钟仍是 100 米。填空后用这两个数解释平线。</p>
    <label>第 4 分钟的累计路程 <input data-field="total" type="number" inputmode="decimal"> 米</label>
    <label>从第 2 到第 4 分钟，累计路程增加了 <input data-field="change" type="number" inputmode="decimal"> 米</label>
    <button type="button" data-action="check">检查两格</button><p class="le-feedback" role="status" aria-live="polite"></p></div>
    <figcaption>本站自拟算例。平线表示这段时间累计路程不变；它本身不说明停下的原因。</figcaption>`,
  'le-compare-reasons':()=>`<div data-le-lab="reasons" class="le-lab">
    <p>甲认为行人停下，乙认为走在平路上。选出能依据表和坐标轴核对的所有理由。</p>
    <fieldset><legend>可以一起使用哪些理由？</legend>
      <label><input type="checkbox" value="endpoints"> 第 2 分钟和第 4 分钟的累计路程都是 100 米。</label>
      <label><input type="checkbox" value="road"> 线画得平，所以路面没有坡度。</label>
      <label><input type="checkbox" value="axis"> 纵轴记录的是累计路程，不是道路高度。</label>
    </fieldset><button type="button" data-action="check">核对理由</button><p class="le-feedback" role="status" aria-live="polite"></p></div>
    <figcaption>甲、乙及三条理由均为本站自拟；选择理由的练习不能代替真实同伴讨论。</figcaption>`,
  'le-withdraw-help':()=>`<div data-le-lab="transfer" class="le-lab" data-hints="0">
    <p>新图的横轴是时间，纵轴是速度。从第 1 到第 3 分钟，线水平停在 40 米/分钟。</p>
    <fieldset><legend>这两分钟里，行人怎样运动？</legend>
      <label><input type="radio" name="le-transfer" value="stop"> 停在原地</label>
      <label><input type="radio" name="le-transfer" value="steady"> 以不变速度前进</label>
      <label><input type="radio" name="le-transfer" value="unknown"> 已知信息不足以判断</label>
    </fieldset><button type="button" data-action="hint">需要提示</button> <button type="button" data-action="check">提交判断</button>
    <ol class="le-hints" aria-live="polite"></ol><p class="le-feedback" role="status" aria-live="polite"></p></div>
    <figcaption>本站自拟变式。界面只记录本次打开的提示条数；答对一次不能证明长期掌握，也不会保存记录。</figcaption>`
};
export const leFigures=figures;

function mount(root) {
  if (root.dataset.leReady==='true') return;
  const result=root.querySelector('.le-feedback');
  root.addEventListener('click',event=>{
    const action=event.target.closest('button')?.dataset.action;
    if (!action) return;
    if (action==='hint') {
      const hints=['先看纵轴写的是什么量和单位。','速度保持 40 米/分钟，和速度为零是两种情况。'];
      const i=Number(root.dataset.hints);
      if(i<hints.length){const li=document.createElement('li');li.textContent=hints[i];root.querySelector('.le-hints').append(li);root.dataset.hints=String(i+1);}
      if(i+1>=hints.length)event.target.disabled=true;
      return;
    }
    if (action!=='check') return;
    const selected=()=>root.querySelector('input[type="radio"]:checked')?.value || '';
    if(root.dataset.leLab==='graph') result.textContent=checkGraph(selected());
    if(root.dataset.leLab==='difference') result.textContent=checkDifference(root.querySelector('[data-field="total"]').value,root.querySelector('[data-field="change"]').value);
    if(root.dataset.leLab==='reasons') result.textContent=checkReasons([...root.querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value));
    if(root.dataset.leLab==='transfer') result.textContent=checkTransfer(selected(),Number(root.dataset.hints));
  });
  root.dataset.leReady='true';
}
if(typeof document!=='undefined') for(const lab of document.querySelectorAll('[data-le-lab]')) mount(lab);
