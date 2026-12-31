import {model,trace} from '../runtime.mjs?v=0.5.2';
import {budget} from './budget.mjs?v=0.5.2';
import {stepReplay} from './step-replay.mjs?v=0.5.2';
import {hintBranches} from './hint-branches.mjs?v=0.5.2';
import {bookmarkReview} from './bookmark-review.mjs?v=0.5.2';
import {bkt} from './bkt.mjs?v=0.5.2';
import {intervention} from './intervention.mjs?v=0.5.2';

const runtime = {
  id:model.id,
  version:model.version,
  mode:'确定性模拟',
  renderer:'trace',
  summary:'场景使用合成读数与预设转移。回退只查看旧状态。',
  fallback:'正常场景中，工具先返回合成结果 42 cm，Harness 在下一步才把读数加入模型输入。失败场景中，校验拒绝数字类型的 tank_id，未发起读取。',
  validate(record) {
    return Object.hasOwn(model.scenarios,record.scenarioId) &&
      Number.isInteger(record.step) && record.step>=0 && record.step<trace(record.scenarioId).length &&
      record.input && Object.keys(record.input).length===1 && Object.is(record.input.tankId,model.scenarios[record.scenarioId].tankId) &&
      typeof record.result==='string' && [null,'return','build'].includes(record.prediction);
  }
};

export const experiments=Object.fromEntries([runtime,budget,stepReplay,hintBranches,bkt,bookmarkReview,intervention].map(definition=>[definition.id,definition]));

export function replayable(record) {
  return Object.hasOwn(experiments,record.labId) && experiments[record.labId].version===record.labVersion &&
    experiments[record.labId].validate(record);
}
