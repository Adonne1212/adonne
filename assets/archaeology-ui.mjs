import {basePath} from './catalog.mjs?v=0.5.2';
import {moodleScores,bktCounts,emailRounds} from './mechanism-model.mjs?v=0.5.2';

const get=(root,selector)=>root.querySelector(selector);
const all=(root,selector)=>[...root.querySelectorAll(selector)];
const set=(root,selector,value)=>{get(root,selector).textContent=value;};
const storageKey='adonne-mechanism-v1:';
function readState(kind,defaults) {
  try {
    const saved=JSON.parse(sessionStorage.getItem(storageKey+kind));
    if (!saved || typeof saved!=='object') return {...defaults};
    return Object.fromEntries(Object.entries(defaults).map(([key,value])=>[key,
      Number.isInteger(saved[key]) && saved[key]>=0 && saved[key]<=(key==='stage'?2:100) && (key==='stage'||saved[key]%5===0) ? saved[key] : value]));
  } catch { return {...defaults}; }
}
function saveState(kind,state) {
  try { sessionStorage.setItem(storageKey+kind,JSON.stringify(state)); } catch {}
}
function mountMechanism(root) {
  const kind=root.dataset.mechanism;
  const defaults=kind==='moodle'?{penalty:25,stage:2}:kind==='bkt'?{guess:20}:{stage:0};
  let state=readState(kind,defaults);
  const draw=()=>{
    if(kind==='moodle'){
      const {lin,xu}=moodleScores(state.penalty,state.stage);
      const format=n=>n===null?'—':String(Math.round(n*100)/100);
      set(root,'[data-value]',format(state.penalty/100));
      get(root,'[name=penalty]').value=state.penalty;
      for(const [name,grade] of Object.entries({lin,xu})){
        set(root,'[data-'+name+']',format(grade));
        get(root,'[data-'+name+']').parentElement.style.setProperty('--fill', (grade??0)*100+'%');
        get(root,'[data-bar="'+name+'"]').style.width=(grade??0)*100+'%';
      }
      for(const [name,step,label] of [['lin',1,'✓ 第一次答对'],['xu1',1,'× 第一次答错'],['xu2',2,'✓ 第二次答对']]){
          const element=get(root,'[data-attempt="'+name+'"]');
          element.classList.toggle('not-yet',state.stage<step);
          element.textContent=state.stage<step?'尚未提交':label;
      }
      set(root,'[data-formula]',state.stage===2?'1 − 1 × '+format(state.penalty/100)+' = '+format(xu):'等待小许提交正确答案');
      set(root,'[data-result]',state.stage===0?'还没有提交。下一步同时查看两人的首次尝试。':state.stage===1?'小林首次答对，记 1 分；小许首次答错，还可以重试。':state.penalty===0?'两个人都是 1 分，但小许经历过一次错误。':'小许多用一次尝试，少得 '+format(state.penalty/100)+' 分。');
      get(root,'[data-action=next]').disabled=state.stage===2;
    } else if(kind==='bkt'){
      const {cells,known,total,posterior}=bktCounts(state.guess);
      get(root,'[name=guess]').value=state.guess;
      set(root,'[data-value]',state.guess+'%');
      const colors=['known-correct','known-wrong','unknown-correct','unknown-wrong'];
      const fragment=document.createDocumentFragment();
      cells.forEach(({count},i)=>{
        set(root,'[data-count="'+i+'"]',count);
        for(let j=0;j<count;j++){
          const cell=document.createElement('i');cell.className='person '+colors[i];fragment.append(cell);
        }
      });
      get(root,'[data-population]').replaceChildren(fragment);
      set(root,'[data-posterior]',Math.round(posterior*100)+'%');
      set(root,'[data-fraction]',known+' ÷ ('+known+' + '+cells[2].count+')');
      set(root,'[data-total]',total+' 人答对，其中 '+known+' 人已掌握。');
      get(root,'[data-known-bar]').style.width=(posterior*100)+'%';
      get(root,'[data-guess-bar]').style.width=((1-posterior)*100)+'%';
      set(root,'[data-result]','答对的 '+total+' 人中，18 人原本已掌握、'+cells[2].count+' 人尚未掌握。比例为 '+(posterior*100).toFixed(1)+'%。');
    } else {
      const {threads,requests}=emailRounds(state.stage);
      for(const el of all(root,'[data-round],[data-path]')){
        const waiting=state.stage<Number(el.dataset.round||el.dataset.path);
        el.classList.toggle('not-yet',waiting);
        if(el.matches('.mail-event,.run-event'))el.querySelector('span').textContent=waiting?'等待检查':el.matches('.mail-event')?'✉ 邮件 A':'rollback';
      }
      get(root,'[data-thread]').classList.toggle('not-yet',state.stage===0);
      set(root,'[data-thread]',state.stage===0?'尚未创建':'线程 T');
      set(root,'[data-discoveries]',state.stage);
      set(root,'[data-threads]',threads);
      set(root,'[data-requests]',requests);
      const next=get(root,'[data-action=next]');
      next.disabled=state.stage===2;
      next.textContent=['执行第一轮检查','执行第二轮检查','两轮已结束'][state.stage];
      set(root,'[data-result]',['开始第一轮检查，观察同一封信怎样进入线程。','邮件 A 映射为线程 T，提交第 1 次创建运行请求。','第二轮仍发现邮件 A，映射到同一个线程 T；创建运行请求增至 2 次，旧运行清理调用为 0。'][state.stage]);
    }
    saveState(kind,state);
  };
  root.addEventListener('input',event=>{
    if(event.target.matches('input[type=range]')){
      state[event.target.name]=Number(event.target.value);
      draw();
    }
  });
  root.addEventListener('click',event=>{
    const control=event.target.closest('[data-action]');
    if(!control)return;
    if(control.dataset.action==='replay')state.stage=0;
    else if(control.dataset.action==='next')state.stage=Math.min(2,state.stage+1);
    draw();
  });
  draw();
  window.addEventListener('pageshow',event=>{if(event.persisted){state=readState(kind,defaults);draw();}});
}

