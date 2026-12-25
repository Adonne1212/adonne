const normalize=value=>String(value??'').normalize('NFKC').toLowerCase();
const words=value=>normalize(value).split(/[^\p{Letter}\p{Number}]+/u).filter(Boolean);
const compact=value=>words(value).join('');

export function searchCatalog(entries,topics,{q='',topic='',type='',source=''}={}){
  const terms=words(q);
  const query=terms.join('');
  const byId=new Map(entries.map(entry=>[entry.id,entry]));
  const matches=value=>terms.every(term=>normalize(value).includes(term));
  const contains=value=>compact(value).includes(query);
  const rows=[];
  for(const entry of entries){
    if(entry.internal||topic&&!entry.topics.includes(topic)||type&&entry.type!==type||
       source&&entry.id!==source&&!entry.sourceIds.includes(source))continue;
    if(!query){rows.push({entry,score:0,reason:''});continue;}
    const names=[entry.directoryTitle,entry.title,entry.formalTitle].filter(Boolean);
    const alias=entry.aliases?.find(contains);
    const linked=entry.sourceIds.map(id=>byId.get(id)).find(item=>item&&!item.internal&&
      [item.title,item.formalTitle,...item.aliases||[]].filter(Boolean).some(contains));
    let score,reason;
    if(names.some(name=>compact(name)===query)){score=6;reason='标题命中';}
    else if(alias&&compact(alias)===query){score=5;reason='别名命中 · '+alias;}
    else if(names.some(contains)){score=4;reason='标题命中';}
    else if(alias){score=4;reason='别名命中 · '+alias;}
    else if(matches([entry.summary,entry.id,entry.displayType,...entry.topics.map(key=>topics[key])].join(' '))){score=3;reason='摘要或索引命中';}
    else if(linked){score=2;reason='关联来源 · '+linked.title;}
    else if(matches(entry.fullText||'')){score=1;reason=entry.type==='source'?'出处目录命中':'正文命中';}
    else continue;
    rows.push({entry,score,reason});
  }
  return rows.sort((a,b)=>b.score-a.score);
}
