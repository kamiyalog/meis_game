(function () {
  "use strict";

  const B=window.Battle, P=window.Persistence, scenario=window.SCENARIO;
  const audio=window.GameAudio;
  const screen=document.querySelector("#screen"), backdrop=document.querySelector("#backdrop");
  const dialog=document.querySelector("#dialog"), fileInput=document.querySelector("#load-file");
  const duel=document.querySelector("#duel");
  const fortBG="bg-001-border-fort";
  const routes=[
    ["平坦な道","追手をかわし、国境を越える","この道は、緩やかな難易度になります。",109],
    ["困難な道","証拠を集め、無実を証明する","この道は、それなりの難易度になります。",110],
    ["修羅の道","帝都へ乗り込み、帝国軍と戦う","この道は、非常に高い難易度になります。",111]
  ];
  const defaultOptions={bgm:70,se:80,voice:90,speed:"標準"};
  const savedOptions=P.get("settings",{});
  const settings={...defaultOptions,...savedOptions,bgmScale:1};
  // Map the old 6% preference to the default position on the recalibrated slider.
  if(savedOptions.bgmScale!==1&&savedOptions.bgm===6)settings.bgm=defaultOptions.bgm;
  audio.setVolume("bgm",Number(settings.bgm));
  audio.setVolume("se",Number(settings.se));
  audio.setVolume("voice",Number(settings.voice));
  const screenMusic={prepare:"preparation",deploy:"preparation",combat:"battle",route:"suspicion"};
  const tutorial={
    deploy:"ヴァルド撃破で勝利、リコリス撃破で敗北。敵の初期位置を確認し、青い配置枠に味方5人を置きます。",
    select:"青は移動できる空きマス、赤は攻撃できる敵です。ポーンは正面に移動し、斜め前に攻撃します。味方のポーンは敵側の最奥列で昇格できます。",
    attack:"攻撃を確定する前に与ダメージと反撃を確認できます。敵を倒すとそのマスに進み、敵が生き残ると元の位置で反撃を受けます。",
    skill:"技ごとに1戦で使える回数があります。技を選び、盤面で対象を指定したら、予測を確認して発動します。",
    turn:"各味方は自軍ターンに1回行動できます。「ターン終了」で敵の手番に進みます。"
  };
  const difficulties=["イージー","ノーマル","ハード"];
  const campaign=window.CAMPAIGN;
  const endArt=[
    ["last-spear","gate-horn","beyond-border"],
    ["empty-court","they-listened","beyond-innocence"],
    ["ill-come-back","emperors-signature","necklace-meaning"]
  ];
  const endNames=[
    ["最後の槍","門上の角笛","国境の向こう"],
    ["空の法廷","聞いてもらえたよ","無実の先に"],
    ["戻るから","皇帝の署名","首飾りの意味"]
  ];
  const endDescriptions={
    "last-spear":"その槍は、リコリスを逃すことはなかった。",
    "gate-horn":"門は開いた。だが、彼女らがその門を通ることは叶わない。",
    "beyond-border":"国境を越えることはできた。だが、これでよかったのだろうか？",
    "empty-court":"法廷へはたどり着いた。しかし、彼女らの訴えは届くことがなかった。",
    "they-listened":"嫌疑は晴れた。だが大切な仲間はもう、戻らない。",
    "beyond-innocence":"無実は証明され、全員が生き残った。だが、首飾りの意味はまだ明かされていない。",
    "ill-come-back":"その呼びかけは届くことなく———。",
    "emperors-signature":"全員で生存することはできた。しかし、皇帝へたどり着くことはできなかった。",
    "necklace-meaning":"視界が暗くなる中、最後に見えたのは、勝ち誇る皇帝の顔だった。そして時は遡る。",
    "broken-path":"彼女らの道は、途切れてしまった。",
    "deliver-the-letter":"戦いは終わった。彼らを乗せた馬車は、帰るべき場所へ向かう。"
  };
  // Offsets preserve the portrait scale and align the tops of the heads.
  const malePortraits={garen:.15,"vald-greave":.11,toma:.045,"imperial-superior":.055,"lux-hald":.1,"balk-rain":.12,"dag-berg":.1,"diet-rauzen":.1,"sain-org":.1,"zed-alva":.1,"gilbert-eisen":.1,"roden-weiss":.1,"albert-clytis":.12,kai:.1,"rem-vane":.1,"wagon-driver":.1,"traveling-merchant":.1,"elderly-farmer":.08};
  const portraitMap=campaign.portraits;
  // Slots are left, center and right. A new shot can drop characters who exit the conversation.
  const shots=[
    [3,["マイリーナ","リコリス","トーマ"]],
    [15,[null,"リコリス","イリス"]],
    [19,["ガレン","リコリス","イリス"]],
    [30,["リコリス",null,"上官"]],
    [43,["トーマ","リコリス","マイリーナ"]],
    [48,[null,"リコリス","イリス"]],
    [54,["マイリーナ",null,"トーマ"]],
    [58,["トーマ","リコリス","ヴァルド"]],
    [75,["トーマ","リコリス","マイリーナ"]],
    [80,["ガレン","リコリス","イリス"]],
    [109,[null,"リコリス",null]],
    [114,["ガレン","リコリス","イリス"]],
    [119,["ルークス","リコリス","トーマ"]],
    [149,["ルークス","リコリス",null]],
    [621,["ガレン","リコリス","イリス"]],
    [626,["ルークス","リコリス","トーマ"]],
    [656,["ルークス","リコリス",null]],
    [667,["ガレン","リコリス","イリス"]],
    [680,["ガレン","リコリス","ルークス"]],
    [1354,["ガレン","リコリス","イリス"]],
    [1365,["マイリーナ","リコリス","トーマ"]],
    [1374,["ガレン","リコリス","イリス"]],
    [1411,["トーマ","リコリス","マイリーナ"]],
    [1420,["ガレン","リコリス","イリス"]]
  ];
  const textSpeeds={"遅い":40,"標準":21,"速い":8,"ノーウェイト":0};
  const sherylRecruitSpend=7500;
  const sherylName="シェリル・フォルネ";
  const sherylPortrait="assets/standing/allies/sheryl/sheryl-standing.webp";
  const shopLines=[
    ["sheryl/SHR-S001.mp3", "いらっしゃいませ。旅商人のシェリルと申します。武器に防具、旅のお供まで、いろいろ取り揃えておりますよ"],
    ["sheryl/SHR-S002.mp3", "こんなところで商売になるのかって？　ふふ……お困りの方がいらっしゃるところが、私のお店ですから"],
    ["sheryl/SHR-S003.mp3", "お代さえいただければ、どなたでも大歓迎。どうぞ、ごゆっくりご覧になってくださいね"],
    ["sheryl/SHR-S004.mp3", "あら、いらっしゃい。今日は何をお探しで？"],
    ["sheryl/SHR-S005.mp3", "ご購入どうも～"],
    ["sheryl/SHR-S006.mp3", "はい、確かに"],
    ["sheryl/SHR-S007.mp3", "ご贔屓に。またお会いしましょうね"],
    ["sheryl/SHR-S008.mp3", "これだけご贔屓にしていただいたんですもの。今度は私がお役に立ちましょう。……ふふ、剣も少しは使えるんですよ？"]
  ];
  const freshPlay=()=>({loop:1,gold:0,tutorial:false,progress:{},equipment:{},choices:[],inventory:[],issued:[],
    shopSpent:0,shopGreeted:false,sherylJoined:false});
  const ids=Object.keys(scenario).map(Number).sort((a,b)=>a-b);
  const intervalIds=(from,to)=>ids.filter(id=>id>=from&&id<=to);
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const btn=(label,action,value="",className="",disabled=false)=>
    `<button type="button" data-action="${action}" data-value="${esc(value)}" class="${className}" ${disabled?"disabled":""}>${esc(label)}</button>`;
  const image=(src,className="",alt="")=>`<img class="${className}" src="${src}" alt="${esc(alt)}" draggable="false">`;
  let page="title", play=freshPlay(), board, prepSelection;
  const stageMap=(state=play)=>state.stage>=2?B.campaignMap(state.route,state.stage,state.difficulty):B.fort;
  const stageBG=()=>stageMap().bg??fortBG;
  const deployingParty=()=>board.units.filter(u=>u.side==="ally"&&!u.reserve);
  const stageLabel=(state=play)=>state.stage>=2?`${routes[state.route][0]} ／ ${difficulties[state.difficulty]}`:"";
  let selected, moveTarget, activeSkill, phase, turn, battleNote, result;
  let skillTargets=[], topView=false;
  let animating=false, pendingPromotion=null;
  const moveHistory=[];
  let tutorialSeen=new Set(), story, storyTimer, transition=0;
  let confirmAction, slotsMode;

  function asset(kind,u,pose){
    const slug=u.slug;
    if(kind==="sprites" && !slug){
      const mob={N:"knight",R:"rook",P:"pawn",B:"bishop"}[u.job]??"pawn";
      return `assets/sprites/mobs/${mob}/${mob}-${u.weapon}-${pose}.webp`;
    }
    const suffix=kind==="faces"?"face-256":kind==="standing"?"standing":pose;
    return `assets/${kind}/${u.group}/${slug}/${slug}-${suffix}.webp`;
  }

  function bg(name=fortBG){
    const path=name.startsWith("end-")?"endings":"backgrounds";
    backdrop.style.backgroundImage=`url("assets/${path}/${name}.webp")`;
  }

  function menu(entries,corner=false){
    return `<div class="menu-wrap ${corner?"corner":""}">
      <button type="button" class="menu-toggle" data-action="menu" aria-expanded="false">☰ メニュー</button>
      <div class="menu-list" hidden>${entries.map(([name,action])=>btn(name,action)).join("")}</div>
    </div>`;
  }

  const saveMenu=[["セーブ","save"],["ロード","load"],["ファイルに出力","export"],["ファイルを読み込む","import"]];
  function head(name,sub="",middle="",entries=saveMenu){
    return `<header class="page-head"><h1>${name}${sub?`<span class="phase">${sub}</span>`:""}</h1>${middle}${menu(entries)}</header>`;
  }

  function mount(next,html,background,cue=screenMusic[next]??null){
    if(next!==page){
      audio.stopEffects();
      audio.stopVoice();
    }
    page=next;
    screen.className=next;
    screen.innerHTML=html;
    if(background)bg(background);
    audio.setMusic(cue);
  }

  function title(){
    transition++;
    clearInterval(storyTimer);
    mount("title",`${menu([["オプション","options"],["クレジット","credits"]],true)}
      <div class="title-copy"><h1>叛旗の行方は</h1><div class="rule"></div>
      <div class="title-actions">${btn("はじめから","new","","marked")}
      ${btn("続きから","load")}${btn("ファイルを読み込む","import")}</div></div>`,"title-misty-fortress");
  }

  function modal(title,body,actions){
    delete dialog.dataset.shop;
    dialog.innerHTML=`<h2 id="dialog-title">${esc(title)}</h2>${body}<div class="modal-actions">${actions}</div>`;
    if(!dialog.open)dialog.showModal();
  }

  function confirm(title,body,callback){
    confirmAction=callback;
    modal(title,body,btn("いいえ","dismiss")+btn("はい","confirm","","primary"));
  }

  function message(title,text){
    modal(title,`<p>${esc(text)}</p>`,btn("戻る","dismiss"));
  }

  function options(){
    const slider=(name,key)=>`<label class="option-row"><span>${name}</span><input type="range" min="0" max="100" value="${Number(settings[key])}" data-setting="${key}"><output>${Number(settings[key])}%</output></label>`;
    modal("オプション",slider("BGM音量","bgm")+slider("SE音量","se")+slider("ボイス音量","voice")+
      `<div class="option-row"><span>テキスト表示速度</span><div class="speeds">${Object.keys(textSpeeds).map(name=>btn(name,"speed",name,settings.speed===name?"primary":"")).join("")}</div></div>`,btn("戻る","dismiss"));
  }

  function getSave(){
    return {game:"叛旗の行方は",version:1,screen:page,play:{...play},date:new Date().toISOString()};
  }

  function slots(mode){
    slotsMode=mode;
    const rows=[1,2,3].map(slot=>{
      const data=P.readSlot(slot);
      const desc=data?`${data.play.loop}周目　${data.screen==="ending"?(data.play.ending?.title??"途切れた道"):stageMap(data.play).title+(data.screen==="complete"?" クリア":"")+(data.play.stage>=2?"　"+stageLabel(data.play):"")}　${new Date(data.date).toLocaleString("ja-JP")}`:"セーブデータなし";
      return `<button type="button" data-action="slot" data-value="${slot}" ${!data&&mode==="load"?"disabled":""}>セーブ枠 ${slot}<small>${esc(desc)}</small></button>`;
    }).join("");
    modal(mode==="save"?"セーブ":"ロード",`<div class="slots">${rows}</div>`,btn("戻る","dismiss"));
  }

  function writeSlot(slot){
    try{
      P.set("slot."+slot,getSave());
      message("セーブ完了",`セーブ枠 ${slot} に保存しました。`);
    }catch{message("セーブできませんでした","「ファイルに出力」から保存できます。");}
  }

  function restore(data){
    transition++;
    dialog.close();
    play={...freshPlay(),...data.play};
    result=null;
    tutorialSeen=new Set();
    board=null;
    prepSelection=null;
    play.choices??=[];
    if(play.stage===2&&play.choices.length===0)play.choices[0]=play.difficulty;
    if(data.screen==="ending")ending();
    else if(data.screen==="complete")resumeSecondClear();
    else prepare();
  }

  function exportSave(){
    const a=document.createElement("a");
    const url=URL.createObjectURL(new Blob([JSON.stringify(getSave(),null,2)],{type:"application/json"}));
    a.href=url;
    a.download="hanki-save.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  fileInput.addEventListener("change",async()=>{
    const [file]=fileInput.files;
    fileInput.value="";
    if(!file)return;
    try{
      const data=JSON.parse(await file.text());
      if(!P.valid(data))throw new Error();
      restore(data);
    }catch{message("読み込めませんでした","『叛旗の行方は』の対応するセーブファイルを選んでください。");}
  });

  function startStory(sequence,done){
    if(!sequence.length){done();return;}
    story={sequence,index:0,offset:0,chunk:"",shown:0,done};
    showStory();
  }

  function storyPortraits(row){
    const portraitSpeaker=line=>line.portraitWho??line.who;
    let [first,cast]=shots.findLast(([id])=>id<=row.id);
    if((row.id>=160&&row.id<621)||(row.id>=691&&row.id<1354)||row.id>=1432){
      first=row.id;
      const seen=story.sequence.slice(0,story.index+1).reverse().map(id=>scenario[id])
        .filter(line=>line.scene===row.scene&&portraitMap[portraitSpeaker(line)]).map(portraitSpeaker);
      const shown=[...new Set(seen)].slice(0,3).reverse();
      const others=shown.filter(name=>name!=="リコリス");
      cast=shown.includes("リコリス")?[others[0], "リコリス", others[1]]:shown;
    }
    const heard=new Set(story.sequence.slice(0,story.index+1)
      .filter(id=>id>=first||scenario[id].bg===row.bg)
      .map(id=>portraitSpeaker(scenario[id])));
    return cast.map((name,slot)=>{
      if(!name||!heard.has(name))return "";
      const portrait=portraitMap[name];
      const lift=Math.min(.16,malePortraits[portrait.slug]??0);
      return `<div class="actor-slot slot-${slot}" data-portrait="${portrait.slug}"${lift?` style="--portrait-lift:${lift}"`:""}>
        ${image(asset("standing",portrait),`actor${portraitSpeaker(row)===name?" active":""}`,name)}</div>`;
    }).join("");
  }

  function twoLines(body,raw){
    const measure=getComputedStyle(body);
    const lineHeight=parseFloat(measure.lineHeight);
    const fits=n=>{
      body.textContent=raw.slice(0,n);
      return body.getBoundingClientRect().height<=lineHeight*2+1;
    };
    if(fits(raw.length))return raw;
    let left=1,right=raw.length;
    while(left+1<right){
      const mid=Math.floor((left+right)/2);
      if(fits(mid))left=mid;
      else right=mid;
    }
    for(let i=left;i>=Math.floor(left*.72);i--){
      if(/[。！？、　\n]/.test(raw[i-1]))return raw.slice(0,i);
    }
    return raw.slice(0,left);
  }

  function showStory(animate=true){
    clearInterval(storyTimer);
    const row=scenario[story.sequence[story.index]];
    mount("adv",`<div class="adv-stage">${storyPortraits(row)}</div>
      <button type="button" class="advance-layer" data-action="advance" aria-label="次の台詞"></button>
      ${menu([["オプション","options"],["タイトルへ","ask-title"]],true)}
      <div class="dialogue">
        ${row.who?`<span class="name">${esc(row.who)}</span>`:""}
        <p id="line"></p>
        ${btn("既読スキップ","skip","","skip",!P.isRead(row.id))}
        <span class="next" aria-hidden="true">▼</span>
      </div>`,row.bg,row.id<30||row.id>10000?"downtime":row.id>=1379&&row.id<=1408?"pursuit":"suspicion");
    if(animate&&story.offset===0)audio.playVoice(window.STORY_VOICES[row.id]);
    const body=document.querySelector("#line");
    story.chunk=twoLines(body,row.line.slice(story.offset));
    story.shown=animate?0:story.chunk.length;
    paintStory();
    const delay=textSpeeds[settings.speed]??21;
    if(animate&&delay>0&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
      storyTimer=setInterval(()=>{
        story.shown=Math.min(story.shown+1,story.chunk.length);
        paintStory();
        if(story.shown>=story.chunk.length)clearInterval(storyTimer);
      },delay);
    }else{
      story.shown=story.chunk.length;
      paintStory();
    }
  }

  function paintStory(){
    const body=document.querySelector("#line");
    if(body)body.textContent=story.chunk.slice(0,story.shown);
  }

  function advance(){
    if(story.shown<story.chunk.length){
      story.shown=story.chunk.length;
      clearInterval(storyTimer);
      paintStory();
      return;
    }
    const id=story.sequence[story.index];
    story.offset+=story.chunk.length;
    while(scenario[id].line[story.offset]==="\n")story.offset++;
    if(story.offset<scenario[id].line.length){
      showStory();
      return;
    }
    P.markRead(id);
    story.index++;
    story.offset=0;
    if(story.index>=story.sequence.length)story.done();
    else showStory();
  }

  function skipRead(){
    audio.stopVoice();
    clearInterval(storyTimer);
    while(story.index<story.sequence.length&&P.isRead(story.sequence[story.index]))story.index++;
    story.offset=0;
    if(story.index>=story.sequence.length)story.done();
    else showStory();
  }

  window.addEventListener("resize",()=>{
    if(page==="adv"&&!dialog.open)showStory(false);
  });

  function tutorialChoice(){
    mount("prepare",`<div class="page">${head(B.fort.title,"戦闘前", "",[["オプション","options"],["タイトルへ","ask-title"]])}
      <div class="panel" style="max-width:570px;margin:18vh auto 0">
      <h2>チュートリアル</h2><p>配置と戦闘の操作を、実際の盤面で確認できます。</p>
      <div class="cmd">${btn("チュートリアルを見る","tutorial","yes","primary")}${btn("そのまま戦う","tutorial","no")}</div></div></div>`,fortBG);
  }

  function identity(u){
    return `<div class="identity">${u.slug?image(asset("faces",u)):""}<div><b>${esc(u.name)}</b><small>${B.jobs[u.job]}　Lv ${u.level}</small></div></div>`;
  }

  function stats(u){
    const effects=u.effects.map(e=>`<p class="muted">${esc(e.name)}　${e.stat.toUpperCase()} ${e.amount>0?"+":""}${e.amount} <small>発動側の次のターン開始まで</small></p>`).join("");
    return `<div class="meta"><span>HP ${u.hp}/${u.maxHP}</span><span>ATK ${B.stat(u,"atk")}</span><span>DEF ${B.stat(u,"def")}</span></div>${effects}`;
  }

  const canEditParty=()=>play.stage>=2||play.sherylJoined;

  function prepare(){
    if(!board){
      const map=stageMap();
      const units=play.stage>=2?B.campaignUnits(map,play.progress,play.sherylJoined):B.makeUnits(play.sherylJoined);
      for(const unit of units.filter(u=>u.side==="ally")){
        unit.originalJob=unit.job;
        if(!play.issued.includes(unit.id)){
          const slots=[["weapon","w5-"+unit.weapon],...(unit.armor?[["armor","i17"]]:[])];
          for(const [kind,key] of slots){
            const rank=play.equipment[unit.id]?.[kind]??0;
            const holder=play.inventory.some(item=>item.holder===unit.id&&campaign.items[item.key].kind===kind)?
              undefined:unit.id;
            play.inventory.push({key,rank,holder});
          }
          play.issued.push(unit.id);
        }
        unit.maxHP-=unit.armor?.hp??0;
        delete unit.armor;
        for(const item of play.inventory.filter(item=>item.holder===unit.id)){
          const data=campaign.items[item.key];
          if(!data)continue;
          const upgrade=B.upgrades[item.rank-1];
          if(data.kind==="weapon"){
            unit.weapon=data.weapon;
            unit.equippedWeapon=data.name;
            unit.weaponRank=item.rank;
          }
          if(data.kind==="armor"){
            unit.armor={name:data.name,hp:data.hp+(upgrade?.hp??0),def:data.defense+(upgrade?.def??0)};
            unit.armorRank=item.rank;
          }else unit.def+=data.defense;
          if(data.kind==="accessory"){
            unit.accessory=data.name;
            if(data.job&&!unit.commander)unit.job=data.job;
          }
          unit.atk+=data.atk+(data.kind==="weapon"?(upgrade?.atk??0):0);
          unit.maxHP+=data.kind==="armor"?unit.armor.hp:data.hp;
        }
        if(play.buff==="hp")unit.maxHP+=2;
        if(play.buff==="atk")unit.atk+=1;
        if(play.buff==="def")unit.def+=1;
        unit.hp=unit.maxHP;
      }
      if(canEditParty()){
        const reserve=play.reserve??[];
        const overflow=units.filter(u=>u.side==="ally"&&!u.reinforcement&&!u.commander).reverse();
        if(play.stage===2)overflow.sort((a,b)=>Number(b.id==="toma")-Number(a.id==="toma"));
        while(units.filter(u=>u.side==="ally"&&!reserve.includes(u.id)).length>map.limit)reserve.push(overflow.find(u=>!reserve.includes(u.id)).id);
        for(const unit of units)if(reserve.includes(unit.id)&&!unit.commander&&!unit.reinforcement)unit.reserve=true;
      }
      board={map,units};
    }
    const allies=board.units.filter(u=>u.side==="ally"), unit=allies.find(u=>u.id===prepSelection)??allies[0];
    const rows=allies.map(u=>{
      const fixed=!canEditParty()||u.commander||u.reinforcement;
      return `<tr><td>${btn(u.name.split("・")[0],"inspect",u.id,u===unit?"marked":"")}</td><td>${B.jobs[u.job]}</td>
        <td>${fixed?"固定":btn(u.reserve?"控え":"出撃","toggle-party",u.id,"",u.reserve&&deployingParty().length>=board.map.limit)}</td></tr>`;
    }).join("");
    mount("prepare",`<div class="page">${head(board.map.title,"出撃準備",stageLabel()?`<span class="turn">${stageLabel()}</span>`:"",[...saveMenu,["オプション","options"],["タイトルへ","ask-title"]])}
      <div class="wallet"><span>所持金 <strong>${play.gold} G</strong></span>
        ${play.stage===10?`<span>第2〜9戦　${formatCounts()}</span>`:""}</div>
      <div class="prep-grid">
        <section class="panel"><h2>出撃編成 <small>${deployingParty().length} / ${board.map.limit}</small></h2>
          <table class="roster"><thead><tr><th>名前</th><th>兵種</th><th>出撃</th></tr></thead><tbody>${rows}</tbody></table>
        </section>
        <section class="panel">${identity(unit)}${stats(unit)}
          <dl class="equip"><div><dt>武器</dt><dd>${unit.equippedWeapon??"鉄の"+B.weapons[unit.weapon]}${unit.weaponRank?"＋"+unit.weaponRank:""}</dd></div><div><dt>防具</dt><dd>${unit.armor?`${esc(unit.armor.name)}${unit.armorRank?"＋"+unit.armorRank:""} <small>HP ＋${unit.armor.hp}／DEF ＋${unit.armor.def}</small>`:"未装備"}</dd></div><div><dt>アクセサリー</dt><dd>${unit.accessory??"未装備"}</dd></div></dl>
        </section>
      </div>
      <div class="controls end">${play.stage>=2?btn("店","shop"):""}${play.stage>=2||play.loop>1?btn("装備","equipment",unit.id)+btn("装備強化","upgrade",unit.id):""}${btn("配置へ進む","deploy","","primary")}</div></div>`,stageBG());
  }

  function conditions(){
    return `<p><small>勝利</small>　${board.map.boss?esc(board.units.find(u=>u.id===board.map.boss).name)+"撃破":"敵全滅"}</p><p><small>敗北</small>　リコリス撃破</p>`;
  }

  function hintOnce(name,next){
    if(play.tutorial&&!tutorialSeen.has(name)){
      tutorialSeen.add(name);
      if(next)next();
      else message("チュートリアル",tutorial[name]);
    }else if(next)next(false);
  }

  const pieceGuide={
    P:"正面の空きマスに1マス移動し、斜め前1マスの敵を攻撃します。敵のポーンは図と逆向きです。味方は最奥列に到達すると昇格できます。",
    N:"縦または横に2マス、そこから直角に1マスの位置に移動・攻撃できます。途中の駒や障害物は飛び越えられます。",
    B:"斜め方向に何マスでも移動・攻撃できます。途中の駒や障害物を越えることはできません。",
    R:"縦横方向に何マスでも移動・攻撃できます。途中の駒や障害物を越えることはできません。",
    Q:"縦・横・斜め方向に何マスでも移動・攻撃できます。途中の駒や障害物を越えることはできません。",
    K:"縦・横・斜め方向に1マス移動・攻撃できます。"
  };
  const weaponIcons={
    spear:'<path d="M8 1 11 6 8 9 5 6Z M8 8v7"/>',
    sword:'<path d="M8 1 10 4 9 10H7L6 4Z M4 11h8 M8 11v4"/>',
    axe:'<path d="M7 2v13 M7 4c3 0 4-1 6-2v8c-2-1-3-2-6-2Z"/>'
  };

  function weaponGuide(){
    const weapon=name=>`<span class="weapon-mark ${name}">
      <svg viewBox="0 0 16 16" aria-hidden="true">${weaponIcons[name]}</svg>${B.weapons[name]}</span>`;
    return `<div class="weapon-guide" role="img" aria-label="武器の三すくみ。槍は剣に、剣は斧に、斧は槍に有利">
      <small>武器の三すくみ</small>
      <div class="weapon-cycle" aria-hidden="true">
        ${weapon("spear")}<span class="weapon-arrow">›</span>${weapon("sword")}<span class="weapon-arrow">›</span>${weapon("axe")}
        <svg class="weapon-return" viewBox="0 0 132 8" preserveAspectRatio="none" aria-hidden="true">
          <path d="M127 1v1q0 3-4 3H5 M9 2 5 5 9 7.75"/>
        </svg>
      </div></div>`;
  }

  function pieceHelp(job="P",refocus=false){
    if(!Object.hasOwn(pieceGuide,job))return;
    const actor={job,side:"ally",cell:"D4",hp:1};
    const example={map:{width:7,height:7,blocked:[]},units:[actor]};
    const moves=new Set(B.actions(example,actor));
    const tiles=Array.from({length:49},(_,i)=>{
      const cell=B.coord(i%7,Math.floor(i/7));
      if(cell===actor.cell)return '<span class="guide-cell guide-unit">◆</span>';
      // Treat each square as the sole enemy to illustrate unobstructed attack range.
      const attack=B.actions({...example,units:[actor,{side:"enemy",cell,hp:1}]},actor).includes(cell);
      const kind=moves.has(cell)?(attack?"both":"step"):(attack?"strike":"");
      const marker={both:"●",step:"○",strike:"×"}[kind]??"";
      return `<span class="guide-cell ${kind}">${marker}</span>`;
    }).join("");
    const choices=Object.keys(pieceGuide).map(key=>
      `<button type="button" data-action="piece-select" data-value="${key}" aria-pressed="${key===job}" class="${key===job?"primary":""}">${B.jobs[key]}</button>`
    ).join("");
    modal("駒種について",`<div class="piece-guide">
      <div class="piece-choices" role="group" aria-label="駒種を選ぶ">${choices}</div>
      <div class="piece-detail"><div>
        <div class="piece-forward" aria-hidden="true">↑ 敵陣</div>
        <div class="piece-diagram" aria-hidden="true">${tiles}</div>
      </div><div class="piece-description"><h3>${B.jobs[job]}</h3><p>${pieceGuide[job]}</p>
        <div class="piece-key"><span><b class="guide-cell step">○</b> 移動のみ</span>
          <span><b class="guide-cell strike">×</b> 攻撃のみ</span>
          <span><b class="guide-cell both">●</b> 空きマスなら移動 ／ 敵がいれば攻撃</span></div>
      </div></div></div>`,btn("閉じる","dismiss"));
    if(refocus)dialog.querySelector('[aria-pressed="true"]')?.focus();
  }

  function grid(deploying=false){
    const {map}=board;
    const unit=board.units.find(u=>u.id===selected);
    const isReady=unit?.hp>0&&unit.side==="ally"&&!unit.spent&&phase==="ally"&&!result;
    const choices=isReady&&!deploying?(activeSkill?B.targets(board,unit,activeSkill):B.actions(board,unit)):[];
    const extra=activeSkill&&moveTarget&&unit?B.affected(board,unit,moveTarget,activeSkill).map(v=>v.cell):[];
    const rows=Array.from({length:map.height},(_,y)=>{
      const cells=Array.from({length:map.width},(_,x)=>{
        const cell=B.coord(x,y), u=B.at(board,cell);
        const classes=["sq"];
        if((x+y)%2)classes.push("alt");
        if(u)classes.push(u.side);
        if(map.blocked.includes(cell))classes.push("blocked");
        if(u?.spent&&!deploying)classes.push("spent");
        if(deploying&&map.deploy.includes(cell))classes.push("deployable");
        if(choices.includes(cell))classes.push(activeSkill?"skill":u?"attack":"move");
        if(!result&&((u&&u.id===selected)||cell===moveTarget||skillTargets.includes(cell)||extra.includes(cell)))classes.push("chosen");
        const label=u?.side==="ally"?u.name.split("・")[0]+(u.promotedFrom?`／${B.jobs[u.job]}`:""):u?`${B.jobs[u.job]}／${B.weapons[u.weapon]}`:"";
        const effectIcon=u?.effects.length?`<span class="effects">${u.effects.some(e=>e.amount>0)?"↑":""}${u.effects.some(e=>e.amount<0)?"↓":""}</span>`:"";
        const tile=u?`${image(asset("sprites",u,"idle"),"sprite")}
          ${u.commander?'<span class="chief" aria-hidden="true">◆</span>':""}${effectIcon}
          ${!deploying?`<span class="hp-track" aria-hidden="true"><i style="width:${u.hp/u.maxHP*100}%"></i></span>`:""}
          <span class="label">${esc(label)}</span>`
          :map.blocked.includes(cell)?'<span aria-hidden="true">×</span>':deploying&&map.deploy.includes(cell)?'<span class="dot">●</span>'
          :choices.includes(cell)&&!activeSkill?'<span class="move-tag">移動</span>':"";
        return `<button type="button" data-action="square" data-value="${cell}" class="${classes.join(" ")}"
          aria-label="${cell} ${esc(u?`${u.name} ${label} HP ${u.hp}/${u.maxHP}`:map.blocked.includes(cell)?"通行不可":"空きマス")}"
          ${!deploying&&(phase!=="ally"||result)?"disabled":""}>${tile}</button>`;
      }).join("");
      return deploying?cells:`<div class="grid-row" style="--inset:${(map.height-1-y)*1.45}%">${cells}</div>`;
    }).join("");
    const legend=deploying?'<span class="blue">● 味方の配置可能マス</span><span class="red">■ 敵の初期位置</span><span class="gold">◆ 指揮官</span>'
      :activeSkill?'<span>紫枠　スキル対象</span>':'<span class="blue">青枠　移動可能</span><span class="red">赤枠　攻撃可能</span><span class="gold">◆ 指揮官</span>';
    return `<section class="panel board-panel"><div class="board-head">${weaponGuide()}
      <div class="board-help">${deploying?"<small>味方先攻</small>":btn(topView?"鳥瞰に切替":"上面に切替","board-view","","guide-button",Boolean(result))}
        ${btn("駒種について","piece-help","","guide-button",Boolean(result))}</div></div>
      <div class="board-frame" style="--cols:${map.width};--rows:${map.height}">
        <div class="coordinate-cols" aria-hidden="true">${Array.from({length:map.width},(_,i)=>`<span>${String.fromCharCode(65+i)}</span>`).join("")}</div>
        <div class="coordinate-rows" aria-hidden="true">${Array.from({length:map.height},(_,i)=>`<span>${i+1}</span>`).join("")}</div>
        <div class="board${!deploying&&topView?" top-view":""}">${rows}</div>
      </div><div class="legend">${legend}</div>
      ${deploying?"":`<p class="battle-note" aria-live="polite">${esc(battleNote)}</p><div class="controls">${btn("移動を取り消す","undo-move","","",!moveHistory.length||phase!=="ally"||Boolean(result))}${btn("ターン終了","end-turn","","",phase!=="ally"||Boolean(result))}</div>`}</section>`;
  }

  function deployment(){
    const allies=deployingParty(), count=allies.filter(u=>u.cell).length;
    const rows=allies.map(u=>`<tr><td>${btn(u.name.split("・")[0],"placement",u.id,selected===u.id?"marked":"")}</td><td>${B.jobs[u.job]}</td><td>${u.cell??"未配置"}</td></tr>`).join("");
    mount("deploy",`<div class="page">${head(board.map.title,"初期配置","",[["勝敗条件","conditions"],["オプション","options"],["タイトルへ","ask-title"]])}
      <div class="layout deploy">${grid(true)}<div class="stack">
        <section class="panel"><h2>勝敗条件</h2>${conditions()}</section>
        <section class="panel"><h2>出撃メンバー</h2><p>配置済み ${count} / ${allies.length}</p>
          <table class="roster"><thead><tr><th>名前</th><th>兵種</th><th>配置</th></tr></thead><tbody>${rows}</tbody></table></section>
      </div></div><div class="controls"><div class="cmd placement-controls">${btn("準備に戻る","prepare")}${btn("配置を取り消す","undo-move","","",!moveHistory.length)}</div><div>${count===allies.length?"":`<small>あと${allies.length-count}人を配置　</small>`}${btn("戦闘開始","start-battle","","primary",count!==allies.length)}</div></div></div>`,stageBG());
  }

  function actionForecast(u,target,s){
    const future=[];
    if(!s||s.attack){
      const p=B.predict(u,target,s);
      future.push(`武器相性　<strong>${B.affinity(u,target)}</strong>`,
        `与ダメージ　<strong>${p.dealt}</strong>　敵HP ${target.hp} → ${Math.max(0,target.hp-p.dealt)}`,
        p.counter?`反撃　<strong>${p.counter}</strong>　味方HP ${u.hp} → ${Math.max(0,u.hp-p.counter)}`:"反撃なし");
      if(p.move)future.push("撃破後、対象マスへ進入");
      if(p.kill&&s?.stat)return future;
    }
    if(s?.swap)future.push(`${esc(u.name)} ${u.cell} ⇄ ${target.cell} ${esc(target.name)}`);
    if(s?.move)future.push(`${u.cell} → ${moveTarget}`);
    if(s?.heal||s?.healPercent)for(const v of B.affected(board,u,moveTarget,s)){
      const hp=B.heal(v,s);
      future.push(`${esc(v.name.split("・")[0])}　HP ${v.hp} → ${v.hp+hp}/${v.maxHP}（+${hp}）`);
    }
    if(["atk","def"].includes(s?.stat))for(const v of B.affected(board,u,moveTarget,s)){
      const modified={...v,effects:[...v.effects,{stat:s.stat,amount:s.amount}]};
      future.push(`${esc(v.name.split("・")[0])}　${s.stat.toUpperCase()} ${B.stat(v,s.stat)} → ${B.stat(modified,s.stat)}`);
    }
    return future;
  }

  function rightPanel(u){
    if(!u||result)return `<section class="panel"><h2>スキル</h2><p class="muted">駒を選ぶとスキルを確認できます。</p></section>`;
    const target=moveTarget?B.at(board,moveTarget):null;
    if(moveTarget){
      const grouped=activeSkill?.all?B.targets(board,u,activeSkill):skillTargets;
      const forecasts=grouped.length?grouped.flatMap(cell=>{
        const opponent=B.at(board,cell);
        return [`<strong>${esc(opponent.name)}</strong>`,...actionForecast(u,opponent,activeSkill)];
      }):actionForecast(u,target,activeSkill);
      const count=activeSkill?.select?`<p>対象 ${grouped.length} / ${activeSkill.select}（最低 ${activeSkill.minimum??1}）</p>`:"";
      const ready=grouped.length>=(activeSkill?.minimum??0);
      return `<section class="panel"><h2>${activeSkill?"発動予測":"戦闘予測"}</h2>
        ${activeSkill?`<p>${esc(activeSkill.name)}　<small>残り ${B.remaining(u,activeSkill)} / ${B.maxUses(u,activeSkill)}</small></p>`:""}
        ${count}${target&&target!==u&&!grouped.length?identity(target)+stats(target):""}
        <div class="forecast">${forecasts.map(line=>`<p>${line}</p>`).join("")}</div>
        <div class="cmd">${btn(activeSkill?"発動":"攻撃する","execute","","primary",!ready)}${btn("キャンセル","cancel-action")}</div>
      </section>`;
    }
    if(activeSkill)return `<section class="panel"><h2>${esc(activeSkill.name)}</h2><p>${esc(activeSkill.scope)}</p>
      <p>${esc(activeSkill.detail)}</p><p>盤面で対象を選んでください。</p>
      <div class="cmd">${btn("キャンセル","cancel-action")}</div></section>`;
    const yours=u.side==="ally";
    const cards=B.skills(u).map(s=>{
      const left=B.remaining(u,s), hasTarget=B.targets(board,u,s).length>=(s.minimum??1);
      const reason=!left?"使用回数なし":u.spent?"行動済み":!hasTarget?"範囲内に対象なし":"";
      return `<article class="skill-card"><span class="uses">残り ${left}/${B.maxUses(u,s)}</span>
        ${yours&&!reason?btn(s.name,"skill",s.name):`<b>${esc(s.name)}</b>`}
        <small>${s.category} ／ ${esc(s.scope)}</small><p>${esc(s.detail)}</p>
        ${yours&&reason?`<small>${reason}</small>`:""}</article>`;
    }).join("");
    return `<section class="panel"><h2>スキル</h2><div class="skill-list">${cards||"<p class='muted'>所持スキルなし</p>"}</div></section>`;
  }

  function combat(){
    B.updatePassives(board);
    const u=board.units.find(v=>v.id===selected&&v.hp>0);
    const combatCue=board.map.stage===10?(play.route===2&&play.difficulty===2?"emperor":"routeFinal"):[3,6,9].includes(board.map.stage)?"boss":"battle";
    mount("combat",`<div class="page">${head(board.map.title,"",`<span class="turn">第${turn}ターン　${phase==="ally"?"味方":"敵"}の手番</span>`,[["勝敗条件","conditions"],["オプション","options"],["タイトルへ","ask-title"]])}
      <div class="layout combat"><section class="panel status-panel"><h2>${u?.side==="enemy"?"敵の情報":"味方の情報"}</h2>
        ${u?identity(u)+`<p>武器　${u.equippedWeapon??(u.weapon==="greatsword"?"大剣":(u.weaponGrade??"鉄")+"の"+B.weapons[u.weapon])}${u.weaponRank?"＋"+u.weaponRank:""}</p>`+stats(u)
          +`<p><small>${u.spent?"行動済み":"未行動"}</small></p>`:'<p class="muted">盤面から駒を選択</p>'}
      </section>${grid()}${rightPanel(u)}</div></div>
      ${result?`<div class="conclusion ${result}"><div><h2>${result==="win"?"勝利":"敗北"}</h2>
        <p>${result==="win"?(board.map.boss?esc(board.units.find(u=>u.id===board.map.boss).name)+"を撃破":"敵全滅"):"リコリスが倒れた"}</p>
        ${btn(result==="win"?"リザルトへ":"次へ","result","","primary")}</div></div>`:""}`,stageBG(),combatCue);
  }

  function clearAction(nextSelection=selected){
    selected=nextSelection;
    moveTarget=null;
    activeSkill=null;
    skillTargets=[];
  }

  function handleCell(cell){
    const u=B.at(board,cell);
    if(page==="deploy"){
      const actor=board.units.find(v=>v.id===selected&&v.side==="ally");
      if(actor&&board.map.deploy.includes(cell)&&!u){
        moveHistory.push({unit:actor,from:actor.cell});
        actor.cell=cell;
      }
      else if(u?.side==="ally")selected=u.id;
      deployment();
      return;
    }
    if(page!=="combat"||phase!=="ally"||result)return;
    const current=board.units.find(v=>v.id===selected);
    const enabled=current?.hp>0&&current.side==="ally"&&!current.spent;
    if(enabled&&activeSkill&&B.targets(board,current,activeSkill).includes(cell)){
      if(activeSkill.select){
        if(skillTargets.includes(cell))skillTargets=skillTargets.filter(target=>target!==cell);
        else if(skillTargets.length<activeSkill.select)skillTargets.push(cell);
        moveTarget=skillTargets[0]??null;
      }else moveTarget=cell;
      combat();
      return;
    }
    if(enabled&&!activeSkill&&B.actions(board,current).includes(cell)){
      if(u){
        moveTarget=cell;
        combat();
        hintOnce("attack");
      }else perform(current,cell);
      return;
    }
    if(u&&!activeSkill){
      if(u.side==="ally"&&u.id!==selected)battleVoice(u,"select");
      clearAction(u.id);
      combat();
      if(u.side==="ally")hintOnce("select");
    }else if(!activeSkill){
      clearAction(null);
      combat();
    }
  }

  function undoMove(){
    if(animating||!moveHistory.length)return;
    if(page!=="deploy"&&(page!=="combat"||phase!=="ally"||result))return;
    const {unit,from,job}=moveHistory.pop();
    unit.cell=from;
    clearAction(unit.id);
    if(page==="deploy"){
      deployment();
    }else{
      if(unit.job!==job){
        unit.job=job;
        delete unit.promotedFrom;
      }
      unit.spent=false;
      battleNote=unit.name+"の移動を取り消した";
      combat();
    }
  }

  function duelFighter(unit,state){
    const {pose="idle", hp=unit.hp, motion="", damage=null}=state??{};
    const widePose=pose==="attack"?{iris:" iris-attack","veronica-blueciel":" veronica-attack",sheryl:" sheryl-attack"}[unit.slug]??"":"";
    return `<div class="duel-fighter ${unit.side}">
      <div class="duel-model ${motion}${widePose}">${image(asset("sprites",unit,pose))}</div>
      ${damage===null?"":`<span class="duel-damage" aria-hidden="true">−${damage}</span>`}
      <div class="duel-status"><strong>${esc(unit.name)}</strong>
        <div class="duel-hp"><span>HP ${hp} / ${unit.maxHP}</span><progress max="${unit.maxHP}" value="${hp}" aria-label="HP"></progress></div>
      </div></div>`;
  }

  const voiceVariants={};
  function battleVoiceFolder(unit){
    if(unit.slug)return unit.slug;
    if(unit.group==="mobs"&&board&&/宿場の賞金稼ぎ|ヴィオラの帳面/.test(board.map.title)){
      return "bandits";
    }
  }

  function battleVoice(unit,cue){
    const folder=battleVoiceFolder(unit);
    const file=window.BATTLE_VOICES[folder]?.[cue];
    if(Array.isArray(file)){
      const key=folder+":"+cue;
      const index=voiceVariants[key]??0;
      voiceVariants[key]=(index+1)%file.length;
      audio.playVoice(folder+"/"+file[index]);
    }else if(file)audio.playVoice(folder+"/"+file);
  }

  function impactVoice(defender,hp,damage){
    battleVoice(defender,!hp?"retreat":damage>=defender.maxHP/3?"heavyHit":"hit");
  }

  function showDuel(actor,target,skill,finish){
    const {dealt,counter}=B.predict(actor,target,skill);
    duel.style.setProperty("--duel-bg",`url("assets/backgrounds/${stageBG()}.webp")`);
    const defenderHP=Math.max(0,target.hp-dealt), actorHP=Math.max(0,actor.hp-counter);
    const counterReady=Boolean(counter);
    const actionName=skill?.name??"攻撃";
    const actorSide=actor.side==="ally"?"味方":"敵軍";
    const motionScale=matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.7 : 1;
    const resultHold=1150;
    function draw(label,first,second){
      const [left,right]=actor.side==="ally"?[[actor,first],[target,second]]:[[target,second],[actor,first]];
      duel.innerHTML=`<div class="duel-arena">
        <p class="duel-label" role="status">${esc(label)}</p>
        <div class="duel-pair">${duelFighter(...left)}${duelFighter(...right)}</div>
      </div>`;
    }
    const beats=[
      [330,()=>draw(actionName,{motion:"windup"})],
      [145,()=>{
        draw(actionName,{pose:"attack",motion:"lunge"});
        audio.playEffect(actor.weapon);
        battleVoice(actor,skill?"skill":"attack");
      }],
      [220,()=>{
        draw(actionName,{pose:"attack",motion:"followthrough"},{pose:"hit",motion:"recoil",hp:defenderHP,damage:dealt});
        audio.playEffect("impact");
        impactVoice(target,defenderHP,dealt);
      }],
      [counterReady?550:resultHold,()=>{
        if(!counterReady){close();return;}
        draw("反撃",null,{hp:defenderHP});
      }],
      [160,()=>draw("反撃",null,{motion:"windup",hp:defenderHP})],
      [145,()=>{
        draw("反撃",null,{pose:"attack",motion:"lunge",hp:defenderHP});
        audio.playEffect(target.weapon);
        battleVoice(target,"attack");
      }],
      [220,()=>{
        draw("反撃",{pose:"hit",motion:"recoil",hp:actorHP,damage:counter},{pose:"attack",motion:"followthrough",hp:defenderHP});
        audio.playEffect("impact");
        impactVoice(actor,actorHP,counter);
      }],
      [resultHold,close]
    ];
    const token=transition;
    let closed=false;
    function close(){
      if(closed)return;
      closed=true;
      duel.hidden=true;
      duel.innerHTML="";
      animating=false;
      screen.inert=false;
      if(!defenderHP)battleVoice(actor,"defeat");
      else if(!actorHP)battleVoice(target,"defeat");
      finish();
    }
    function next(index){
      if(index>=beats.length)return;
      const [delay,step]=beats[index];
      setTimeout(()=>{
        if(transition!==token||page!=="combat")return;
        step();
        if(!closed)next(index+1);
      },delay===resultHold?delay:delay*motionScale);
    }
    animating=true;
    screen.inert=true;
    duel.hidden=false;
    draw(actorSide+"の"+actionName);
    next(0);
  }

  function selectPromotion(unit){
    pendingPromotion=unit;
    const descriptions={N:"L字に跳ぶ",B:"斜めに進む",R:"縦横に進む"};
    const buttons=B.promotionJobs.map(job=>btn(B.jobs[job]+"　"+descriptions[job],"promote",job)).join("");
    modal("ポーンの昇格",
      `<p>${esc(unit.name.split("・")[0])}が敵陣の最奥列に到達しました。</p><p>この戦闘中の兵種を選んでください。</p>`,
      buttons);
  }

  dialog.addEventListener("cancel",event=>{
    if(pendingPromotion){event.preventDefault();return;}
    if(!dialog.dataset.shop)return;
    event.preventDefault();
    if(dialog.dataset.shop==="list")shopFarewell();
    if(dialog.dataset.shop==="confirm")shop(dialog.dataset.shopMode);
    if(dialog.dataset.shop==="farewell")closeShop();
  });

  function perform(unit,cell,skill,onComplete){
    const target=B.at(board,cell);
    if(phase==="ally"){
      if(!skill&&!target)moveHistory.push({unit,from:unit.cell,job:unit.job});
      else moveHistory.length=0;
    }
    function commit(){
      const event=B.resolve(board,unit,cell,skill,skillTargets.slice(1));
      battleNote=event.say;
      if(event.support)audio.playEffect("support");
      clearAction();
      result=B.outcome(board);
      if(result)clearAction(null);
      combat();
      if(!result){
        const eligible=[unit,skill?.swap?target:null].find(candidate=>B.canPromote(candidate,board.map));
        if(eligible){selectPromotion(eligible);return;}
      }
      onComplete?.();
    }
    const cells=skill?.all?B.targets(board,unit,skill):skill?.select?skillTargets:[cell];
    const opponents=cells.map(position=>B.at(board,position)).filter(Boolean);
    function animate(index){
      if(index===opponents.length){commit();return;}
      showDuel(unit,opponents[index],skill,()=>animate(index+1));
    }
    if(target&&(!skill||skill.attack))animate(0);
    else{
      if(skill)battleVoice(unit,"skill");
      commit();
    }
  }

  function enemyTurn(){
    phase="enemy";
    moveHistory.length=0;
    clearAction(null);
    B.startSide(board,"enemy");
    battleNote="敵軍の行動";
    combat();
    const current=transition;
    let acted=false;
    function step(){
      if(transition!==current||page!=="combat"||result)return;
      if(dialog.open){setTimeout(step,220);return;}
      const next=B.chooseEnemy(board);
      if(next){
        acted=true;
        perform(next.u,next.cell,next.s,()=>setTimeout(step,420));
      }else{
        B.startSide(board,"ally");
        turn++;
        phase="ally";
        battleNote=acted?"味方の手番":"敵軍は待機した。味方の手番";
        combat();
      }
    }
    setTimeout(step,320);
  }

  function resultScreen(){
    const rows=B.rewards(board);
    const mvp=rows.find(u=>u.mvp);
    let leveledUp=false;
    const gold=board.map.gold??300;
    play.gold+=gold;
    for(const growth of rows){
      const unit=board.units.find(member=>member.id===growth.id);
      const levelsGained=growth.level-unit.level;
      leveledUp||=levelsGained>0;
      unit.maxHP+=levelsGained;
      unit.level=growth.level;
      unit.xp=(unit.xp+growth.xp)%100;
      play.progress[unit.id]={level:unit.level,xp:unit.xp};
    }
    const tbody=rows.map(u=>`<tr class="${u.mvp?"mvp":""}">
      <td>${image(asset("faces",u))}${esc(u.name.split("・")[0])}${u.mvp?"　<small>MVP</small>":""}</td>
      <td>${u.xp?"+"+u.xp:"EXPなし"}</td><td>Lv ${u.previousLevel}${u.level>u.previousLevel?" → "+u.level:""}</td>
      <td>${u.hp?"生存":"撤退"}</td></tr>`).join("");
    const details=rows.filter(u=>u.level>u.previousLevel).map(u=>{
      const gained=B.skills(u).filter(s=>!B.skills({...u,level:u.previousLevel}).some(before=>before.name===s.name));
      return `<p>${esc(u.name)}　最大HP ${u.maxHP} → ${u.maxHP+u.level-u.previousLevel}
        ${gained.map(s=>`<br>習得　${esc(s.name)}`).join("")}</p>`;
    }).join("");
    mount("result",`<div class="page">${head("戦闘リザルト",board.map.title,'<span class="turn">勝利</span>',[["オプション","options"]])}
      <div class="result-grid"><div class="stack"><section class="panel"><h2>獲得ゴールド</h2><p class="amount">+${gold} G</p></section>
      <section class="panel"><h2>MVP</h2><p class="mvp-name">${image(asset("faces",mvp))}${esc(mvp.name)}</p><p>追加EXP　+40</p></section></div>
      <section class="panel"><h2>出撃メンバー</h2><table class="roster">
      <thead><tr><th>名前</th><th>獲得EXP</th><th>レベル</th><th>戦闘終了時</th></tr></thead><tbody>${tbody}</tbody></table>
      <div class="controls end">${btn("成長詳細","growth")}</div><div id="growth" hidden>${details}</div></section></div>
      <div class="controls end">${btn("次へ","after-win","","primary")}</div></div>`,stageBG());
    if(leveledUp)audio.playEffect("levelUp");
  }

  function routeScreen(){
    const items=routes.map(([name,explanation],index)=>`<button data-action="route" data-value="${index}" class="${index===0?"marked":""}">${name}<small>${explanation}</small></button>`).join("");
    mount("route",`<div class="route-copy"><h1>道を選ぶ</h1><div class="route-list">${items}</div></div>`,fortBG);
  }

  let afterEvent;
  function travelEvent(continueStory){
    delete play.buff;
    if(Math.random()>=.8){continueStory();return;}
    const eventIndex=Math.floor(Math.random()*campaign.events.length);
    const event=campaign.events[eventIndex];
    startStory(event.rows,()=>{
      const route=play.stage>=2?play.route:0;
      const difficulty=play.stage>=2?play.difficulty:1;
      let reward="報酬なし";
      if(eventIndex<3){
        const kind=eventIndex===1?(Math.random()<.6?"armor":"accessory"):"weapon";
        const tiers=["通常店売り","上位店売り","限定"];
        const rates=[[.7,.27],[.65,.30],[.60,.32],[.54,.31],[.47,.34],[.41,.36],[.48,.34],[.38,.37],[.20,.40]][route*3+difficulty];
        const draw=Math.random();
        const tier=tiers[draw<rates[0]?0:draw<rates[0]+rates[1]?1:2];
        const pool=Object.keys(campaign.items).filter(key=>campaign.items[key].kind===kind&&campaign.items[key].tier===tier);
        const key=pool[Math.floor(Math.random()*pool.length)];
        play.inventory.push({key,rank:0});
        reward=campaign.items[key].name+"を入手";
      }else if(eventIndex<6){
        const gold=Math.round([80,120,160][eventIndex-3]*[1,1.05,1.1][route]*[1,1.15,1.35][difficulty]);
        play.gold+=gold;
        reward=gold+" G を獲得";
      }else if(eventIndex<9){
        const id=["toma","lycoris","garen"][eventIndex-6];
        const exp=50;
        const old=play.progress[id]??{level:1,xp:0};
        const total=old.xp+exp;
        play.progress[id]={level:Math.min(30,old.level+Math.floor(total/100)),xp:total%100};
        reward=["トーマ","リコリス","ガレン"][eventIndex-6]+"が "+exp+" EXP 獲得";
      }else if(eventIndex>=12){
        play.buff=["hp","atk","def"][eventIndex-12];
        reward=["次戦の最大HP＋2","次戦のATK＋1","次戦のDEF＋1"][eventIndex-12];
      }
      afterEvent=continueStory;
      mount("route",`<div class="route-copy"><h1>${esc(event.name)}</h1><p>${reward}</p>
        <div class="cmd">${btn("続ける","event-next","","primary")}</div></div>`,scenario[event.rows.at(-1)].bg,null);
    });
  }

  const allowedWeapons={lycoris:["sword","spear","axe"],iris:["sword","spear"],emina:["axe","spear"],kai:["sword","axe"],livia:["sword","spear","axe"],"rem-vane":["sword","spear","axe"]};
  function canEquip(unit,item){
    return item.kind==="accessory"?(!item.job||!unit.commander):
      item.kind!=="weapon"||(allowedWeapons[unit.id]??[B.allies.find(row=>row[0]===unit.id)?.[3]??unit.weapon]).includes(item.weapon);
  }

  function sellPrice(item){
    return Math.ceil((campaign.items[item.key].price||500)*.3)
      +Math.ceil(B.upgrades.slice(0,item.rank).reduce((sum,step)=>sum+step.cost,0)*.3);
  }

  function refreshPreparation(){
    const positions=new Map(board.units.filter(u=>u.side==="ally").map(u=>[u.id,u.cell]));
    board=null;
    prepare();
    for(const unit of deployingParty())unit.cell=positions.get(unit.id)??null;
  }

  function shopModal(state,body,actions){
    modal("旅商人の店",body,actions);
    dialog.dataset.shop=state;
  }

  function merchantSpeech(state,index,actions,extra=""){
    const [voice,text]=shopLines[index];
    shopModal(state,`<div class="merchant-speech">
      ${image(sherylPortrait,"merchant-portrait",sherylName)}
      <div><strong>${sherylName}</strong><p>${esc(text)}</p>${extra}</div></div>`,actions);
    audio.playVoice(voice);
  }

  function shopIntro(index){
    merchantSpeech("intro",index,btn(index===2?"商品を見る":"次へ","shop-intro",index+1,"primary"));
  }

  function openShop(){
    if(!(play.stage>=2))return;
    if(!play.shopGreeted){shopIntro(0);return;}
    shop("buy",3);
  }

  function shopFarewell(){
    merchantSpeech("farewell",6,btn("閉じる","shop-close","","primary"));
  }

  function closeShop(){
    audio.stopVoice();
    delete dialog.dataset.shop;
    dialog.close();
  }

  function inShopStock(item){
    return Boolean(item?.price&&(item.tier==="通常店売り"||play.stage>=5));
  }

  function shop(mode="buy",line){
    const buying=mode==="buy";
    const toggle=btn("購入","shop-tab","buy",buying?"primary":"")+btn("売却","shop-tab","sell",buying?"":"primary");
    const list=buying?Object.entries(campaign.items).filter(([,item])=>inShopStock(item)).map(([key,item])=>
        btn(item.name+"　"+item.price+" G","purchase",key,"",play.gold<item.price)).join("")
      :play.inventory.map((item,index)=>item.holder?"":btn(campaign.items[item.key].name+(item.rank?" ＋"+item.rank:"")+"　"+sellPrice(item)+" G","sell",index)).join("");
    shopModal("list",`<div class="merchant-speech">
      ${image(sherylPortrait,"merchant-portrait",sherylName)}
      <div><strong>${sherylName}</strong>${line===undefined?"":`<p>${esc(shopLines[line][1])}</p>`}
      <p>所持金 ${play.gold} G</p></div></div><div class="cmd">${toggle}</div>
      <div class="store-list">${list||"<p>売却できる装備がありません。</p>"}</div>`,btn("店を出る","shop-leave"));
    if(line!==undefined)audio.playVoice(shopLines[line][0]);
  }

  function shopConfirm(mode,key,name,price){
    shopModal("confirm",`<p>${esc(name)}を ${price} G で${mode==="buy"?"購入":"売却"}しますか？</p>`,
      btn("いいえ","shop-tab",mode)+btn("はい","trade",key,"primary"));
    dialog.dataset.shopMode=mode;
  }

  function equipment(id){
    const unit=board.units.find(u=>u.id===id&&u.side==="ally");
    if(!unit)return;
    const list=play.inventory.map((item,index)=>{
      const data=campaign.items[item.key];
      if(item.holder===id)return data.kind==="weapon"?`<p>${esc(data.name)}（装備中）</p>`:
        btn(data.name+" を外す","clear-item",id+":"+index);
      if(item.holder||!canEquip(unit,data))return "";
      return btn(data.name+(item.rank?" ＋"+item.rank:"")+"　装備","equip-item",id+":"+index);
    }).join("");
    modal("装備",`<p>${esc(unit.name)}</p><div class="store-list">${list||"<p>装備できる所持品がありません。</p>"}</div>`,btn("閉じる","dismiss"));
  }

  function equipmentSummary(old,next){
    const equipmentStats=item=>{
      const data=campaign.items[item?.key];
      if(!data)return [0,0,0];
      const upgrade=B.upgrades[item.rank-1];
      return [data.hp+(data.kind==="armor"?(upgrade?.hp??0):0),
        data.atk+(data.kind==="weapon"?(upgrade?.atk??0):0),
        data.defense+(data.kind==="armor"?(upgrade?.def??0):0)];
    };
    const oldStats=equipmentStats(old), nextStats=equipmentStats(next);
    return ["最大HP","ATK","DEF"].map((label,index)=>{
      const delta=nextStats[index]-oldStats[index];
      return label+" "+(delta>0?"+":"")+delta;
    }).join(" ／ ");
  }

  function enterBattle(stage,difficulty){
    play.stage=stage;
    play.difficulty=difficulty;
    if(stage<10)play.choices[stage-2]=difficulty;
    result=null;
    board=null;
    prepSelection=null;
    delete play.reserve;
    prepare();
  }

  const difficultyCounts=()=>difficulties.map((_,i)=>play.choices.filter(choice=>choice===i).length);
  const formatCounts=()=>difficultyCounts().map((n,i)=>difficulties[i]+" "+n+"回").join(" ／ ");
  function difficultyScreen(stage){
    const map=B.campaignMap(play.route,stage,1);
    const counts=difficultyCounts();
    const items=difficulties.map((name,index)=>btn(name+"　"+counts[index]+"回","difficulty",stage+":"+index,index===1?"marked":"")).join("");
    mount("route",`<div class="route-copy"><h1>難易度を選ぶ</h1>
      <p>${routes[play.route][0]} ／ ${map.title}</p>
      <div class="rule"></div><div class="route-list">${items}</div>
      <p>どんな戦いを選び、乗り越えてきたか。その積み重ねが、最後の戦いと物語の結末を左右します。<br>
      厳しい戦いに挑むほど、望む未来に近づくかもしれません。</p></div>`,map.bg,null);
  }

  function stageStory(stage){
    const limits=campaign.ranges[play.route];
    const start=stage===2?campaign.starts[play.route]:limits[stage-3]+1;
    const end=limits[stage-2]-1;
    if(stage<10){
      startStory(intervalIds(start,end),()=>difficultyScreen(stage));
      return;
    }
    const counts=difficultyCounts();
    const difficulty=[2,1,0].find(i=>counts[i]===Math.max(...counts));
    const detail=formatCounts();
    const map=B.campaignMap(play.route,10,difficulty);
    const next=()=>{
      if(play.route!==2){startStory(intervalIds(start,end),()=>enterBattle(10,difficulty));return;}
      const cut=[2046,2105,2271][difficulty];
      const jump=[2033,2090,2176][difficulty];
      startStory([...intervalIds(start,2032),...intervalIds(jump,cut)],
        ()=>difficulty===2?necklaceChoice():enterBattle(10,difficulty));
    };
    mount("route",`<div class="route-copy"><h1>${map.title}</h1><p>最終戦の難易度　${difficulties[difficulty]}</p>
      <p>${detail}</p><div class="cmd">${btn("続ける","final-stage","","primary")}</div></div>`,map.bg,null);
    finalStage=next;
  }

  let finalStage;
  function necklaceChoice(){
    mount("route",`<div class="route-copy"><h1>首飾り</h1><div class="route-list">
      ${btn("首飾りを残す","necklace","keep")}${btn("首飾りを壊す","necklace","break")}
      </div></div>`,"battle-throne-room","emperor");
  }

  function resumeSecondClear(){
    if(!play.choices.length)play.choices[0]=play.difficulty;
    travelEvent(()=>stageStory(3));
  }

  function returnInTime(sequence=intervalIds(59,72)){
    play={...freshPlay(),loop:play.loop+1,gold:play.gold,shopSpent:play.shopSpent,
      shopGreeted:play.shopGreeted,sherylJoined:play.sherylJoined,
      inventory:play.inventory.map(({key,rank})=>({key,rank}))};
    board=null;
    prepSelection=null;
    tutorialSeen=new Set();
    startStory(sequence,tutorialChoice);
  }

  function finalWin(){
    const {route,difficulty,broken}=play;
    const [start,end]=route===2&&difficulty===2&&broken?[2339,2439]:campaign.ends[route][difficulty];
    startStory(intervalIds(start,end),()=>{
      if(route===2&&difficulty===2&&!broken){
        mount("ending",`<div class="ending-copy"><h1>首飾りの意味</h1><p>${endDescriptions["necklace-meaning"]}</p></div>`,"end-necklace-meaning");
        const token=transition;
        setTimeout(()=>{if(token===transition)returnInTime([...intervalIds(2325,2336),...intervalIds(60,72)]);},2250);
        return;
      }
      play.ending=broken?{title:"手紙を渡しに",art:"deliver-the-letter"}:
        {title:endNames[route][difficulty],art:endArt[route][difficulty]};
      ending();
    });
  }

  function ending(){
    const end=play.ending??{title:"途切れた道",art:"broken-path"};
    const art=Object.hasOwn(endDescriptions,end.art)?end.art:"broken-path";
    mount("ending",`${menu([...saveMenu,["タイトルへ","ask-title"]],true)}<div class="ending-copy"><h1>${esc(end.title)}</h1><div class="rule"></div>
      <p>${endDescriptions[art]}</p>
      <div class="cmd">${btn("Xでシェア","share")}${play.broken?"":btn("時を戻す","rewind","","primary")}
      ${btn("タイトルへ","title","","primary")}</div></div>`,"end-"+art);
  }

  function selectSkill(name){
    const actor=board.units.find(u=>u.id===selected);
    const s=B.skills(actor).find(candidate=>candidate.name===name);
    if(!s||actor.spent||!B.remaining(actor,s))return;
    activeSkill=s;
    moveTarget=null;
    skillTargets=[];
    combat();
    hintOnce("skill");
  }

  const commands={
    menu:(value,button)=>{
      const list=button.nextElementSibling;
      list.hidden=!list.hidden;
      button.setAttribute("aria-expanded",String(!list.hidden));
      button.textContent=list.hidden?"☰ メニュー":"× メニュー";
    },
    new:()=>{
      play=freshPlay();
      board=null;
      prepSelection=null;
      tutorialSeen=new Set();
      startStory(intervalIds(3,72),tutorialChoice);
    },
    title,
    "ask-title":()=>confirm("タイトルに戻る","<p>タイトルに戻りますか？</p>",title),
    options,
    credits:()=>modal("クレジット",
      '<p>叛旗の行方は</p><p>BGM：<a href="https://www.hmix.net/" target="_blank" rel="noopener noreferrer">H/MIX GALLERY（秋山裕和）</a></p>',
      btn("戻る","dismiss")),
    dismiss:()=>dialog.close(),
    confirm:()=>{
      const callback=confirmAction;
      confirmAction=null;
      dialog.close();
      callback?.();
    },
    speed:value=>{
      settings.speed=value;
      if(page==="adv"&&value==="ノーウェイト"){
        clearInterval(storyTimer);
        story.shown=story.chunk.length;
        paintStory();
      }
      try {P.set("settings",settings);} catch {}
      options();
    },
    save:()=>slots("save"),
    load:()=>slots("load"),
    slot:value=>{
      const data=P.readSlot(value);
      if(slotsMode==="load"){if(data)restore(data);return;}
      if(data)modal("上書き確認","<p>このセーブデータを上書きしますか？</p>",btn("いいえ","save")+btn("はい","write-slot",value,"primary"));
      else writeSlot(value);
    },
    "write-slot":writeSlot,
    export:exportSave,
    import:()=>fileInput.click(),
    advance,
    skip:skipRead,
    tutorial:value=>{
      play.tutorial=value==="yes";
      prepare();
    },
    inspect:value=>{prepSelection=value;prepare();},
    "event-next":()=>{const next=afterEvent;afterEvent=null;next?.();},
    shop:openShop,
    "shop-intro":value=>{
      const index=Number(value);
      if(index<3){shopIntro(index);return;}
      play.shopGreeted=true;
      shop();
    },
    "shop-tab":value=>shop(value),
    "shop-leave":shopFarewell,
    "shop-close":closeShop,
    purchase:key=>{
      const item=campaign.items[key];
      if(!inShopStock(item)||play.gold<item.price)return;
      shopConfirm("buy",key,item.name,item.price);
    },
    sell:value=>{
      const item=play.inventory[Number(value)];
      if(!item||item.holder)return;
      shopConfirm("sell",value,campaign.items[item.key].name,sellPrice(item));
    },
    trade:key=>{
      if(dialog.dataset.shop!=="confirm")return;
      const mode=dialog.dataset.shopMode;
      if(mode==="sell"){
        const index=Number(key),item=play.inventory[index];
        if(!item||item.holder)return;
        play.gold+=sellPrice(item);
        play.inventory.splice(index,1);
        refreshPreparation();
        shop("sell",5);
        return;
      }
      const item=campaign.items[key];
      if(!inShopStock(item)||play.gold<item.price)return;
      play.gold-=item.price;
      play.inventory.push({key,rank:0});
      play.shopSpent=Math.min(Number.MAX_SAFE_INTEGER,play.shopSpent+item.price);
      if(!play.sherylJoined&&play.shopSpent>=sherylRecruitSpend){
        play.sherylJoined=true;
        refreshPreparation();
        merchantSpeech("recruit",4,btn("次へ","shop-recruit","","primary"));
      }else{
        refreshPreparation();
        shop("buy",4);
      }
    },
    "shop-recruit":()=>merchantSpeech("recruit",7,btn("商品を見る","shop-tab","buy","primary"),
      "<p>シェリルが仲間になった。出撃編成から選択できます。</p>"),
    equipment,
    "equip-item":value=>{
      const [id,index]=value.split(":"),item=play.inventory[Number(index)];
      const unit=board.units.find(u=>u.id===id&&u.side==="ally");
      if(!unit||!item||item.holder||!canEquip(unit,campaign.items[item.key]))return;
      const data=campaign.items[item.key];
      const old=play.inventory.find(entry=>entry.holder===id&&campaign.items[entry.key].kind===data.kind);
      const previous=campaign.items[old?.key];
      const jobs=data.kind==="accessory"&&(previous?.job||data.job)?
        `<p>${B.jobs[unit.job]} → ${B.jobs[data.job??unit.originalJob]}</p>`:"";
      confirm("装備変更",`<p>${esc(previous?.name??"未装備")} → ${esc(data.name)}</p>
        <p>${equipmentSummary(old,item)}</p>${jobs}`,()=>{
        if(old)delete old.holder;
        item.holder=id;
        refreshPreparation();
        equipment(id);
      });
    },
    "clear-item":value=>{
      const [id,index]=value.split(":"),item=play.inventory[Number(index)];
      if(item?.holder!==id||campaign.items[item.key].kind==="weapon")return;
      confirm("装備を外す",`<p>${esc(campaign.items[item.key].name)} → 未装備</p>
        <p>${equipmentSummary(item,null)}</p>`,()=>{
        delete item.holder;
        refreshPreparation();
        equipment(id);
      });
    },
    upgrade:id=>{
      const unit=board.units.find(u=>u.id===id&&u.side==="ally");
      if(!unit)return;
      const items=["weapon","armor"].filter(type=>type==="weapon"||unit.armor).map(type=>{
        const held=play.inventory.find(item=>item.holder===id&&campaign.items[item.key].kind===type);
        const rank=held?.rank??play.equipment[id]?.[type]??0;
        const next=B.upgrades[rank];
        const name=held?campaign.items[held.key].name:type==="weapon"?"鉄の"+B.weapons[unit.weapon]:unit.armor.name;
        if(!next)return `<p>${name} ＋5</p>`;
        return `<div class="cmd">${btn(`${name} ＋${rank} → ＋${rank+1}（${next.cost} G）`,"upgrade-buy",id+":"+type,"",play.gold<next.cost)}</div>`;
      });
      modal("装備強化",`<p>${esc(unit.name)}　所持金 ${play.gold} G</p>`+items.join(""),btn("閉じる","dismiss"));
    },
    "upgrade-buy":value=>{
      const [id,type]=value.split(":");
      const unit=board.units.find(u=>u.id===id&&u.side==="ally");
      if(!unit||!["weapon","armor"].includes(type)||type==="armor"&&!unit.armor)return;
      const held=play.inventory.find(item=>item.holder===id&&campaign.items[item.key].kind===type);
      const equipment=play.equipment[id]??{};
      const rank=held?.rank??equipment[type]??0;
      const next=B.upgrades[rank];
      if(!next||next.cost>play.gold)return;
      if(!held)return;
      confirm("装備強化",`<p>${esc(campaign.items[held.key].name)}　＋${rank} → ＋${rank+1}</p>
        <p>${equipmentSummary(held,{...held,rank:rank+1})}</p><p>${next.cost} G　支払い後 ${play.gold-next.cost} G</p>`,()=>{
        play.gold-=next.cost;
        held.rank++;
        refreshPreparation();
        commands.upgrade(id);
      });
    },
    "toggle-party":id=>{
      const unit=board.units.find(u=>u.id===id&&u.side==="ally");
      if(!canEditParty()||!unit||unit.commander||unit.reinforcement||unit.reserve&&deployingParty().length>=board.map.limit)return;
      unit.reserve=!unit.reserve;
      if(unit.reserve)unit.cell=null;
      play.reserve=board.units.filter(u=>u.reserve).map(u=>u.id);
      prepare();
    },
    prepare,
    deploy:()=>{
      moveHistory.length=0;
      selected=deployingParty().find(u=>!u.cell)?.id??deployingParty()[0].id;
      deployment();
      if(!(play.stage>=2))hintOnce("deploy");
    },
    placement:value=>{selected=value;deployment();},
    square:handleCell,
    "undo-move":undoMove,
    promote:job=>{
      const unit=pendingPromotion;
      if(!B.promote(unit,job,board.map))return;
      unit.promotedFrom="P";
      pendingPromotion=null;
      dialog.close();
      clearAction(unit.id);
      battleNote=unit.name+"が"+B.jobs[job]+"に昇格した";
      combat();
    },
    conditions:()=>modal("勝敗条件",conditions(),btn("戻る","dismiss")),
    "piece-help":()=>pieceHelp(board?.units.find(u=>u.id===selected)?.job),
    "piece-select":job=>pieceHelp(job,true),
    "start-battle":()=>{
      if(deployingParty().some(u=>!u.cell))return;
      turn=1;
      phase="ally";
      battleNote="味方の手番";
      result=null;
      moveHistory.length=0;
      if(typeof Image==="function"){
        for(const unit of board.units){
          for(const pose of ["idle","attack","hit"])new Image().src=asset("sprites",unit,pose);
        }
      }
      clearAction(null);
      combat();
    },
    "board-view":()=>{topView=!topView;combat();},
    skill:selectSkill,
    "cancel-action":()=>{clearAction();combat();},
    execute:()=>{
      if(!moveTarget||phase!=="ally"||result||skillTargets.length<(activeSkill?.minimum??0))return;
      const actor=board.units.find(u=>u.id===selected);
      perform(actor,moveTarget,activeSkill);
    },
    "end-turn":()=>hintOnce("turn",(show=true)=>confirm("ターン終了",
      `${show?`<p>${esc(tutorial.turn)}</p>`:""}<p>ターンを終了しますか？</p>`,enemyTurn)),
    result:()=>{if(result==="win")resultScreen();else{delete play.ending;ending();}},
    growth:()=>{
      const target=document.querySelector("#growth");
      target.hidden=!target.hidden;
    },
    "after-win":()=>{
      if(play.stage===10)finalWin();
      else if(play.stage>=2)travelEvent(()=>stageStory(play.stage+1));
      else startStory(intervalIds(75,106),routeScreen);
    },
    difficulty:value=>{
      const [stage,difficulty]=value.split(":").map(Number);
      if(!difficulties[difficulty]||stage<2||stage>9)return;
      confirm("難易度の確認",`<p>${difficulties[difficulty]}で出撃準備へ進みますか？</p>`,()=>enterBattle(stage,difficulty));
    },
    "final-stage":()=>finalStage?.(),
    necklace:value=>{
      const proceed=()=>{
        play.broken=value==="break";
        startStory(intervalIds(...(play.broken?[2281,2294]:[2274,2278])),()=>enterBattle(10,2));
      };
      if(value==="break")confirm("首飾りを壊す","<p>壊したらもう戻れません。本当によろしいですか？</p>",proceed);
      else proceed();
    },
    route:value=>{
      const route=Number(value);
      const [name,,description,id]=routes[route];
      confirm("選択の確認",`<p><strong>${esc(name)}</strong></p><p>${esc(description)}</p><p>本当によろしいですか？</p>`,
        ()=>{
          play.route=route;
          startStory([id],()=>travelEvent(()=>stageStory(2)));
        });
    },
    share:()=>{
      const title=play.ending?.title??"途切れた道";
      const text=`結末「${title}」にたどり着いた。\nhttps://note.com/mei_takanashi/n/neb1f4f7f651e\n#SRPG #WEBブラウザゲーム`;
      window.open("https://x.com/intent/tweet?text="+encodeURIComponent(text),"_blank","noopener,noreferrer");
    },
    rewind:()=>{if(!play.broken)confirm("時を戻す","<p>もう一度、あの時からやり直しますか？</p>",()=>returnInTime());}

  };

  document.addEventListener("click",event=>{
    const button=event.target.closest("[data-action]");
    if(animating||!button||button.disabled||(dialog.open&&!dialog.contains(button)))return;
    if(button.dataset.action!=="menu"){
      const open=screen.querySelector(".menu-toggle[aria-expanded='true']");
      if(open)commands.menu("",open);
    }
    commands[button.dataset.action]?.(button.dataset.value,button);
    audio.resume();
  });
  dialog.addEventListener("input",event=>{
    const key=event.target.dataset.setting;
    if(!key)return;
    settings[key]=Number(event.target.value);
    audio.setVolume(key,settings[key]);
    event.target.nextElementSibling.textContent=settings[key]+"%";
    try {P.set("settings",settings);} catch {}
  });
  document.addEventListener("keydown",event=>{
    if(page==="adv"&&!dialog.open&&["Enter"," "].includes(event.key)&&!document.activeElement.closest("button,input")){
      event.preventDefault();
      advance();
      audio.resume();
    }
  });

  title();
})();
