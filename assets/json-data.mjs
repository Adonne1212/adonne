export const backupLimit=5*1024*1024;
const forbidden=new Set(['__proto__','constructor','prototype']);

export function canonical(value) {
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  if(value!==null&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  return JSON.stringify(value);
}

export function boundedJson(value,max=8192) {
  let nodes=0;
  function visit(item,depth) {
    if(++nodes>1000||depth>8)return false;
    if(item===null||typeof item==='boolean')return true;
    if(typeof item==='string')return item.length<=max;
    if(typeof item==='number')return Number.isFinite(item);
    if(Array.isArray(item))return item.length<=100&&item.every(x=>visit(x,depth+1));
    if(typeof item!=='object'||Object.getPrototypeOf(item)!==Object.prototype)return false;
    return Object.entries(item).length<=80&&Object.entries(item).every(([k,v])=>
      k.length>0&&k.length<=80&&!forbidden.has(k)&&visit(v,depth+1));
  }
  return visit(value,0)&&new TextEncoder().encode(JSON.stringify(value)).length<=max;
}

export function parseBackup(source) {
  if(typeof source!=='string'||new TextEncoder().encode(source).length>backupLimit)throw Error('备份超过 5 MB。');
  const json=JSON.parse(source);
  // JSON.parse discards repeated keys. Inspect the original token stream before accepting it.
  const re=/"(?:[^"\\]|\\.)*"|[{}\[\],:]|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/gs;
  const stack=[];
  const colon=/\s*:/y;
  for(const match of source.matchAll(re)){
    const token=match[0];
    if(token==='{'||token==='['){
      stack.push(token==='{'?new Set():null);
      if(stack.length>16)throw Error('备份嵌套超过 16 层。');
    }else if(token==='}'||token===']')stack.pop();
    else if(token.startsWith('"')){
      colon.lastIndex=match.index+token.length;
      if(!colon.test(source))continue;
      const keys=stack.at(-1);
      const key=JSON.parse(token);
      if(forbidden.has(key)||keys.has(key))throw Error('JSON 含重复或不可接受的键：'+key);
      keys.add(key);
    }
  }
  return json;
}
