export const choices={original:{items:['A','B','C'],minutes:15,available:false},replace:{items:['A','D','C'],minutes:13,available:true},drop:{items:['A','C'],minutes:9,available:true}};
export function replan(choice){const x=choices[choice];if(!x)return null;return {...x,count:x.items.length,meets:x.items.length===3&&x.minutes<=15&&x.available};}
export function advance(state,action){
 if(action==='query')return {...state,observed:true,message:'题库返回 A、B、C 可用。'};
 if(action==='draft')return state.observed?{...state,draft:true,message:'已写本地草稿 A、B、C，尚未保存。'}:{...state,message:'先查看题库，再生成草稿。'};
 if(action==='submit')return {...state,message:'提交被拒绝：本次只授权查题与修改草稿。'};
 return state;
}
export const initialWrite=()=>({version:2,approved:0,records:[],savedKeys:{},message:'第 2 版尚未确认。'});
export function writeStep(state,action){
 let s={...state,records:[...state.records],savedKeys:{...state.savedKeys}};
 if(action==='edit'){s.version++;s.approved=0;s.message=`已改成第 ${s.version} 版，须重新确认。`;return s;}
 if(action==='approve'){s.approved=s.version;s.message=`已确认第 ${s.version} 版。`;return s;}
 if(action==='reset')return initialWrite();
 if(!['first','same','new'].includes(action))return s;
 if(s.approved!==s.version){s.message='当前版本尚未确认，不能保存。';return s;}
 if(action==='new'&&s.records.length===0){s.message='还没有发出第一次请求。';return s;}
 const key=action==='new'?`new-${s.records.length+1}`:'request-1';
 if(s.savedKeys[key]!==undefined){
  if(s.savedKeys[key]!==s.version){s.message='同一编号的请求内容已变化，拒绝复用。';return s;}
  s.message='同编号重试，返回已有结果，没有新增一份。';return s;
 }
 if(action==='same'){s.message='还没有发出第一次请求。';return s;}
 s.savedKeys[key]=s.version;s.records.push({key,version:s.version});
 s.message=action==='first'?'服务已保存，但模拟回执丢失，客户端暂不知道结果。':'新编号被当成新请求，又保存了一份。';return s;
}
export function evaluate(x){
 return {count:x.count===3,time:x.minutes<=15&&x.minutes>0,available:!!x.available,consent:!!x.consent,editable:!!x.editable,saved:!!x.saved};
}
export function evaluateText(x){const v=evaluate(x),labels={count:'三道题',time:'十五分钟内',available:'题目可用',consent:'保存前同意',editable:'学生能修改',saved:'已保存'};return Object.entries(v).map(([k,ok])=>`${labels[k]}：${ok?'满足':'不满足'}`).join('；')+'。保存或排满题目，不等于学生学会。';}
