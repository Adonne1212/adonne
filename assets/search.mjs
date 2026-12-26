const normalize=value=>String(value??'').normalize('NFKC').toLowerCase();
const words=value=>normalize(value).split(/[^\p{Letter}\p{Number}]+/u).filter(Boolean);
const compact=value=>words(value).join('');

// Keep offsets relative to the original body. Normalization can change text length.
export function findPassage(entry,terms){
  if(!entry.fullText||!entry.textOffsets?.length||!terms.length)return;
  let best,weight=0;
  for(const [i,start] of entry.textOffsets.entries()){
    const section=entry.sections[i],part=entry.fullText.slice(start,entry.textOffsets[i+1]).trim();
    const plain=part.slice(section.title.length).trim(),text=normalize(plain),heading=normalize(section.title);
    const found=terms.filter(t=>text.includes(t)||heading.includes(t));
    if(!found.length)continue;
    const value=found.length*2+(found.some(t=>heading.includes(t))?1:0);
    if(value<=weight)continue;
    const positions=found.map(t=>text.indexOf(t)).filter(i=>i>=0);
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

export function searchCatalog(entries,topics,{q='',topic='',type='',source=''}={}){
  const terms=words(q),query=terms.join('');
  const byId=new Map(entries.map(entry=>[entry.id,entry]));
  const matches=value=>{const text=normalize(value);return terms.every(term=>text.includes(term))};
  const contains=value=>compact(value).includes(query);
  const rows=[];
  for(const entry of entries){
    if(entry.internal||topic&&!entry.topics.includes(topic)||type&&entry.type!==type||
       source&&entry.id!==source&&!entry.sourceIds.includes(source))continue;
    if(!query){rows.push({entry,score:0,reason:''});continue;}
    const names=[entry.directoryTitle,entry.title,entry.formalTitle].filter(Boolean);
    const alias=entry.aliases?.find(contains);
    const summary=[entry.summary,entry.id,entry.displayType,...entry.topics.map(key=>topics[key])].join(' ');
    const sources=entry.sourceIds.map(id=>byId.get(id)).filter(item=>item&&!item.internal);
    const sourceTerms=item=>[item.title,item.formalTitle,...item.aliases||[]].filter(Boolean);
    const linked=sources.find(item=>sourceTerms(item).some(contains));
    let score,reason;
    if(names.some(name=>compact(name)===query)){score=6;reason='标题命中';}
    else if(alias&&compact(alias)===query){score=5;reason='别名命中 · '+alias;}
    else if(names.some(contains)){score=4;reason='标题命中';}
    else if(alias){score=4;reason='别名命中 · '+alias;}
    else if(matches(summary)){score=3;reason='摘要或索引命中';}
    else if(linked){score=2;reason='关联来源 · '+linked.title;}
    else if(matches(entry.fullText||'')){score=1;reason=entry.type==='source'?'出处目录命中':'正文命中';}
    else if(terms.length>1&&matches([...names,...entry.aliases||[],summary,entry.fullText,...sources.flatMap(sourceTerms)].join(' '))){
      score=1;reason='多处匹配';
    }else continue;
    rows.push({entry,score,reason,passage:findPassage(entry,terms)});
  }
  return rows.sort((a,b)=>b.score-a.score);
}
