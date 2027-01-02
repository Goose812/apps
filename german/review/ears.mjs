// What the hidden browser gets instead of a loudspeaker: everything said is written down in window.__said, and is over at once.
// late: the phone's voices come 400 ms after the page, as in Chrome. deaf: no recordings and no German voice on the phone. alone: the recordings, and no voice on the phone
export const ears = (deaf, alone, late) => `window.__said=[];${deaf ? 'window.noRecordings=true;' : ''}{const t0=Date.now(),v=${deaf || alone ? '[]' : "[{lang:'de-DE',name:'test',localService:true}]"};
Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>${late ? '(Date.now()-t0<400?[]:v)' : 'v'},speak:(u)=>{window.__said.push(u.text);setTimeout(()=>u.onend?.(),0)},cancel:()=>{},addEventListener:()=>{}}});window.SpeechSynthesisUtterance=function(t){this.text=t};
HTMLMediaElement.prototype.play=function(){const n=decodeURIComponent(this.src).split('/').pop();window.__said.push('['+n+']');setTimeout(()=>this.onended?.(),0);return Promise.resolve()}}
`
