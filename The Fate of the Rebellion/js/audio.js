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
  const limits={bgm:bgmReferenceVolume,se:.8};
  const activeEffects=new Set();
  let currentCue=null;
  let music=null;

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
    }
  }

  window.GameAudio={setMusic,resume,setVolume,stopEffects,playEffect};
})();
