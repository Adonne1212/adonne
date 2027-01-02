// One straight road. Turning around decreases distance from home but never subtracts steps.
export function logWalk(turn=0){
  if(!Number.isInteger(turn)||turn<0||turn>60||turn%10)throw RangeError('折返距离须在 0 至 60 米之间，每档 10 米');
  return [[0,0,0],[2,100,100],[3,100+turn,100+turn],[4,100,100+2*turn],[6,200,200+2*turn]];
}
const choose=(home,cumulative,kind)=>kind==='home'?home:cumulative;
export function trace(turn,kind,hidden){
 const r=logWalk(turn),known=r.filter(([t])=>!hidden||t!==3);
 const points=known.map(([t,h,d])=>[t,choose(h,d,kind)]);
 const delta=points.find(p=>p[0]===4)[1]-100;
 let note='';
 if(hidden){
  if(kind==='home')note='两端都离家 100 米。只看这两个离家距离，既可能一直停着，也可能走出去后折返。展开数据表，可以对照累计路程。';
  else if(delta>0)note=`两端的累计路程相差 ${delta} 米，说明中间走过。只看这两个读数，不能确定他在哪里或何时折返。`;
  else note='累计路程不会减少。假设读数精确，两端都是 100 米，就能判断中间累计路程没有增加。';
 }else if(!turn)note='这一回，小夏在离家 100 米处停了两分钟。试着让他再向外走 30 米才掉头，比较两种读数。';
 else if(kind==='home')note=`他走到离家 ${100+turn} 米处后折返。两分钟里累计走了 ${turn*2} 米，最后又回到离家 100 米处。`;
 else note=`向外走 ${turn} 米，再走回 ${turn} 米，累计路程增加了 ${turn*2} 米。之后继续走，读数会接着增加。`;
 return {points,note,delta};
}
const px=t=>57+t*71,py=v=>253-v*.64;
export function chart(turn=0,kind='total',hidden=false){
 const {points,note}=trace(turn,kind,hidden);
 const axis=choose('离家距离','累计路程',kind);
 const path=points.map(([t,v],i)=>`${!i||hidden&&t===4?'M':'L'}${px(t)} ${py(v)}`).join(' ');
 const desc=points.map(([t,v])=>t+' 分钟 '+v+' 米').join('，');
 const ticks=[0,100,200,300];
 return `<svg class="road-chart" viewBox="0 0 520 315" role="img" aria-label="横轴为时间，纵轴为${axis}。${desc}。${hidden?'第 2 到第 4 分钟之间的记录已遮住。':''}">
 <rect x="${px(2)}" y="37" width="142" height="216" fill="#dfb36c" opacity=".16"/>
 <g stroke="#c5c7b8" stroke-width="1">${ticks.map(n=>`<path d="M57 ${py(n)}H493"/>`).join('')}
 ${[0,1,2,3,4,5,6].map(n=>`<path stroke-dasharray="3,4" d="M${px(n)} 37V253"/>`).join('')}</g>
 <path fill="none" stroke="#385a4d" stroke-width="1.75" d="M57 35V253H496"/>
 <g fill="#234c40" font-size="17">${ticks.map(n=>`<text x="46" y="${py(n)+6}" text-anchor="end">${n}</text>`).join('')}
 ${[0,1,2,3,4,5,6].map(t=>`<text text-anchor="middle" x="${px(t)}" y="277">${t}</text>`).join('')}
 <text x="44" y="24">${axis}（米）</text><text x="492" y="303" text-anchor="end">时间（分钟）</text></g>
 <path d="${path}" stroke="#104a3b" stroke-width="4" fill="none" stroke-linejoin="round"/>
 ${hidden?`<text x="270" y="158" font-size="28" text-anchor="middle" fill="#9c3219">?</text>`:`<path d="M199 189 L270 ${py(100+turn)} L341 ${py(100+choose(0,turn*2,kind))}" fill="none" stroke="#c2411d" stroke-width="5"/>`}
 ${points.map(([t,v])=>`<circle cx="${px(t)}" cy="${py(v)}" r="5.8" stroke-width="2" stroke="#fffaf1" fill="${t>=2&&t<=4?'#ad3919':'#104a3b'}"/>`).join('')}
 </svg>
 <p class="road-note" role="status">${note}</p>`;
}
export function table(turn,hidden){
 return `<table><caption>同一时刻的两种读数</caption><thead><tr><th scope="col">时间</th><th scope="col">离家距离</th><th scope="col">累计路程</th></tr></thead><tbody>${logWalk(turn).map(([t,h,d])=>`<tr><th scope="row">${t} 分钟</th><td>${hidden&&t===3?'已遮挡':h+' 米'}</td><td>${hidden&&t===3?'已遮挡':d+' 米'}</td></tr>`).join('')}</tbody></table>`;
}
if(typeof document!=='undefined'){
 const form=document.querySelector('[data-journey-graph]');
 if(form){
  const draw=()=>{
   const meters=Number(form.elements.turn.value),mode=form.elements.measure.value,hidden=form.elements.cover.checked;
   form.querySelector('output').value=meters+' 米';
   const inside=document.createElement('template');
   inside.innerHTML=chart(meters,mode,hidden);
   form.querySelector('svg').replaceWith(inside.content.querySelector('svg'));
   form.querySelector('[role="status"]').textContent=inside.content.querySelector('[role="status"]').textContent;
   form.querySelector('[data-table]').innerHTML=table(meters,hidden);
  };
  form.addEventListener('input',draw);
  form.addEventListener('reset',()=>requestAnimationFrame(draw));
  form.addEventListener('submit',e=>e.preventDefault());
  form.querySelector('fieldset').hidden=false;
  window.addEventListener('pageshow',draw);
  draw();
 }
}
// Reuse the site's local reading history. Nothing is written by the overview.
export function progressFor(ids,progress){
 const state=new Map(progress.map(row=>[row.articleId,row.status]));
 const done=ids.filter(id=>state.get(id)==='complete');
 const resume=ids.find(id=>state.get(id)==='reading')||ids.find(id=>!done.includes(id));
 return {done,resume,state};
}
if(typeof document!=='undefined'&&document.querySelector('[data-road-return]')){
 import('./personal.mjs?v=0.5.3').then(({personal})=>{
  const entries=[...document.querySelectorAll('[data-road-read]')];
  const box=document.querySelector('[data-road-return]');
  function update(){
   let progress=[];
   try{progress=personal.read().progress}catch{}
   const {done,resume,state}=progressFor(entries.map(link=>link.dataset.roadRead),progress);
   for(const a of entries){
    const mark=a.querySelector('span small'),value=state.get(a.dataset.roadRead);
    mark.textContent=value==='complete'?'已读完':value==='reading'?'阅读中':'';
    mark.hidden=!mark.textContent;
   }
   box.hidden=!done.length&&!entries.some(a=>state.has(a.dataset.roadRead));
   if(box.hidden)return;
   const next=entries.find(a=>a.dataset.roadRead===resume);
   box.textContent=`本机已读完 ${done.length} / ${entries.length} 篇　`;
   const link=document.createElement('a');
   link.href=next?.href||'#case-study';
   link.textContent=next?'接着读 · '+next.querySelector('span').firstChild.textContent:'试一堂模拟课 →';
   box.append(link);
  }
  update();
  window.addEventListener('pageshow',update);
  personal.subscribe(update);
 }).catch(()=>{});
}
