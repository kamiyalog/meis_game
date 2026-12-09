(function () {
  "use strict";

  const tracks={
    loss:"n60", pursuit:"n20", downtime:"c25", suspicion:"n129",
    preparation:"n126", battle:"n136", boss:"n96", routeFinal:"n137", emperor:"n76"
  };
  const effects={
    sword:"sword", greatsword:"sword", spear:"spear", axe:"axe",
    impact:"sworddamage", support:"heal", levelUp:"LVUP"
  };
  // 70% on the slider matches the original 13% BGM output.
  const bgmReferenceVolume=.13;
  const limits={bgm:bgmReferenceVolume,se:.8,voice:.9};
  const activeEffects=new Set();
  let currentCue=null;
  let music=null;
  let voice=null;
  const unavailableVoices=new Set();

  function attempt(audio,onError=()=>{}){
    const playback=audio.play();
    if(playback)playback.catch(onError);
  }

  function resume(){
    if(music?.paused&&limits.bgm>0)attempt(music);
  }

  function setMusic(cue){
    if(cue===currentCue)return;
    music?.pause();
    music=null;
    currentCue=cue;
    if(!cue)return;
    music=new Audio("assets/audio/bgm/"+tracks[cue]+".mp3");
    music.loop=true;
    music.volume=limits.bgm;
    resume();
  }

  function playEffect(cue){
    if(!effects[cue]||limits.se===0)return;
    const sound=new Audio("assets/audio/se/"+effects[cue]+".wav");
    sound.volume=limits.se;
    activeEffects.add(sound);
    const remove=()=>activeEffects.delete(sound);
    sound.addEventListener("ended",remove,{once:true});
    sound.addEventListener("error",remove,{once:true});
    attempt(sound,remove);
  }

  function stopEffects(){
    for(const sound of activeEffects)sound.pause();
    activeEffects.clear();
  }

  function stopVoice(){
    const previous=voice;
    voice=null;
    if(previous)previous.pause();
  }

  function playVoice(path){
    stopVoice();
    if(!path||unavailableVoices.has(path))return;
    const sound=new Audio("assets/audio/voice/"+path);
    voice=sound;
    sound.volume=limits.voice;
    const clear=()=>{if(voice===sound)voice=null;};
    sound.addEventListener("ended",clear,{once:true});
    sound.addEventListener("error",()=>{
      unavailableVoices.add(path);
      clear();
    },{once:true});
    attempt(sound,clear);
  }

  function setVolume(channel,percent){
    if(!Object.hasOwn(limits,channel)||!Number.isFinite(percent))return;
    const slider=Math.max(0,Math.min(100,percent));
    limits[channel]=channel==="bgm"?slider/70*bgmReferenceVolume:slider/100;
    if(channel==="bgm"&&music){
      music.volume=limits.bgm;
      if(limits.bgm===0)music.pause();
      else resume();
    }else if(channel==="se"){
      for(const sound of activeEffects)sound.volume=limits.se;
    }else if(channel==="voice"&&voice){
      voice.volume=limits.voice;
    }
  }

  window.GameAudio={setMusic,resume,setVolume,stopEffects,playEffect,playVoice,stopVoice};
})();
