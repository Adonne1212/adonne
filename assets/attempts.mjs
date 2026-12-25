export function countAttempts(xs){
 return {success:xs.filter(x=>x==='对').length,failure:xs.filter(x=>x==='错').length};
}
