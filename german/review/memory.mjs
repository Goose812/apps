// How big does the daily review get? A made-up learner, one lesson a day, 12 % wrong, in the app's own scheduler. node german/review/memory.mjs
import * as c from '../../docs/german/core.js';
let x=1;const r=()=>(x=(x*16807)%2147483647)/2147483647;
function sim(perDay,cap,days=60){const S={};let id=0,out=[],tot=0;const t0=new Date(2027,0,4,18).getTime();
for(let d=0;d<days;d++){const now=t0+d*864e5;const due=c.due(S,now);const take=due.slice(0,cap);for(const k of take){S[k]=c.answerCard(S[k],r()<.12?'wrong':'right',now);tot++}
const n=typeof perDay==='function'?perDay(d):perDay;for(let i=0;i<n;i++)S['w'+id++]=c.newCard(now);
if([1,7,14,29,59].includes(d))out.push(`d${d+1}: due ${due.length}`)}return out.join('  ')+`  words ${id}, reviews/day ${(tot/days).toFixed(1)}`}
console.log('evening of 76, cap 20:',sim(d=>d==0?76:0,20,10));
for(const n of [19,16,12,10,8,6,4])for(const cap of [20,1e9])console.log(n,cap,sim(n,cap));
