// This activity is a deterministic, authored case; it does not call a model or store answers.
export const initialCase=()=>({step:'listen',opening:null,axis:false,middle:false,judgment:null,followup:null});
const openings={
 ask:'小岚说：“我是指第 2 分钟到第 4 分钟。”',
 point:'小岚说：“对，我说的是第 2 分钟到第 4 分钟。”',
 tell:'小岚说：“我指第 2 分钟到第 4 分钟。可是，为什么一定是停下？”'
};
const tests={
 independent:'小岚独自看新表后说：“这两分钟走了 0 米，因为累计路程一直是 40 米。”',
 leading:'你先问“这一段也是停下，对吗？”小岚回答：“对。”',
 confirm:'你问“现在懂了吗？”小岚回答：“懂了。”'
};
export function updateCase(state,action){
 if(action==='reset')return initialCase();
 if(action==='back-listen'&&state.step==='evidence')return {...state,step:'listen'};
 if(action==='back-evidence'&&['followup','review'].includes(state.step))return {...state,step:'evidence',followup:null};
 if(action==='back-followup'&&state.step==='review')return {...state,step:'followup'};
 if(state.step==='listen'&&Object.hasOwn(openings,action))return {...initialCase(),step:'evidence',opening:action};
 if(state.step==='evidence'){
  if(action==='axis')return {...state,axis:true,judgment:null};
  if(action==='middle')return {...state,middle:true,judgment:null};
  if(['stopped','undetermined','moving'].includes(action))return {...state,judgment:action};
  if(action==='continue'&&state.judgment)return {...state,step:'followup',followup:null};
 }
 if(state.step==='followup'&&Object.hasOwn(tests,action))return {...state,step:'review',followup:action};
 return state;
}
export function judgmentNote(state){
 if(state.judgment==='stopped')return '仅凭照片上的两个相同读数，不能断言一直停着。先核对纵轴和中间记录。';
 if(state.judgment==='moving')return state.axis&&state.middle?'有依据。纵轴是离家距离，3 分钟时变为 130 米，行人曾离开原位置。':'结论可能对，但当前展示的证据还不足以支持它。请核对纵轴及中间记录。';
 if(state.judgment==='undetermined')return state.axis&&state.middle?'现在已有更多证据：3 分钟时离家 130 米，因而这段时间并非一直停着。':'可以。只凭目前可见的信息，无法断定这两分钟一直停着。';
 return '';
}
export function caseFeedback(s){
 const first={ask:'你先问小岚说的是哪一段。第 2 到第 4 分钟，是她自己指出来的。',point:'你先提出“2 到 4 分钟”，小岚确认了指向，但这一步已经由你给出。',tell:'你先说了“停下”。小岚后来指出了时间段，也追问了一句，为什么一定是停下？'}[s.opening]||'尚未记录开头的选择。';
 const evidence=s.axis&&s.middle?'你查了纵轴和中间读数。离家距离从 100 米变为 130 米再回到 100 米，不能说一直停着。':s.axis?'你确认了纵轴是离家距离，但没查看中间记录。两端相同仍不能证明一直停着。':s.middle?'你看了中间读数，但还没确认纵轴含义。数字变化需要放回轴上解释。':'你没有核对纵轴和中间记录。两端各是 100 米，仍不能认定一直停着。';
 let decision='';
 if(s.judgment==='stopped')decision='你曾判定整段停下，这超出了当时证据。';
 if(s.judgment==='moving')decision=s.axis&&s.middle?'你用纵轴与中间读数支持了“中间曾走动”。':'你选中了“中间曾走动”，但所看的证据不足以支持这个判断。';
 if(s.judgment==='undetermined')decision=s.axis&&s.middle?'你仍选择无法判断，但已查到的中间读数其实可以排除一直停着。':'你保留了不确定性，符合当时看到的信息。';
 const learning={independent:'新题没有先给提示，小岚自己指出累计路程不变，是一次独立表现。要知道她隔周还会不会，需要再给一道题。',leading:'你先说出了“停下”，小岚只需确认。这个回答不能证明她原先会独立判断。',confirm:'“懂了”说明小岚作了回应，还没有展示她能否用数据判断。'}[s.followup]||'尚未选择后续检查。';
 return {first,evidence,decision,learning};
}
function scene(s){
 if(s.step==='listen')return `<h3 tabindex="-1" data-case-focus>先听小岚说完</h3><p>小岚指着一张局部照片说：“这一段他没走。”照片里看得到第 2 和第 4 分钟的两个 100 米，纵轴名称被裁掉了。</p><p>你先接哪一句？</p><div class="case-actions"><button type="button" data-case="ask">“你说的是哪一段？”</button><button type="button" data-case="point">“你指的是 2 到 4 分钟吗？”</button><button type="button" data-case="tell">“对，这段就是停下。”</button></div>`;
 if(s.step==='evidence')return `<h3 tabindex="-1" data-case-focus>同一个 100 米，能推出什么？</h3><p class="case-speech">${openings[s.opening]}</p><p>这张局部照片的纵轴名称与中间一分钟都被遮住。题目说明行人沿一条直路行走，读数精确；原图每分钟记录一个点，相邻点用直线连接。</p><div class="case-paper"><b>目前能核对的记录</b><p>第 2 分钟：100 米<br>第 4 分钟：100 米</p><p>${s.axis?'纵轴：离家距离（米）':'纵轴：名称被遮挡'}</p><p>${s.middle?(s.axis?'第 3 分钟：离家 130 米':'第 3 分钟：130 米'):'第 3 分钟：未查看'}</p></div><div class="case-actions"><button type="button" data-case="axis" ${s.axis?'disabled':''}>查看图注</button><button type="button" data-case="middle" ${s.middle?'disabled':''}>展开中间记录</button></div><p>现在写下什么判断？可以先作判断，再补看证据并重选。</p><div class="case-actions"><button type="button" data-case="stopped" aria-pressed="${s.judgment==='stopped'}">这段一直停着</button><button type="button" data-case="undetermined" aria-pressed="${s.judgment==='undetermined'}">目前不能确定一直停着</button><button type="button" data-case="moving" aria-pressed="${s.judgment==='moving'}">中间曾经走动</button></div>${s.judgment?`<p class="case-notice" role="status">${judgmentNote(s)}</p><button type="button" data-case="continue">把判断带到下一步 →</button>`:''}<div class="case-nav"><button type="button" data-case="back-listen">← 重选第一句话</button></div>`;
 if(s.step==='followup')return `<h3 tabindex="-1" data-case-focus>怎样知道她自己会读？</h3><p>你准备了一张新表。横轴是时间，纵轴是<strong>累计路程</strong>。第 1 分钟是 40 米，第 3 分钟还是 40 米。题目说明读数精确。</p><p>这次你准备怎么问？每种做法都会得到一条不同的记录。</p><div class="case-actions"><button type="button" data-case="independent">先让她独立解释两分钟走了多远</button><button type="button" data-case="leading">先问“这一段也是停下，对吗？”</button><button type="button" data-case="confirm">只问“现在懂了吗？”</button></div><div class="case-nav"><button type="button" data-case="back-evidence">← 回去重新看原图</button></div>`;
 const f=caseFeedback(s);
 return `<h3 tabindex="-1" data-case-focus>交班给下一位老师</h3><p class="case-speech">${tests[s.followup]}</p><div class="case-review"><p><b>听清所指</b>${f.first} <a href="/read/hi-what-is-flat/#ground">再看怎样确认所指</a></p><p><b>判断依据</b>${f.evidence} ${f.decision} <a href="/read/gt-read-the-graph/#boundary">再看两种距离</a></p><p><b>后续证据</b>${f.learning} <a href="/read/practice-without-ai/#two-lines">再看独立测验</a></p></div><p>这些对话是本站设定的可能回应，不代表真实学生一定会这样回答。要换个做法，可以回去重试。</p><div class="case-actions"><button type="button" data-case="back-followup">← 换一种后续提问</button><button type="button" data-case="back-evidence">← 重看判断依据</button><button type="button" data-case="reset">从头再试</button></div>`;
}
export function caseStudy(){return `<section id="case-study" class="case-study" aria-labelledby="case-study-title"><header><p class="case-eyebrow">最后一题 · 自编教学情境</p><h2 id="case-study-title">交班之前，再问一句</h2><p>小岚拿来一张拍得不全的步行记录图。她说：“这一段他没走。”轮到你当助教了。你会怎么接这句话？</p></header><div data-case-app hidden></div><details class="case-static"><summary>展开案例全文</summary><p>小岚指的是第 2 至第 4 分钟。局部图在两个时刻都标了 100 米，但纵轴名称被裁掉，仅凭这两个数不能判断她所说的结论。</p><p>图注写的是离家距离，补出的第 3 分钟读数为 130 米。行人曾走离原来的位置，不能说整段都停着。题设说明他沿直路行走，读数精确，点之间按直线连接。</p><p>换一张新图，让学生先根据累计路程的轴和数据独立解释，比只问“懂了吗”多留下一条可以检查的表现。一道题答对还不能证明长期保持。</p><p><a href="/read/hi-what-is-flat/#ground">共同确认</a> · <a href="/read/gt-read-the-graph/#boundary">两种距离</a> · <a href="/read/practice-without-ai/#two-lines">独立测验</a></p></details><p class="case-foot">对话与结果均为本站编写，不代表真实课堂或教学效果。</p></section>`;}
export function mountCaseStudy(root){
 if(!root||root.dataset.caseReady==='true')return;
 const app=root.querySelector('[data-case-app]');if(!app)return;
 let state=initialCase();app.hidden=false;
 const anchors=[...root.querySelectorAll('.case-static a')];
 const draw=change=>{
  app.innerHTML=scene(state);
  // Use the links resolved during static publishing, including any hosting subdirectory.
  app.querySelectorAll('.case-review a').forEach((a,i)=>{a.href=anchors[i].href;});
  if(!change)return;
  const next=change.newStep?app.querySelector('[data-case-focus]'):
   app.querySelector('[data-case="'+change.action+'"]:not(:disabled)')||app.querySelector('[data-case-focus]');
  next?.focus({preventScroll:true});
  if(next){
   const rect=next.getBoundingClientRect();
   if(rect.top<0||rect.bottom>innerHeight)next.scrollIntoView({block:'center'});
  }
 };
 app.addEventListener('click',event=>{const button=event.target.closest('[data-case]');if(!button||!app.contains(button))return;const old=state.step,action=button.dataset.case;state=updateCase(state,action);draw({newStep:old!==state.step,action});});
 draw(false);root.dataset.caseReady='true';
}
if(typeof document!=='undefined'){
 const mount=()=>document.querySelectorAll('#case-study').forEach(mountCaseStudy);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
}
