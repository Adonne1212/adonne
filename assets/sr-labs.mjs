import {summarizePlan,checkEvidence,choiceSummary,helpReply,handoffText} from './sr-model.mjs?v=0.5.2';

export const srFigures={
 'sr-plan-revision':()=>`<div data-sr-lab="plan" class="sr-lab"><p>把剩下的 20 分钟分配给这三件事。调整之后，也可手动标记自己准备完成的项目。</p>
   <fieldset><legend>每项预计花几分钟</legend>
   <label>核对证据 <input type="number" min="0" max="20" step="1" value="8" data-minutes> 分钟 <input type="checkbox" data-mark> 标记</label>
   <label>整理请求 <input type="number" min="0" max="20" step="1" value="5" data-minutes> 分钟 <input type="checkbox" data-mark> 标记</label>
   <label>核对与修改 <input type="number" min="0" max="20" step="1" value="5" data-minutes> 分钟 <input type="checkbox" data-mark> 标记</label>
   </fieldset><button type="button" data-action="check">查看安排</button><p class="sr-feedback" role="status" aria-live="polite"></p></div>
   <figcaption>本站自拟计划；标记只存在本页，不代表真实完成，也不会被用来评分。</figcaption>`,
 'sr-evidence-check':()=>`<div data-sr-lab="evidence" class="sr-lab"><p>小林写出请求，表示没有数据会写不好，且暂时没有查看记录的权限。判断以下四句话。</p>
   <ol><li><label>他说没有数据会写不好 <select data-evidence><option value="">请选择</option><option value="observed">已看到或听到</option><option value="interpretation">有待核对</option></select></label></li>
   <li><label>他害怕老师批评 <select data-evidence><option value="">请选择</option><option value="observed">已看到或听到</option><option value="interpretation">有待核对</option></select></label></li>
   <li><label>他暂时没有查看记录的权限 <select data-evidence><option value="">请选择</option><option value="observed">已看到或听到</option><option value="interpretation">有待核对</option></select></label></li>
   <li><label>他不愿意继续修改 <select data-evidence><option value="">请选择</option><option value="observed">已看到或听到</option><option value="interpretation">有待核对</option></select></label></li></ol>
   <button type="button" data-action="check">核对分类</button><p class="sr-feedback" role="status" aria-live="polite"></p></div>
   <figcaption>人物与记录均为本站自拟；练习只区分所给信息和猜测，不能评价人的心理状态。</figcaption>`,
 'sr-choice-design':()=>`<div data-sr-lab="choice" class="sr-lab"><p>先决定这轮修改从哪里开始；选好后仍然可以修改。</p>
   <fieldset><legend>选择一个起点</legend><label><input type="radio" name="sr-choice" value="evidence"> 先查依据</label>
   <label><input type="radio" name="sr-choice" value="request"> 先调整请求</label><label><input type="radio" name="sr-choice" value="other"> 自己写一个起点</label><label><input type="radio" name="sr-choice" value="pause"> 暂时不选</label></fieldset>
   <label>自己的起点（可留空） <input data-field="own" type="text" maxlength="100"></label>
   <label>预留时间 <input type="range" min="5" max="20" step="1" value="10" data-field="duration"> <output data-duration>10</output> 分钟</label>
   <button type="button" data-action="check">查看选择</button><p class="sr-feedback" role="status" aria-live="polite"></p></div>
   <figcaption>本站自拟选择练习。选项和时间可改，不会保存、发送或测量自主性。</figcaption>`,
 'sr-help-choice':()=>`<div data-sr-lab="help" class="sr-lab"><p>选择本轮希望显示什么，然后写下自己想保留的下一步。</p>
   <fieldset><legend>本轮安排</legend><label><input type="radio" name="sr-help" value="question"> 给我一个问题</label><label><input type="radio" name="sr-help" value="example"> 看一条例句</label><label><input type="radio" name="sr-help" value="independent"> 先自己试</label></fieldset>
   <button type="button" data-action="show">显示所选安排</button><div class="sr-shown" role="status" aria-live="polite"></div>
   <label>我自己打算写或核对的一步 <textarea data-field="draft" rows="3" maxlength="250"></textarea></label>
   <button type="button" data-action="record">查看本轮记录</button><p class="sr-feedback" role="status" aria-live="polite"></p></div>
   <figcaption>全为本站模拟。记录只在页面内展示；它不能确认阅读，也无法发现屏幕外的帮助。</figcaption>`
};
function mount(root){
 if(root.dataset.srReady==='true')return;
 const status=root.querySelector('.sr-feedback');
 const seen=[];
 const selected=()=>root.querySelector('input[type="radio"]:checked')?.value||'';
 root.addEventListener('input',e=>{if(e.target.matches('[data-field="duration"]'))root.querySelector('[data-duration]').value=e.target.value;});
 root.addEventListener('click',e=>{
  const a=e.target.closest('button')?.dataset.action;if(!a)return;
  if(root.dataset.srLab==='plan'&&a==='check'){
   const inputs=[...root.querySelectorAll('[data-minutes]')];
   const numbers=inputs.map(x=>x.value.trim()===''?NaN:x.valueAsNumber);
   status.textContent=summarizePlan(numbers,[...root.querySelectorAll('[data-mark]')].map(x=>x.checked));
  }
  if(root.dataset.srLab==='evidence'&&a==='check')status.textContent=checkEvidence([...root.querySelectorAll('[data-evidence]')].map(x=>x.value));
  if(root.dataset.srLab==='choice'&&a==='check'){
   const base=choiceSummary(selected(),root.querySelector('[data-field="duration"]').valueAsNumber);
   const own=root.querySelector('[data-field="own"]').value.trim();
   status.textContent=base+(selected()==='other'&&own?` 自写起点：${own}`:'');
  }
  if(root.dataset.srLab==='help'&&a==='show'){
   const val=selected(), msg=helpReply(val); if(!msg){status.textContent='请先选择一种安排。';return;}
   root.dataset.shown=val;seen.push(val);root.querySelector('.sr-shown').textContent=msg;status.textContent='';
  }
  if(root.dataset.srLab==='help'&&a==='record')status.textContent=handoffText(root.dataset.shown||'',root.querySelector('[data-field="draft"]').value,seen);
 });
 root.dataset.srReady='true';
}
if(typeof document!=='undefined')for(const lab of document.querySelectorAll('[data-sr-lab]'))mount(lab);
