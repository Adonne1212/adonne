import {countAttempts} from "./attempts.mjs?v=0.5.2";
import {searchCatalog} from './search.mjs?v=0.5.2';
import {allContent,topics} from './catalog.mjs?v=0.5.2';
const all=s=>[...document.querySelectorAll(s)],one=s=>document.querySelector(s);
function mark(el,v){el.setAttribute('aria-current',String(v))}
if(one('.wayfinder')){
 const routes=all('[data-track]').map(b=>b.dataset.track.split(','));
 const captions=['先读作答，再选一句提示。等助教进了教室，怎样知道学生独立做题时也有进步？','学生做了什么，哪里卡住了？换一种解释后，怎样检查理解？','教师选择解释、安排练习。推广之后，谁负责维护，谁来检验效果？'];
 const controls=all('[data-stop]');
 function select(i,track=-1,persist=true){
  if(!routes[track]?.includes(i))track=-1;
  const path=routes[track]||[];
  for(const el of all('[data-stop-note]'))el.hidden=el.dataset.stopNote!==i;
  for(const el of controls){
   el.setAttribute('aria-pressed',String(el.dataset.stop===i));
   el.classList.toggle('off-route',track>=0&&!path.includes(el.dataset.stop));
  }
  all('[data-track]').forEach((el,j)=>el.setAttribute('aria-pressed',String(track===j)));
  all('[data-orbit]').forEach((el,j)=>el.classList.toggle('lit',track===j));
  one('.track-caption').hidden=track<0;
  if(track>=0){
   const n=path.indexOf(i);
   one('[data-track-note]').textContent=captions[track];
   one('[data-ordinal]').textContent='第 '+(n+1)+' / '+path.length+' 站';
   const next=one('[data-track-next]');
   next.textContent=n===path.length-1?'回到起点 ↺':controls[+path[n+1]].textContent.trim()+' →';
   next.onclick=()=>select(path[(n+1)%path.length],track);
  }
  if(persist)history.replaceState({...history.state,track,star:i},'','#map-'+i);
 }
 for(const el of controls)el.onclick=()=>select(el.dataset.stop,all('[data-track]').findIndex(b=>b.getAttribute('aria-pressed')==='true'));
 all('[data-track]').forEach((el,i)=>el.onclick=()=>{
  if(el.getAttribute('aria-pressed')==='true')select(controls.find(b=>b.getAttribute('aria-pressed')==='true').dataset.stop);
  else select(routes[i][0],i);
 });
 const restore=()=>select(/^#map-[0-8]$/.test(location.hash)?location.hash.slice(-1):history.state?.star||'1',history.state?.track??-1,false);
 restore();window.addEventListener('popstate',restore);
}
if(one('.bench')){
 const swap=(scroll=false)=>{
   if(location.hash==='#classroom'||location.hash.startsWith('#practice-')){
    const aim=document.getElementById(location.hash.slice(1));
    if(aim?.matches('.classroom-index details'))aim.open=true;
    if(aim&&scroll)aim.scrollIntoView();
    return;
   }
   let id=location.hash.slice(7);
   if(!all('[data-bench]').some(el=>el.dataset.bench===id))id=one('[data-bench]').dataset.bench;
   for(const el of all('[data-bench]'))mark(el,el.dataset.bench===id);
   for(const el of all('[data-station]'))el.hidden=el.dataset.station!==id;
   if(scroll&&matchMedia('(max-width:800px)').matches)one('[data-station]:not([hidden])').scrollIntoView();
 };
 swap();window.addEventListener('hashchange',()=>swap(true));
 for(const el of all('[data-bench]'))el.onclick=ev=>{if(!ev.metaKey&&!ev.ctrlKey){ev.preventDefault();history.pushState(null,'',el.hash);swap(true)}};
}
if(one('.shelf')){
 const field=one('[data-index-filter]'), card=one('[data-card]'), drawer=one('.slip-drawer');
 const desktop=matchMedia('(min-width:901px)'), books=all('[data-book]');
 let visible=[],picked;
 function choose(item,save=false,expand=false){
  picked=item;
  for(const other of books){
   other.classList.toggle('chosen',other===item);
   other.open=other===item&&(!desktop.matches&&expand);
   const summary=other.querySelector('summary');
   if(desktop.matches){summary.setAttribute('aria-expanded',String(other===item));summary.setAttribute('aria-controls','catalogue-slip')}
   else{summary.removeAttribute('aria-expanded');summary.removeAttribute('aria-controls')}
  }
  drawer.hidden=!desktop.matches||!item;
  if(item){card.replaceChildren(item.querySelector('.slip').cloneNode(true));drawer.scrollTop=0}
  else card.replaceChildren();
  if(save){
   const url=new URL(location);
   if(item)url.searchParams.set('item',item.dataset.book);else url.searchParams.delete('item');
   history.replaceState(history.state,'',url);
  }
 }
 card.id='catalogue-slip';
 function paint(){
  const kind=all('[data-kind]').find(a=>a.hash===location.hash)?.dataset.kind||'全部';
  const query=field.value.trim().toLowerCase();
  const hits=new Set(searchCatalog(allContent,topics,{q:query,type:'source'}).map(r=>r.entry.id));
  for(const a of all('[data-kind]'))mark(a,a.dataset.kind===kind);
  visible=[];
  for(const s of all('[data-shelf]')){
   const rows=[];
   for(const item of s.querySelectorAll('details')){
    item.hidden=Boolean(query&&!hits.has(item.dataset.book)&&!item.textContent.toLowerCase().includes(query));
    if(!item.hidden)rows.push(item);
   }
   s.hidden=!rows.length||kind!=='全部'&&kind!==s.dataset.shelf;
   if(!s.hidden)visible.push(...rows);
  }
  one('.shelf output').textContent=visible.length?'共 '+visible.length+' 项资料':'未找到资料，请换一个词或类型。';
  const saved=new URLSearchParams(location.search).get('item');
  const target=visible.find(x=>x.dataset.book===saved);
  choose(target||visible[0],false,!!target);
 }
 function restore(){field.value=new URLSearchParams(location.search).get('q')||'';paint()}
 for(const book of books){
  const entry=book.querySelector('summary');
  entry.addEventListener('click',ev=>{
   ev.preventDefault();
   const expanded=book.open;
   choose(!desktop.matches&&expanded?null:book,true,!expanded);
   if(!desktop.matches&&!expanded&&book.getBoundingClientRect().top<0)book.scrollIntoView({block:'start'});
  });
  entry.onkeydown=ev=>{
   if(!desktop.matches||!['ArrowDown','ArrowUp','ArrowRight'].includes(ev.key))return;
   ev.preventDefault();
   if(ev.key==='ArrowRight'){choose(book,true);card.querySelector('a')?.focus();return}
   const row=visible[visible.indexOf(book)+(ev.key==='ArrowDown'?1:-1)];
   if(row){choose(row,true);row.querySelector('summary').focus()}
  };
 }
 drawer.addEventListener('keydown',ev=>{if(ev.key==='ArrowLeft')picked?.querySelector('summary').focus()});
 restore();
 if(picked&&new URLSearchParams(location.search).get('item')===picked.dataset.book&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
  if(picked.getBoundingClientRect().top>innerHeight*.65)picked.scrollIntoView({block:'start'});
 }
 window.addEventListener('popstate',restore);desktop.addEventListener('change',restore);
 field.oninput=()=>{const u=new URL(location);u.searchParams.delete('item');if(field.value)u.searchParams.set('q',field.value);else u.searchParams.delete('q');history.replaceState(history.state,'',u);paint()};
 for(const a of all('[data-kind]'))a.onclick=ev=>{
  if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
  ev.preventDefault();const u=new URL(location);u.hash=a.hash;u.searchParams.delete('item');history.pushState(null,'',u);paint();
 };
}
// Only choices in the illustrative diagrams are resumed. Keep private learning records separate.
const key='adonne-mechanism-v1:instruments';
let prefs={};
try{
 const x=JSON.parse(sessionStorage.getItem(key));
 if(x&&typeof x==='object'&&!Array.isArray(x))prefs=x;
}catch{}
function previous(name,count,fallback=0){
 const i=prefs[name];
 return Number.isInteger(i)&&i>=0&&i<count?i:fallback;
}
function remember(name,i){
 if(i===prefs[name])return;
 prefs[name]=i;
 try{sessionStorage.setItem(key,JSON.stringify(prefs))}catch{}
}
for(const box of all('[data-order]')){
 const btns=[...box.querySelectorAll('button:not([data-reverse])')];
 const count=box.dataset.order==='pfa-counts';
 const previousAnswers=previous('answers',4,1);
 btns.forEach((b,i)=>b.textContent=(previousAnswers & (2>>i))?'对':'错');
 function draw(){
  const xs=btns.map(el=>el.textContent);
  remember('answers',xs.reduce((n,x)=>n*2+Number(x==='对'),0));
  const {success:n,failure}=countAttempts(xs);
  btns.forEach((b,i)=>{b.setAttribute('aria-label','第 '+(i+1)+' 次，'+xs[i]+'，点击改变');b.dataset.good=xs[i]==='对'});
  box.lastElementChild.innerHTML=count?'<b>成功 '+n+' 次，失败 '+failure+' 次</b><p>下一题的计算使用 β + '+n+'γ + '+failure+'ρ。倒序后，两个计数保持不变。</p>':
  '<b>每一步带入的记录</b><div class="steps">'+xs.map((x,i)=>'<span>'+xs.slice(0,i+1).join(' · ')+'</span>').join('')+'</div>这里展开的是输入历史。网络用内部状态传递信息，图中没有模拟训练后的概率。';
 }
 box.onclick=e=>{const el=e.target.closest('button');if(!el)return;if(el.hasAttribute('data-reverse')){const rev=btns.map(b=>b.textContent).reverse();btns.forEach((b,i)=>b.textContent=rev[i])}else el.textContent=el.textContent==='对'?'错':'对';draw();for(const other of all('[data-order]')){if(other===box)continue;other.querySelectorAll('button:not([data-reverse])').forEach((b,i)=>b.textContent=btns[i].textContent);other.dispatchEvent(new Event('sync'))}};box.addEventListener('sync',draw);draw()
}
for(const box of all('[data-scores]')){
 const select=box.querySelector('select');
 select.selectedIndex=previous('dataset',select.options.length);
 const draw=()=>{
 remember('dataset',select.selectedIndex);
 const [a,b,x,y]=[[.069,.0147,.7343,.7285],[.1358,.0074,.8159,.8349],[.083,.0229,.8212,.8227]][select.selectedIndex];
 box.lastElementChild.innerHTML='<table><thead><tr><th>三次试验均值</th><th>DKT</th><th>DKT+</th></tr></thead><tbody>'+[['平均波动 w₁',a,b],['下一题 AUC',x,y]].map(([t,p,q])=>'<tr><th>'+t+'</th><td>'+p.toFixed(4)+'</td><td>'+q.toFixed(4)+'</td></tr>').join('')+'</tbody></table><b>波动减小，下一题的排序指标'+(y>x?'上升':'下降')+'了 '+Math.abs(y-x).toFixed(4)+'。</b>';
 };select.onchange=draw;draw()
}
import {branchResponse,graphs} from './experiments/hint-branches.mjs?v=0.5.2';
for(const group of all('[data-try]')){
 const buttons=[...group.children], output=group.nextElementSibling;
 function change(i){
  remember(group.dataset.try,i);
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  if(group.dataset.try==='denominator'){
   const d=Number(buttons[i].textContent);
   output.innerHTML='<div class="diverge dual">'+graphs.map(g=>{
    const x=branchResponse(g.paths,d,0);
    return `<div class="${g.paths.includes(d)?'':'miss'}"><strong>${g.title}</strong><p>${x.feedback}</p><p>下一步<br>${x.next}</p></div>`;
   }).join('')+'</div><p>两张图使用本站通分示例。</p>';
  } else if(group.dataset.try==='intervene'){
   const k=['wait','explain','diagnose'][i];
   output.innerHTML='<div class="diverge">'+[cases.exploration,cases.confusion].map(x=>`<div><strong>${x.title}</strong><p>${x[k][0]}</p></div>`).join('')+'</div>';
  } else if(group.dataset.try==='transactions'){
   output.innerHTML='<div class="diverge">'+['错 → 求助 → 错 → 对','错 → 错 → 求助 → 对'].map((x,j)=>`<div><strong>轨迹 ${j?'B':'A'}</strong><p>${i?'两次错、一次求助、一次对':x}</p><p>求助后首次提交　<b>${i?'未知':j?'正确':'错误'}</b></p></div>`).join('')+'</div>';
  } else {
   output.innerHTML=`<div class="diverge"><div><strong>${i===0?'文字提示':'子问题'}</strong><p>完成标记　${i===1?'0.5':'1'}</p></div><div class="${i===1?'miss':''}"><strong>${i===1?'下一项仍锁定':'下一项可用'}</strong><p>${['打开就满足解锁条件。','打开只走到一半。','答对后满足解锁条件。'][i]}</p></div></div>`;
  }
 }
 buttons.forEach((b,i)=>b.onclick=()=>change(i));change(previous(group.dataset.try,buttons.length));
}
for(const range of all('[data-days]')){
 const box=range.closest('.specimen');
 range.value=previous('interval',+range.max+1,2);
 const update=()=>{
  remember('interval',+range.value);
  const d=+range.value,p=2**(-d/2),x=10+300*d/8,y=122-116*p;
  box.querySelector('circle').setAttribute('cx',x);
  box.querySelector('circle').setAttribute('cy',y);
  box.querySelector('[data-guide]').setAttribute('d',`M${x} 122V${y}H10`);
  box.querySelector('output').textContent=+(100*p).toFixed(2)+'%';
  box.querySelector('b').textContent=d+' 天';
 };update();range.oninput=update;
}

if(one('.scope')){
 const range=one('[data-time]'),y=t=>1-Math.exp(-.68*t)*Math.cos(Math.PI*t/2);
 const xPoint=t=>26+t*52.5,yPoint=t=>184-112*y(t);
 const samples=Array.from({length:801},(_,i)=>i/100);
 const last=samples.findLast(t=>Math.abs(y(t)-1)>.05);
 const settles=(Math.floor(last*20)+1)/20;
 one('[data-wave]').setAttribute('d',samples.map(t=>[xPoint(t).toFixed(2),yPoint(t).toFixed(2)].join(' ')).join('L').replace(/^/,'M'));
 function read(){
  const t=+range.value,x=xPoint(t);
  one('[data-sample]').setAttribute('cx',x);one('[data-sample]').setAttribute('cy',yPoint(t));
  one('[data-readline]').setAttribute('d','M'+x+' 8V184');
  one('[data-seconds]').textContent=+t.toFixed(2)+' s';
  all('[data-spot]').forEach(b=>b.setAttribute('aria-pressed',String(t===(b.dataset.spot==='cross'?1:settles))));
  const note=t===1?'刚经过目标线，随后还会离开误差带。':t>=settles?'从这里到图末，曲线一直留在误差带内。':Math.abs(y(t)-1)>.05?'此时还在误差带外。':'暂时进入了误差带，稍后还会离开。';
  one('[data-sample-note]').textContent='读数 '+y(t).toFixed(3)+'。'+note;
 }
 range.oninput=read;
 for(const b of all('[data-spot]'))b.onclick=()=>{range.value=b.dataset.spot==='cross'?1:settles;read()};
 one('[data-station=intervention-lab] [data-reset]').addEventListener('click',()=>{range.value=1;read()});
 read();
}
import {cases} from './experiments/intervention.mjs?v=0.5.2';
for(const box of all('[data-lens]')){
 const buttons=[...box.children],out=box.nextElementSibling;
 function show(btn){
  remember(box.dataset.lens,buttons.indexOf(btn));
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  const v=JSON.parse(btn.dataset.values);
  out.replaceChildren();
  if(box.dataset.lens==='help-tutor-timing'){
   out.innerHTML=v.map((x,j)=>`<div class="ruler"><span>${j?'超过七秒':'七秒内'}</span><div><i style="width:${x}"></i></div><b>${x}</b></div>`).join('');
  } else if(box.dataset.lens==='codeaid-debugging'){
   let count=0,run=0,best=0;
   out.innerHTML='<div class="sample-sequence">'+v.map(x=>{
    run=x>10?run+1:0;count+=x>10?1:0;best=Math.max(best,run);
    return `<span class="${x>10?'high':''}">${x}</span>`;
   }).join('')+'</div>'+`累计超过 10 的有 ${count} 次，最长连续 ${best} 次。${best>=3?'两个程序都提醒。':'只看总数会误报。'}`;
  } else if(box.dataset.lens==='help-that-tests'){
   out.innerHTML=`<div class="timeaxis"><span style="margin-left:${v[0]*20}%">${v[0]/10} s</span><span>0.5 s</span></div><div class="clock-line"><div style="margin-left:${v[0]*20}%"></div></div><b>经过的时间为 0.5 − ${v[0]/10} = ${(5-v[0])/10} 秒。</b>`;
  } else {
   const lead=document.createElement('strong');lead.textContent=v[0];out.append(lead,document.createTextNode(v[1]));
  }
 }
 buttons.forEach(b=>b.onclick=()=>show(b));show(buttons[previous(box.dataset.lens,buttons.length)]);
}
