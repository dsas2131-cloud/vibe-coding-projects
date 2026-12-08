import {useEffect,useRef,useState} from 'react';
import {gameAudio,readSoundPreference,soundForTransition} from './audio';

export default function useGameAudio(state,active){
  const [enabled,setEnabled]=useState(readSoundPreference);
  const previous=useRef(state);
  useEffect(()=>{
    const before=previous.current;previous.current=state;
    if(!active||!enabled||document.hidden){gameAudio.stop();return;}
    const cue=soundForTransition(before,state);
    if(cue)gameAudio.play(cue);
  },[state,active,enabled]);
  useEffect(()=>()=>gameAudio.stop(),[]);
  function toggle(){
    const next=!enabled;
    gameAudio.setEnabled(next);setEnabled(next);
    if(next)gameAudio.unlock();
  }
  return {enabled,toggle};
}
