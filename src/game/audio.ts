// Original, softly voiced music-box score; fallback synthesis avoids external audio dependencies.
let context: AudioContext | undefined;
let master: GainNode | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
let enabled = false;
function audio() {
 if(!context) { context = new AudioContext(); master=context.createGain();master.gain.value=.12;
 const limiter=context.createDynamicsCompressor();master.connect(limiter);limiter.connect(context.destination); }
 void context.resume(); return context;
}
function note(frequency:number,delay=0,length=1.5) {
 const ctx=audio();if(!master)return;
 const oscillator=ctx.createOscillator();const gain=ctx.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;
 gain.gain.setValueAtTime(0,ctx.currentTime+delay);gain.gain.linearRampToValueAtTime(.24,ctx.currentTime+delay+.015);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+delay+length);
 oscillator.connect(gain);gain.connect(master);oscillator.start(ctx.currentTime+delay);oscillator.stop(ctx.currentTime+delay+length+.1);
}
export function chime(){if(enabled){note(523);note(659,.12);note(784,.24)}}
export function toggleAudio() {
 enabled=!enabled;
 if(enabled) {audio();const notes=[261.63,329.63,392,523.25,440,392,329.63,293.66];let index=0;note(523);timer=setInterval(()=>{if(!document.hidden)note(notes[index++%notes.length]??261.63,0,2.5)},950)}
 else {if(timer)clearInterval(timer);void context?.suspend()}
 return enabled;
}
export function stopAudio(){if(timer)clearInterval(timer);void context?.close();context=undefined;master=undefined;enabled=false}
