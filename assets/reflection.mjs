const validId=value=>typeof value==='string'&&/^[a-z0-9][a-z0-9-]{0,100}$/.test(value);
export const validActivityVersion=value=>typeof value==='string'&&/^(?:0|[1-9][0-9]{0,3})(?:\.(?:0|[1-9][0-9]{0,3})){2}$/.test(value);
const validTime=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\dT/.test(value)&&Number.isFinite(Date.parse(value));
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
export const activityChoices=['same','different','undecided'];
export const reflectionTextLimit=2000;
export const reflectionFields=['firstChoice','firstReason','laterChoice','laterReason','question'];
export const emptyReflection=()=>({stage:1,...Object.fromEntries(reflectionFields.map(key=>[key,'']))});
export const reflectionId=({articleId,instance,version})=>[articleId,instance,version].join('/');
export const activityAnchor=instance=>'activity-'+instance;

export function validReflectionState(value){
  return record(value)&&Object.keys(value).length===6&&Number.isInteger(value.stage)&&value.stage>=1&&value.stage<=5&&
    reflectionFields.every(key=>typeof value[key]==='string'&&
      (key.endsWith('Choice')?['',...activityChoices].includes(value[key]):value[key].length<=reflectionTextLimit));
}

const savedFields=['id','articleId','sectionId','unitId','instance','version','state','createdAt','updatedAt'];
export function validReflection(row){
  return record(row)&&Object.keys(row).length===savedFields.length&&Object.keys(row).every(key=>savedFields.includes(key))&&
    [row.articleId,row.sectionId,row.unitId,row.instance].every(validId)&&validActivityVersion(row.version)&&
    row.id===reflectionId(row)&&validReflectionState(row.state)&&validTime(row.createdAt)&&validTime(row.updatedAt)&&
    Date.parse(row.updatedAt)>=Date.parse(row.createdAt);
}

export function updateReflection(rows,identity,state,base,instant){
  const previous=rows.find(row=>row.id===reflectionId(identity));
  if((previous?.updatedAt??null)!==base)throw Error('这条思考已在其他页面更改。草稿仍在此处，请先保留文字，再重新打开已保存的记录。');
  const updatedAt=previous?new Date(Math.max(Date.parse(instant),Date.parse(previous.updatedAt)+1)).toISOString():instant;
  const next={...identity,id:reflectionId(identity),state,createdAt:previous?.createdAt||updatedAt,updatedAt};
  if(!validReflection(next))throw Error('学习活动记录字段无效。');
  return next;
}
