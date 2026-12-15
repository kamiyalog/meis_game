(function () {
  "use strict";

  const key="han-ki-where.";
  function get(name,fallback){
    try { return JSON.parse(localStorage.getItem(key+name))??fallback; }
    catch { return fallback; }
  }
  function set(name,value) {
    localStorage.setItem(key+name,JSON.stringify(value));
  }
  function valid(data) {
    return data?.game==="叛旗の行方は" && data.version===1
      && ["prepare","ending","complete"].includes(data.screen)
      && (data.screen!=="complete" || data.play?.stage===2)
      && Number.isSafeInteger(data.play?.loop) && data.play.loop>0
      && Number.isSafeInteger(data.play.gold) && data.play.gold>=0
      && (data.play.stage===undefined || (Number.isInteger(data.play.stage) && data.play.stage>=2 && data.play.stage<=10
        && [0,1,2].includes(data.play.route) && [0,1,2].includes(data.play.difficulty)
        && data.play.progress && typeof data.play.progress==="object"
        && Object.values(data.play.progress).every(unit=>unit && Number.isInteger(unit.level)
          && unit.level>=1 && unit.level<=30 && Number.isInteger(unit.xp) && unit.xp>=0 && unit.xp<100)))
      && (data.play.shopSpent===undefined || Number.isSafeInteger(data.play.shopSpent) && data.play.shopSpent>=0)
      && (data.play.shopGreeted===undefined || typeof data.play.shopGreeted==="boolean")
      && (data.play.sherylJoined===undefined || typeof data.play.sherylJoined==="boolean")
      && (data.play.reserve===undefined || (Array.isArray(data.play.reserve)
        && data.play.reserve.every(id=>typeof id==="string")
        ))
      && (data.play.equipment===undefined || (data.play.equipment && typeof data.play.equipment==="object"
        && Object.values(data.play.equipment).every(item=>item && Object.values(item)
          .every(rank=>Number.isInteger(rank)&&rank>=0&&rank<=5))))
      && (data.play.issued===undefined || (Array.isArray(data.play.issued)
        && data.play.issued.every(id=>typeof id==="string")))
      && (data.play.choices===undefined || (Array.isArray(data.play.choices) && data.play.choices.length<=8
        && data.play.choices.every(choice=>[0,1,2].includes(choice))))
      && (data.play.inventory===undefined || (Array.isArray(data.play.inventory) && data.play.inventory.every(item=>
        item && Object.hasOwn(window.CAMPAIGN.items,item.key) && Number.isInteger(item.rank) && item.rank>=0 && item.rank<=5
        && (item.holder===undefined || typeof item.holder==="string"))))
      && typeof data.play.tutorial==="boolean" && typeof data.date==="string"
      && !Number.isNaN(new Date(data.date).getTime());
  }
  function readSlot(slot){
    const data=get("slot."+slot,null);
    return valid(data)?data:null;
  }
  function markRead(id){
    read.add(id);
    try { set("read",[...read]); } catch {}
  }
  const stored=get("read",[]);
  const read=new Set(Array.isArray(stored)?stored:[]);
  window.Persistence={get,set,valid,readSlot,markRead,isRead:id=>read.has(id)};
})();
