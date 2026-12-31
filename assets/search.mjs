const normalize=value=>String(value??'').normalize('NFKC').toLowerCase();
// Use the same vocabulary for titles, bodies, phrases and query tokens.
const vocabulary=value=>normalize(value).replace(/教育\s*agents?(?![a-z])/gu,'教育智能体');
const words=value=>vocabulary(value).split(/[^\p{Letter}\p{Number}]+/u).filter(Boolean);
const compact=value=>words(value).join('');

// Keep offsets relative to the original body. Normalization can change text length.
export function findPassage(entry,terms){
  if(!entry.fullText||!entry.textOffsets?.length||!terms.length)return;
  let best,weight=0;
  for(const [i,start] of entry.textOffsets.entries()){
    const section=entry.sections[i],part=entry.fullText.slice(start,entry.textOffsets[i+1]).trim();
    const plain=part.slice(section.title.length).trim(),text=normalize(plain),heading=normalize(section.title);
    const locate=t=>t==='教育智能体'?text.search(/教育(?:智能体|\s*agents?)/u):text.indexOf(t);
    const found=terms.filter(t=>locate(t)>=0||vocabulary(heading).includes(t));
    if(!found.length)continue;
    const value=found.length*2+(found.some(t=>heading.includes(t))?1:0);
    if(value<=weight)continue;
    const positions=found.map(locate).filter(i=>i>=0);
    let left=Math.max(0,(positions.length?Math.min(...positions):0)-25);
    const cut=plain.slice(left,left+25).search(/[。！？]/u);
    if(left>0&&cut!==-1)left+=cut+1;
    const right=left+96;
    const snippet=(left?'…':'')+plain.slice(left,right)+(right<plain.length?'…':'');
    best={id:section.id,title:section.title,snippet:plain?snippet:section.title};
    weight=value;
  }
  return best;
}

// Routes for questions a reader might ask before learning the specialist terms.
// An exact title still wins. Filtering always runs before these suggestions.
const questions=[
 [/^(?:学生|孩子|他|她)?(?:答错|做错|写错|算错)(?:题|答案)?(?:了)?(?:怎么办|怎么教|怎么帮|怎么提示|要不要提示|后给提示)?$/, '答错后的帮助',['ag-wait-or-ask','the-missing-hour','help-tutor-timing'],['答错','错解']],
 [/^(?:(?:什么时候|何时|要不要|该不该|应该何时|何时应该)(?:该|可以|应该)?(?:主动)?(?:给|给学生|给孩子|提供|显示|发出)?(?:提示|帮助|提醒)|(?:给|提供)?(?:提示|帮助|提醒)(?:的)?(?:时机|时间)|自动提示|按需提示|学生卡住了怎么办)$/, '提示时机',['ag-wait-or-ask','two-pauses','help-tutor-timing','late-hint'],['按需提示','自动提示','答错']],
 [/^(?:学生|孩子)?(?:不愿意|不想|不敢|不会|从不|不|怎么|如何|主动|不主动)(?:主动)?(?:求助|开口|问问题|提问)(?:怎么办|时|了)?$/, '学生怎样求助',['sr-ask-or-pause','ag-wait-or-ask','sr-real-choice'],['求助','按需']],
 [/^(?:什么时候|怎样|如何|逐步|慢慢)?(?:撤去|撤掉|拿走|取消|减少|收起|关掉|去掉|不再给)(?:了)?(?:提示|帮助|支架|辅助|ai|助教)(?:后|以后|之后)?$|^(?:支架渐隐|渐隐|撤除支架)$/, '逐步撤去帮助',['fading-steps','le-help-and-withdraw','practice-without-ai'],['撤','独立','步骤']],
 [/^(?:学生|孩子)?(?:换(?:了|一)?(?:道)?题|换个题目|换道新题)(?:就不会了?|还会吗|怎么办|还能做对吗|能做出来吗)$|^知识迁移$/, '迁移到新题',['tr-noticing-the-analogy','transfer-with-a-cue','practice-without-ai'],['迁移','新题']],
 [/^(?:如何|怎样|怎么)(?:知道|判断|确认|看出)(?:学生|孩子|他)(?:真的|已经)?(?:学会|学懂|会)(?:了|没有|没|了吗|了没有)?$/, '独立作答',['practice-without-ai','guided-check','tr-noticing-the-analogy'],['独立','测验']],
 [/^(?:教育智能体|教学智能体|教学agent)$/, '教育智能体入门',['rental-case','help-decisions','mind-and-machine','writing-a-tutor'],['教育智能体']],
 [/^(?:学生|助教)?(?:记错了|记错|下次还记得吗|跨次记忆|记忆恢复|怎么记住学生)$/, '恢复学习记录',['cm-corrected-checkpoint','persistent-goal-runtime','last-line'],['恢复','检查点']]
];
export function searchSuggestions(value){
 const query=compact(value);
 const terms=['答错','求助','提示','课堂','测验','迁移','记忆','智能体','脑科学','作业','反馈','模型','复习','学习','知识追踪','注意力','讲解'];
 return terms.filter(term=>query!==term&&query.includes(term)).slice(0,3);
}