export function mountArchaeology() {
  for(const root of document.querySelectorAll('[data-mechanism]'))mountMechanism(root);
  const advanced=document.querySelector('.advanced-mechanism');
  const query=new URLSearchParams(location.search);
  if(advanced&&(query.get('lab')==='bkt-evidence'||location.hash==='#one-observation'))advanced.open=true;
  const explorer=document.querySelector('[data-archaeology-tree]');
  if(!explorer){
    try{document.documentElement.classList.toggle('archaeology-motion-off',sessionStorage.getItem(storageKey+'motion')==='false');}catch{}
    return;
  }
  const panels=all(explorer,'[data-node-panel]'), links=all(explorer,'[data-node-link]');
  const branchDetails=all(explorer,'[data-branch]');
  const motion=get(explorer,'[data-motion]');
  let active, picked, face='run';
  function viewUrl(node,view){
    const url=new URL(location.href);
    url.hash='node-'+node;
    if(view==='run')url.searchParams.delete('view');
    else url.searchParams.set('view',view);
    return url;
  }
  function turn(next,save=true){
    face=next==='compare'&&!picked?'run':next;
    for(const b of all(explorer,'[data-face-btn]'))b.setAttribute('aria-pressed',String(b.dataset.faceBtn===face));
    for(const row of all(explorer,'[data-face]'))row.hidden=row.dataset.face!==face;
    for(const p of all(explorer,'[data-pair]'))p.hidden=face!=='compare'||p!==picked;
    if(face==='compare'){
      for(const a of all(picked,'.spread a[href*="/sources/"]')){
        const source=new URL(a.href);
        source.searchParams.set('from',basePath+'/archaeology/?view=compare#node-'+active);
        a.href=source.href;
      }
    }
    if(save)history.replaceState({...history.state,viewFace:face,focusCase:active},'',viewUrl(active,face));
  }
  for(const button of all(explorer,'[data-face-btn]'))button.onclick=()=>turn(button.dataset.faceBtn);

  function setMotion() {
    explorer.classList.toggle('no-motion',!motion.checked);
    document.documentElement.classList.toggle('archaeology-motion-off',!motion.checked);
    try {sessionStorage.setItem(storageKey+'motion',String(motion.checked));}catch {}
  }
  try {motion.checked=sessionStorage.getItem(storageKey+'motion')!=='false';}catch {}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)motion.checked=false;
  setMotion();
  motion.addEventListener('change',setMotion);
  function select(node,{scroll=false,historyEntry=false}={}) {
    const panel=panels.find(row=>row.dataset.nodePanel===node);
    if(!panel)return;
    active=node;
    for(const row of panels)row.hidden=row!==panel;
    for(const link of links){
      if(link.dataset.nodeLink===node)link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    const group=links.find(link=>link.dataset.nodeLink===node)?.closest('[data-branch]');
    if(group){
      for(const g of branchDetails)g.hidden=g!==group;
      for(const el of all(explorer,'[data-line]'))el.setAttribute('aria-current',String(el.dataset.line===group.id));
      const pairs=all(explorer,'[data-pair]');
      picked=pairs.find(el=>el.dataset.pair.split(' ')[0]===node)||pairs.find(el=>el.dataset.pair.split(' ').includes(node));
      const requested=new URLSearchParams(location.search).get('view');
      turn(!historyEntry&&['compare','doc'].includes(requested)?requested:'run',false);
    }
    if(historyEntry){
      const url=viewUrl(node,'run');
      history.pushState({...history.state,archaeologyNode:node,focusCase:node,viewFace:"run"},'',url);
    }
    if(scroll && (matchMedia('(max-width: 760px)').matches||panel.getBoundingClientRect().top<0)){
      stage.scrollIntoView({block:'start',behavior:motion.checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'});
      get(panel,'[data-face]:not([hidden]) h2')?.focus({preventScroll:true});
    }
  }
  const selectLocation=()=>{
    const hash=location.hash.slice(1);
    if(hash==='problem-tree'&&active)return;
    if(hash.startsWith('node-')&&panels.some(row=>row.dataset.nodePanel===hash.slice(5)))select(hash.slice(5));
    else {
      const group=branchDetails.find(row=>row.id===hash);
      select(group?.querySelector('[data-node-link]')?.dataset.nodeLink||panels[0].dataset.nodePanel);
    }
  };
  selectLocation();
  // Direct article/source links select a node. Normal history navigation keeps native restoration.
  if(location.hash.startsWith('#node-')&&matchMedia('(max-width: 760px)').matches&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
    requestAnimationFrame(()=>get(explorer,'.archaeology-stage').scrollIntoView({block:'start',behavior:'instant'}));
  }
  window.addEventListener('popstate',selectLocation);
  window.addEventListener('hashchange',selectLocation);
  explorer.addEventListener('click',event=>{
    if(event.target.closest('.mobile-tree-return')){
      event.preventDefault();
      get(explorer,'.problem-tree').scrollIntoView({block:'start',behavior:motion.checked?'smooth':'auto'});
      get(explorer,'[data-line][aria-current=true]')?.focus({preventScroll:true});
      return;
    }
    const link=event.target.closest('[data-node-link],[data-next-node]');
    if(!link||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    const node=link.dataset.nodeLink||link.dataset.nextNode;
    if(node===active&&face!=='run')turn('run');
    select(node,{scroll:!link.hasAttribute('data-line'),historyEntry:node!==active});
    if(link.dataset.line&&matchMedia('(max-width:800px)').matches)get(explorer,'.cases-nav').scrollIntoView();

  });
  const stage=get(explorer,'.archaeology-stage');
  stage.addEventListener('pointermove',event=>{
    if(!motion.checked||event.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const r=stage.getBoundingClientRect();
    stage.style.setProperty('--glow-x',event.clientX-r.left+'px');
    stage.style.setProperty('--glow-y',event.clientY-r.top+'px');
  });
}
