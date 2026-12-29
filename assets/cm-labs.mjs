// A deterministic teaching model. It does not execute LangGraph or persist data.
const correction='上次助教说“正确”是误判；先在等式两边减去 5。';
const clone=messages=>messages.map(row=>({...row}));
export function createStore(){
 const a1=[{id:'s1',author:'学生 A',text:'我写下 3x=17+5。'},{id:'a1',author:'助教',text:'这一步是对的。'}];
 return {next:3,head:'A2',snapshots:{
  A1:{id:'A1',thread:'A',parent:null,messages:clone(a1),kind:'正式历史'},
  A2:{id:'A2',thread:'A',parent:'A1',messages:[...clone(a1),{id:'s2',author:'学生 A',text:'我写反了，应该先减 5。'}],kind:'正式版本'},
  B1:{id:'B1',thread:'B',parent:null,messages:[{id:'b1',author:'学生 B',text:'我写下 3x=12。'},{id:'b2',author:'助教',text:'这一步是对的。'}],kind:'另一线程'}
 }};
}
export function updateStore(store,parentId,mode,allowBranch){
 if(!['append','replace','remove'].includes(mode)||typeof allowBranch!=='boolean')throw Error('invalid operation');
 const base=store.snapshots[parentId];
 if(!base)return {store,status:'missing',message:'找不到所选快照，没有写入。'};
 if(base.thread!=='A')return {store,status:'wrong-thread',message:'本次更正属于学生 A。所选快照属于 B，已拒绝写入。'};
 const stale=parentId!==store.head;
 if(stale&&!allowBranch)return {store,status:'stale',message:`所选 ${parentId} 不是当前正式版本 ${store.head}。先比较差异，或明确选择历史分支。`};
 const messages=clone(base.messages),i=messages.findIndex(m=>m.id==='a1');
 if((mode==='replace'||mode==='remove')&&i<0)return {store,status:'missing-message',message:'这个快照没有 a1，不能替换或移除。'};
 const id='A'+store.next;
 if(mode==='append')messages.push({id:'r'+store.next,author:'教师更正',text:correction});
 if(mode==='replace')messages[i]={id:'a1',author:'教师更正',text:correction};
 if(mode==='remove')messages.splice(i,1);
 const result={id,thread:'A',parent:parentId,messages,kind:stale?'历史分支预览':'正式版本'};
 const snapshots={...store.snapshots,[id]:result};
 if(!stale)snapshots[parentId]={...base,kind:'正式历史'};
 const next={next:store.next+1,head:stale?store.head:id,snapshots};
 return {store:next,status:stale?'branch':'committed',message:stale?`已从 ${parentId} 生成 ${id} 分支预览；正式版本仍是 ${store.head}。`:`已从 ${parentId} 生成正式版本 ${id}。`};
}
function list(snapshot){
 return `<p><b>${snapshot.id}</b> · ${snapshot.kind}${snapshot.parent?` · 父版本 ${snapshot.parent}`:''}</p><ol>${snapshot.messages.map(m=>`<li><b>${m.id} · ${m.author}</b><span>${m.text}</span></li>`).join('')}</ol><p>当前视图 ${snapshot.messages.length} 条消息。</p>`;
}
function display(store,selected,status){
 const current=store.snapshots[store.head],chosen=store.snapshots[selected];
 return `<p><strong>${status}</strong></p><div class="cm-columns"><section><h4>学生 A 的正式版本</h4>${list(current)}</section><section><h4>所选快照</h4>${list(chosen)}</section></div>`;
}
function figure(){
 const store=createStore();
 return `<div data-cm-lab="cm-restore"><p>这次教师更正属于学生 A。先选一种处理方式，提交后看看原话还在不在。重置可从 A2 重试。再试试旧版本 A1 和学生 B 的 B1。</p><div class="cm-controls"><label>读取的快照<select name="snapshot"><option value="A2">A2 · 学生 A 的正式版本</option><option value="A1">A1 · 学生 A 的旧版本</option><option value="B1">B1 · 学生 B 的线程</option></select></label><label>处理助教的误判 a1<select name="mode"><option value="append">用新 ID 追加教师更正</option><option value="replace">用相同 ID 替换 a1</option><option value="remove">移除 a1</option></select></label></div><label class="cm-check"><input type="checkbox" name="branch">允许从旧版本创建预览分支</label><div class="cm-actions"><button type="button" data-cm-action="commit">提交本次更正</button><button type="button" data-cm-action="reset">重置演示</button></div><div class="cm-result" role="status" aria-live="polite">${display(store,'A2','当前正式版本是 A2。')}</div></div><figcaption>自编记录与本地单线程模拟。消息按 ID 合并的规则参考固定版本源码；版本拒绝、归属检查和预览分支是本站添加的应用规则，不代表 LangGraph 自动提供授权或原子保护。刷新页面会清空演示。</figcaption>`;
}
export const cmFigures={'cm-restore':figure};
export function mountCmLab(root){
 if(root.dataset.cmReady==='true')return;
 let store=createStore(),status='当前正式版本是 A2。';
 const select=root.querySelector('[name="snapshot"]'),mode=root.querySelector('[name="mode"]'),branch=root.querySelector('[name="branch"]'),result=root.querySelector('.cm-result');
 function draw(selected){
  select.innerHTML=Object.values(store.snapshots).map(s=>`<option value="${s.id}">${s.id} · 学生 ${s.thread} · ${s.kind}</option>`).join('');
  select.value=selected;result.innerHTML=display(store,selected,status);
 }
 root.addEventListener('change',()=>{status='正在查看所选快照；尚未提交。';draw(select.value);});
 root.addEventListener('click',event=>{
  const action=event.target.closest('[data-cm-action]')?.dataset.cmAction;if(!action)return;
  if(action==='reset'){store=createStore();status='演示已重置。';branch.checked=false;mode.value='append';draw('A2');return;}
  if(action==='commit'){
   const selected=select.value,previous=store.next;
   const response=updateStore(store,selected,mode.value,branch.checked);store=response.store;status=response.message;
   draw(response.status==='committed'||response.status==='branch'?'A'+previous:selected);
  }
 });
 root.dataset.cmReady='true';draw('A2');
}
if(typeof document!=='undefined')for(const root of document.querySelectorAll('[data-cm-lab]'))mountCmLab(root);
