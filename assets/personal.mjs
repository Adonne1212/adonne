import {boundedJson,parseBackup,canonical,backupLimit} from './json-data.mjs?v=0.5.3';
import {validReflection} from './reflection.mjs?v=0.5.3';
import {experiments} from './experiments/registry.mjs?v=0.5.3';

export const storageKey='adonne.personal.v4';
export const previousKey='adonne.personal.v3';
export const v2Key='adonne.personal.v2';
export const schemaVersion=4;
export const legacyKey='adonne.personal.v1';
export const kinds={note:'笔记',question:'问题',understanding:'个人理解',hypothesis:'研究设想'};
export const states={open:'待研究',tentative:'已有暂定解释',resolved:'已解决'};
export const keys={notes:'id',bookmarks:'targetId',progress:'articleId',labs:'id',reflections:'id'};
export const empty=()=>({schemaVersion,notes:[],bookmarks:[],progress:[],labs:[],reflections:[]});

const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&/^[a-z\d][a-z\d-]{0,100}$/.test(v);
const text=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max;
const time=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT/.test(v)&&Number.isFinite(Date.parse(v));
const fields={
  notes:['id','targetIds','title','body','kind','status','createdAt','updatedAt'],
  bookmarks:['targetId','createdAt'],
  progress:['articleId','sectionId','status','updatedAt'],
  labs:['id','labId','labVersion','scenarioId','input','result','step','prediction','createdAt'],
  reflections:['id','articleId','sectionId','unitId','instance','version','state','createdAt','updatedAt']
};
const checks={
  reflections:validReflection,
  notes:r=>id(r.id)&&Array.isArray(r.targetIds)&&r.targetIds.length<=20&&r.targetIds.every(id)&&
    new Set(r.targetIds).size===r.targetIds.length&&text(r.title,160)&&text(r.body,24000)&&
    Object.hasOwn(kinds,r.kind)&&(r.kind==='question'?Object.hasOwn(states,r.status):r.status===null)&&time(r.createdAt)&&time(r.updatedAt),
  bookmarks:r=>id(r.targetId)&&time(r.createdAt),
  progress:r=>id(r.articleId)&&id(r.sectionId)&&['reading','complete'].includes(r.status)&&time(r.updatedAt),
  labs:r=>id(r.id)&&id(r.labId)&&text(r.labVersion,40)&&id(r.scenarioId)&&obj(r.input)&&
    boundedJson(r.input)&&r.result!==null&&boundedJson(r.result,16000)&&boundedJson(r.prediction,2048)&&
    (r.step===null||Number.isInteger(r.step)&&r.step>=0&&r.step<10000)&&time(r.createdAt)
};

const extensionFields={notes:['anchors','revisions'],labs:['completed']};
const validAnchors=(anchors,targets)=>obj(anchors)&&Object.entries(anchors).every(([target,anchor])=>targets.includes(target)&&id(anchor));
function validRevision(row){
  return obj(row)&&Object.keys(row).every(key=>fields.notes.includes(key)||key==='anchors')&&checks.notes(row)&&
    (row.anchors===undefined||validAnchors(row.anchors,row.targetIds));
}
function validateRows(value,version) {
  for(const [name,key] of Object.entries(keys)){
    if(version<4&&name==='reflections')continue;
    const rows=value[name];
    if(!Array.isArray(rows)||rows.length>5000)throw Error('记录数量或类型无效：'+name);
    const used=new Set();
    for(const row of rows){
      if(!obj(row)||Object.keys(row).some(f=>!fields[name].includes(f)&&!(version>=3&&extensionFields[name]?.includes(f)))||!checks[name](row))throw Error('字段无效：'+name+' / '+String(row?.[key]||'未知记录'));
      if(name==='notes'&&((row.anchors!==undefined&&!validAnchors(row.anchors,row.targetIds))||
        (row.revisions!==undefined&&(!Array.isArray(row.revisions)||row.revisions.length>100||row.revisions.some((revision,index)=>
          !validRevision(revision)||revision.id!==row.id||revision.createdAt!==row.createdAt||
          Date.parse(revision.updatedAt)>=Date.parse(row.updatedAt)||index>0&&Date.parse(revision.updatedAt)<=Date.parse(row.revisions[index-1].updatedAt))))))
        throw Error('笔记锚点或修订历史无效：'+row.id);
      if(name==='labs'&&row.completed!==undefined&&typeof row.completed!=='boolean')throw Error('实验完成状态无效：'+row.id);
      if(used.has(row[key]))throw Error('重复记录：'+name+' / '+row[key]);
      used.add(row[key]);
      if(name==='labs'){
        if(version<3&&row.labId==='context-budget-lab'&&row.labVersion==='1.0.0'&&row.step!==null)
          throw Error('旧版预算实验不含逐步位置：'+row.id);
        if(version===1&&(!Object.hasOwn(row.input,'tankId')||
          !(Number.isFinite(row.input.tankId)||text(row.input.tankId,100))||
          !text(row.result,500)||!Number.isInteger(row.step)||row.step>=1000||![null,'return','build'].includes(row.prediction))){
          throw Error('V0.1 实验数据无效：'+row.id);
        }
        const def=Object.hasOwn(experiments,row.labId)?experiments[row.labId]:null;
        if(def?.version===row.labVersion&&!def.validate(row))throw Error('已知实验的参数或结果无效：'+row.id);
      }
    }
  }
}

