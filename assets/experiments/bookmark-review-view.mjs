import {policies, initialInput, specimen, execute, matches, checkpoint, bookmarkReview} from './bookmark-review.mjs?v=0.5.2';

export function bookmarkMarkup({label, options}) {
  const choose = (title, key, items) => label(title, '<select data-review="'+key+'">'+options(items)+'</select>');
  return '<div class="review-workbench"><div class="review-controls">'+
    choose('合并方法', 'policy', Object.fromEntries(Object.entries(policies).map(([id,p])=>[id,p.name])))+
    '<details class="review-input"><summary>改一改备份</summary><div class="review-fields">'+
    choose('导入的文章', 'identity', {new:'另一篇文章（B）',same:'原来那篇（A）'})+
    choose('导入记录的标题','title',{same:'仍叫《一次求助》',different:'换成《提示走哪一路》'})+
    choose('备份里出现几次','copies',{1:'一次',2:'连续两次'})+'</div></details></div>'+
    '<div class="review-ledger"><section><h3>书签夹</h3><ol data-review-kept></ol></section>'+
    '<section><h3>备份中的记录</h3><ol data-review-incoming></ol></section></div>'+
    '<p class="review-index" data-review-keys></p>'+
    '<details class="review-predict"><summary>猜一猜最终会留下几条</summary>'+
    choose('我的预测','prediction',{'':'暂不填写',1:'1 条',2:'2 条',3:'3 条'})+'</details>'+
    '<div class="row review-steps"><button type="button" data-review-back>退回一步</button>'+
    '<button type="button" class="primary" data-review-next>处理下一条</button>'+
    '<span data-review-count></span></div><div class="review-feedback" role="status" aria-atomic="true" data-review-feedback></div></div>';
}
function renderRows(list, rows, current) {
  list.replaceChildren(...rows.map((row, i) => {
    const item = document.createElement('li');
    const key = document.createElement('code');
    key.textContent = row.id;
    item.append(key, '《'+row.title+'》');
    if(i === current) item.setAttribute('aria-current','step');
    return item;
  }));
}
export function bookmarkView(ui, state, changed) {
  const restored = state && bookmarkReview.validate(state);
  let policy = restored ? state.scenarioId : 'title';
  let input = restored ? {...state.input} : {...initialInput};
  let step = restored ? state.step : 0;
  let prediction = restored ? state.prediction : null;
  const field = k => ui.get('[data-review="'+k+'"]');
  const back = ui.get('[data-review-back]'), next = ui.get('[data-review-next]');
  const feedback = ui.get('[data-review-feedback]');
  function render() {
    field('policy').value = policy;
    for (const key of Object.keys(input)) field(key).value = input[key];
    field('prediction').value = prediction ?? '';
    const sample = specimen(input);
    const frame = execute(policy,sample)[step];
    renderRows(ui.get('[data-review-kept]'),frame.kept,-1);
    renderRows(ui.get('[data-review-incoming]'),sample.incoming,step - 1);
    const byTitle = policies[policy].field === 'title';
    const keyLabel = byTitle ? '标题' : 'ID';
    ui.get('[data-review-keys]').textContent = '已登记的'+(byTitle ? keyLabel : ' ID')+'　'+frame.keys.join(' · ');
    back.disabled = step === 0;
    next.disabled = step === input.copies;
    ui.get('[data-review-count]').textContent = '已处理 '+step+' / '+input.copies;
    feedback.replaceChildren();
    const explain = document.createElement('p');
    if (step === 0) explain.textContent = '下一条是 '+sample.incoming[0].id+'。程序会查它的'+keyLabel+'。';
    else {
      const key = byTitle ? '《'+frame.key+'》' : frame.key;
      explain.textContent = frame.added ? key+' 还没登记，程序收下了这条书签。'+
        (policies[policy].remember ? '它也记下了这个'+keyLabel+'。' : '登记表仍只含导入前的 ID。') :
        key+' 已在登记表里，程序跳过了这条书签。';
    }
    feedback.append(explain);
    if (step === input.copies) {
      const result = document.createElement('p');
      const ok = matches(frame.kept,sample.expected);
      result.className = ok ? 'review-pass' : 'review-fail';
      const expected = sample.expected.map(row=>row.id).join('、');
      result.textContent = (ok ? '符合约定。' : '与约定不符。')+'应留下 '+expected+'，实际留下 '+frame.kept.map(row=>row.id).join('、')+'。'+
        (prediction ? '你预测会留下 '+prediction+' 条。' : '');
      feedback.append(result);
    }
    changed();
  }
  for (const key of ['policy','identity','title','copies']) field(key).addEventListener('change',()=>{
    if(key === 'policy') policy = field(key).value;
    else input[key] = key === 'copies' ? Number(field(key).value) : field(key).value;
    step = 0; prediction = null; render();
  });
  field('prediction').addEventListener('change',()=>{prediction=Number(field('prediction').value)||null;render();});
  if (prediction !== null) ui.get('.review-predict').open = true;
  if (restored && Object.keys(input).some(k=>input[k] !== initialInput[k])) ui.get('.review-input').open = true;
  next.addEventListener('click',()=>{step++;render();if(next.disabled)back.focus();});
  back.addEventListener('click',()=>{step--;render();if(back.disabled)next.focus();});
  return {render, reset(){policy='title'; input={...initialInput}; step=0; prediction=null; render();},
    snapshot:()=>checkpoint(policy,input,step,prediction)};
}
