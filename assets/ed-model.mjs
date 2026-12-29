// All data, timing and model scores are deterministic teaching examples.
export function dataPath({cloud,online,sync,lookup}){
 if(![cloud,online,sync,lookup].every(v=>typeof v==='boolean'))throw Error('invalid data-path settings');
 const flows=[];
 if(online&&cloud)flows.push({to:'云端推理服务',data:'题目、草稿和求助要求'});
 if(online&&lookup)flows.push({to:'外部教材服务',data:'检索词“移项 代入”'});
 if(online&&sync)flows.push({to:'记录同步服务',data:'本地对话记录'});
 return {flows,available:!cloud||online,blocked:!online&&[cloud,lookup,sync].some(Boolean),online};
}
export function memoryBudget(bits,tokens,sessions){
 if(![4,8,16].includes(bits)||!Number.isInteger(tokens)||tokens<1||tokens>8192||!Number.isInteger(sessions)||sessions<1||sessions>4)throw Error('invalid memory settings');
 const weightBytes=1_000_000_000*bits/8,cachePerSession=2*24*4*64*2*tokens,cacheBytes=cachePerSession*sessions;
 return {weightBytes,cachePerSession,cacheBytes,totalBytes:weightBytes+cacheBytes};
}
export function timeline(prepareMs,count,intervalMs,stream){
 if(!Number.isInteger(prepareMs)||prepareMs<100||prepareMs>3000||!Number.isInteger(count)||count<1||count>100||!Number.isInteger(intervalMs)||intervalMs<10||intervalMs>200||typeof stream!=='boolean')throw Error('invalid timeline settings');
 const firstToken=prepareMs,complete=firstToken+(count-1)*intervalMs,firstVisible=stream?firstToken:complete;
 return {firstToken,firstVisible,complete};
}
export function quantization(step,answerScore){
 if(![.05,.1,.2,.25].includes(step)||!Number.isFinite(answerScore)||answerScore<.3||answerScore>.7)throw Error('invalid quantization settings');
 const weights=[.26,.24],rounded=weights.map(w=>Math.round(w/step+1e-10)*step),original=weights[0]+weights[1],compressed=rounded[0]+rounded[1];
 const choice=score=>Math.abs(score-answerScore)<1e-9?'tie':score>answerScore?'hint':'answer';
 return {weights,rounded,original,compressed,originalChoice:choice(original),compressedChoice:choice(compressed),answerScore};
}