export function validate(value,{backup=false,allowLegacy=false}={}){
  if(!obj(value)||!(value.schemaVersion===schemaVersion||allowLegacy&&[1,2,3].includes(value.schemaVersion))||
    (backup&&!time(value.exportedAt)))throw Error('备份版本或导出时间无效。');
  const keysAllowed=['schemaVersion','exportedAt',...Object.keys(keys).filter(key=>value.schemaVersion>=4||key!=='reflections'),...(value.schemaVersion>=2?['legacyV1Migrated']:[])];
  if(Object.keys(value).some(key=>!keysAllowed.includes(key))||
    ('legacyV1Migrated' in value && value.legacyV1Migrated!==true))throw Error('存在当前版本无法识别的字段。');
  validateRows(value,value.schemaVersion);
  return Object.fromEntries(Object.entries(value).filter(([key])=>key!=='exportedAt'));
}

const upgrade=value=>({...value,schemaVersion,reflections:value.reflections||[]});

export function prepareImport(source) {
  const original=parseBackup(source);
  const data=validate(original,{backup:true,allowLegacy:true});
  return {version:original.schemaVersion,data:upgrade(data)};
}

export function merge(current,incoming) {
  const state={...current},identical=[],conflicts=[];
  let added=0;
  for(const [name,key] of Object.entries(keys)){
    const existing=new Map(current[name].map(row=>[row[key],row]));
    const next=[];
    for(const row of incoming[name]){
      const previous=existing.get(row[key]);
      if(!previous){next.push(row);continue;}
      const label={notes:row.title,bookmarks:row.targetId,progress:row.articleId,labs:row.labId,reflections:row.unitId}[name];
      const entry={kind:name,id:row[key],label};
      (canonical(previous)===canonical(row)?identical:conflicts).push(entry);
    }
    added+=next.length;
    state[name]=current[name].concat(next);
  }
  return {state,added,identical,conflicts};
}

export function makeStore({storage,locks,events}){
  const raw=(key)=>storage().getItem(key);
  const read=()=>{
    const current=raw(storageKey);
    if(current!==null)return validate(parseBackup(current));
    for(const [key,version] of [[previousKey,3],[v2Key,2]]){
      const previous=raw(key);
      if(previous===null)continue;
      const old=parseBackup(previous);
      if(old.schemaVersion!==version)throw Error('旧存储的版本无效。');
      return upgrade(validate(old,{allowLegacy:true}));
    }
    return empty();
  };
  function legacy() {
    if(read().legacyV1Migrated)return null;
    const source=raw(legacyKey);
    if(source===null)return null;
    const parsed=parseBackup(source);
    if(parsed.schemaVersion!==1)throw Error('旧存储的版本无效。');
    const before=validate(parsed,{allowLegacy:true});
    return {before,data:upgrade(before)};
  }
  function update(handler) {
    if(!locks())return Promise.reject(Error('此环境无法锁定多标签写入。请导出备份，使用支持 Web Locks 的浏览器。'));
    return locks().request(v2Key,()=>{
      const data=read();
      const result=handler(data);
      const serialized=JSON.stringify(validate(data));
      if(new TextEncoder().encode(serialized).length>backupLimit-96)throw Error('记录已接近备份大小限制，请先导出。');
      storage().setItem(storageKey,serialized);
      return result;
    });
  }
  function migrate() {
    return update(current=>{
      if(current.legacyV1Migrated)return null;
      const original=legacy();
      if(!original)return null;
      const plan=merge(current,original.data);
      Object.assign(current,plan.state,{legacyV1Migrated:true});
      return plan;
    });
  }
  function subscribe(handler) {
    const listener=event=>{if([storageKey,previousKey,v2Key,legacyKey,null].includes(event.key))handler();};
    events().addEventListener('storage',listener);
    return ()=>events().removeEventListener('storage',listener);
  }
  return {read,update,legacy,migrate,subscribe};
}

export function compatibleV2({reflections:_,...state}){
  return {...state,schemaVersion:2,notes:state.notes.map(({anchors,revisions,...row})=>row),
    labs:state.labs.map(({completed,...row})=>row.labId==='context-budget-lab'&&row.labVersion==='1.0.0'?{...row,step:null}:row)};
}
export function reviseNote(old,next){
  if(!old)return next;
  const {revisions=[],...previous}=old;
  if(fields.notes.filter(key=>key!=='updatedAt').every(key=>canonical(previous[key])===canonical(next[key]))&&
    canonical(previous.anchors||{})===canonical(next.anchors||{}))return old;
  if(revisions.length>=100)throw Error('该笔记已有 100 版，请先备份，再另建一条笔记继续修订。');
  return {...next,revisions:[...revisions,previous]};
}

export const personal=makeStore({storage:()=>localStorage,locks:()=>navigator.locks,events:()=>window});
