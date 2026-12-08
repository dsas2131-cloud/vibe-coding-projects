const preferenceKey='rehab-sound-enabled';
export function readSoundPreference(){
  try{return localStorage.getItem(preferenceKey)!=='false';}catch{return true;}
}

// Short, quiet plucked tones. Generated locally; no audio downloads or loops.
export const soundCues={
  grab:[{frequency:523.25,time:0,duration:.12,volume:.12},{frequency:1046.5,time:.025,duration:.08,volume:.035}],
  deposit:[{frequency:392,time:0,duration:.12,volume:.1},{frequency:659.25,time:.07,duration:.25,volume:.1},{frequency:783.99,time:.16,duration:.3,volume:.085}],
  release:[{frequency:329.63,time:0,duration:.15,volume:.08},{frequency:261.63,time:.09,duration:.2,volume:.065}],
  reward:[{frequency:523.25,time:0,duration:.16,volume:.09},{frequency:659.25,time:.08,duration:.23,volume:.085}],
  flip:[{frequency:440,time:0,duration:.08,volume:.06}],
};

export function soundForTransition(before,after){
  if(!before||before.id!==after.id||after.clock<before.clock)return null;
  if(after.id==='cloud')return before.cleanedAt===undefined&&after.cleanedAt!==undefined?'reward':null;
  if(after.score>before.score)return ['fruit','firefly'].includes(after.id)?'deposit':'reward';
  if(['fruit','firefly'].includes(after.id)&&(before.fruitHeld||after.fruitHeld)){
    if(Object.keys(after.fruitHeld||{}).some(id=>!before.fruitHeld?.[id]))return 'grab';
    if(Object.keys(before.fruitHeld||{}).some(id=>!after.fruitHeld?.[id]))return 'release';
    return null;
  }
  if(['fruit','firefly'].includes(after.id)&&!before.held&&after.held)return 'grab';
  if(after.id==='fruit'&&before.held&&!after.held)return 'release';
  if(after.id==='flip'&&after.opened.length>before.opened.length)return 'flip';
  if(after.stage==='return'&&before.stage!=='return'&&['boat','target','box','shuttle','lantern','goal','limbo'].includes(after.id))return 'grab';
  return null;
}

export function scheduleSound(context,output,name,onVoice=()=>{}){
  const notes=soundCues[name];
  if(!notes)return;
  for(const note of notes){
    const start=context.currentTime+note.time+.005;
    const oscillator=context.createOscillator(),gain=context.createGain();
    oscillator.type='sine';
    oscillator.frequency.setValueAtTime(note.frequency,start);
    // A tiny initial pitch drop gives the attack a soft wooden character.
    oscillator.frequency.exponentialRampToValueAtTime(note.frequency*.985,start+.045);
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(note.volume,start+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,start+note.duration);
    oscillator.connect(gain);gain.connect(output);
    const voice={oscillator,gain};
    onVoice(voice);
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();voice.done?.();};
    oscillator.start(start);oscillator.stop(start+note.duration+.015);
  }
}

export class GameAudio {
  constructor(makeContext){this.makeContext=makeContext;this.context=null;this.voices=new Set();this.enabled=readSoundPreference();}
  async unlock(){
    if(!this.enabled)return false;
    try{
      if(!this.context||this.context.state==='closed')this.context=this.makeContext();
      if(this.context.state==='suspended')await this.context.resume();
      return this.context.state==='running';
    }catch{return false;}
  }
  setEnabled(enabled){
    this.enabled=enabled;
    try{localStorage.setItem(preferenceKey,String(enabled));}catch{}
    if(!enabled)this.stop();
  }
  play(name){
    // Never queue a sound behind autoplay restrictions or a backgrounded tab.
    if(!this.enabled||this.context?.state!=='running')return false;
    if(!soundCues[name])return false;
    scheduleSound(this.context,this.context.destination,name,voice=>{
      this.voices.add(voice);voice.done=()=>this.voices.delete(voice);
    });
    return true;
  }
  stop(){
    for(const voice of this.voices){
      try{
        const now=this.context.currentTime;
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setTargetAtTime(.0001,now,.005);
        voice.oscillator.stop(now+.025);
      }catch{}
    }
    this.voices.clear();
  }
}

export const gameAudio=new GameAudio(()=>new (window.AudioContext||window.webkitAudioContext)());
export function installGameAudioUnlock(){
  const unlock=()=>{gameAudio.unlock();};
  const hide=()=>{if(document.hidden)gameAudio.stop();};
  document.addEventListener('pointerdown',unlock,{capture:true});
  document.addEventListener('keydown',unlock,{capture:true});
  document.addEventListener('visibilitychange',hide);
  return()=>{
    document.removeEventListener('pointerdown',unlock,{capture:true});
    document.removeEventListener('keydown',unlock,{capture:true});
    document.removeEventListener('visibilitychange',hide);
    gameAudio.stop();
  };
}
