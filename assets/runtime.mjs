export const model={id:'runtime-explorer',version:'1.0.0', scenarios:{success:{label:'正常 · 读取液位',tankId:'A'},invalid:{label:'失败 · 参数校验拒绝',tankId:42}}};

export function trace(scenario) {
  if (!Object.hasOwn(model.scenarios,scenario)) throw Error('未知场景');
  const tankId=model.scenarios[scenario].tankId;
  const valid=typeof tankId==='string';
  const user={role:'user',content:'实验水箱 A 的液位是多少？'};
  const request={id:'call-01',name:'read_level',arguments:{tank_id:tankId}};
  const tool={role:'tool',request_id:request.id, content:valid?{level:42,unit:'cm',source:'合成读数'}:{error:'tank_id 必须为字符串',executed:false}};
  const action=valid?'已执行':'未执行';
  const evidence=valid?'有读数':'无读数';
  const final=valid?'模拟读数为 42 cm。':'请提供有效的实验台标识。';
  return [
    ['提出问题','学习者','收到一条查询液位的消息。','待组装','未请求','尚无结果',user],
    ['组装首次模型输入','Harness','把问题与参数约束一同送入模型。','首次输入','未请求','尚无结果',{messages:[user],tool:{name:'read_level',tank_id:'string'}}],
    ['返回工具请求','模型','应用收到名称与参数，尚未执行。','首次输入','已请求','尚无结果',request],
    [valid?'校验通过并读取':'参数校验拒绝','Harness',valid?'校验通过，应用调用预设的读取函数。':'参数类型错误，未发起读取。','首次输入',action,valid?'等待返回':'已拒绝',{request_id:request.id,executed:valid}],
    [valid?'工具返回合成读数':'生成校验错误',valid?'工具':'Harness',valid?'返回 42 cm，读数暂存于应用。':'错误结果记录该请求的校验失败。','首次输入',action,evidence,tool],
    ['构建下一轮输入','Harness','将与请求配对的结果加入下一轮模型输入。','包含工具结果',action,evidence,{messages:[user,{role:'assistant',tool_request:request},tool]}],
    ['结束这一轮','模型',final,'包含工具结果',action,evidence,{role:'assistant',content:final}]
  ].map(([title,actor,change,context,action,evidence,detail])=>({title,actor,change,context,action,evidence,detail}));
}