export function searchCatalog(entries,topics,{q='',topic='',type='',source=''}={}){
  const terms=words(q),query=terms.join('');
  const intent=questions.find(([pattern])=>pattern.test(query.replace(/^(?:请问|想知道)/,'').replace(/[呢呀啊]$/,'')));
  const byId=new Map(entries.map(entry=>[entry.id,entry]));
  const matches=value=>{const text=vocabulary(value);return terms.every(term=>text.includes(term))};
  const contains=value=>compact(value).includes(query);
  const rows=[];
  for(const entry of entries){
    if(entry.internal||topic&&!entry.topics.includes(topic)||type&&entry.type!==type||
       source&&entry.id!==source&&!entry.sourceIds.includes(source))continue;
    if(!query){rows.push({entry,score:0,reason:''});continue;}
    const names=[entry.directoryTitle,entry.title,entry.formalTitle].filter(Boolean);
    const alias=entry.aliases?.find(contains);
    // Topic tags are already filters. A query for the site subject should
    // retrieve texts about it rather than everything tagged 'education'.
    const tags=query==='教育智能体'?[]:entry.topics.map(key=>topics[key]);
    const summary=[entry.summary,entry.id,entry.displayType,...tags].join(' ');
    const sources=entry.sourceIds.map(id=>byId.get(id)).filter(item=>item&&!item.internal);
    const sourceTerms=item=>[item.title,item.formalTitle,...item.aliases||[]].filter(Boolean);
    const linked=sources.find(item=>sourceTerms(item).some(contains));
    const rank=intent?intent[2].indexOf(entry.id):-1;
    let score,reason;
    if(names.some(name=>compact(name)===query)){score=6;reason='标题命中';}
    else if(rank>=0){score=5.9-rank/10;reason='相关问题 · '+intent[1];}
    else if(alias&&compact(alias)===query){score=5;reason='别名命中 · '+alias;}
    else if(names.some(contains)){score=4;reason='标题命中';}
    else if(alias){score=4;reason='别名命中 · '+alias;}
    else if(matches(summary)){score=3;reason='摘要或索引命中';}
    else if(linked){score=2;reason='关联来源 · '+linked.title;}
    else if(matches(entry.fullText||'')){score=1;reason=entry.type==='source'?'出处目录命中':'正文命中';}
    else if(terms.length>1&&matches([...names,...entry.aliases||[],summary,entry.fullText,...sources.flatMap(sourceTerms)].join(' '))){
      score=1;reason='多处匹配';
    }else continue;
    const focus=rank>=0?intent[3]:terms;
    rows.push({entry,score,reason,passage:findPassage(entry,focus)});
  }
  return rows.sort((a,b)=>b.score-a.score);
}
