// What the hidden browser gets instead of a loudspeaker: everything said is written down in window.__said, and is over at once.
// deaf: no recordings and no German voice on the phone. alone: the recordings, and no voice on the phone
export const ears = (deaf, alone) => `window.__said=[];${deaf ? 'window.noRecordings=true;' : ''}{const v=${deaf || alone ? '[]' : "[{lang:'de-DE',name:'test',localService:true}]"};
Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>v,speak:(u)=>{window.__said.push(u.text);setTimeout(()=>u.onend?.(),0)},cancel:()=>{},addEventListener:()=>{}}});window.SpeechSynthesisUtterance=function(t){this.text=t};
HTMLMediaElement.prototype.play=function(){const n=decodeURIComponent(this.src).split('/').pop();window.__said.push('['+n+']');setTimeout(()=>this.onended?.(),0);return Promise.resolve()}}
`
