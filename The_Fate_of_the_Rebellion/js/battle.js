(function () {
  "use strict";

  const directions = [[0,-1],[-1,0],[1,0],[0,1]];
  const diagonal = [[-1,-1],[1,-1],[-1,1],[1,1]];
  const adjacent = [...directions, ...diagonal];
  const jumps = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
  const jobs = {K:"キング", N:"ナイト", P:"ポーン", B:"ビショップ", R:"ルーク", Q:"クイーン"};
  const promotionJobs = ["N","B","R"];
  const weapons = {sword:"剣", spear:"槍", axe:"斧",greatsword:"大剣"};
  const advantage = {spear:"sword", sword:"axe", axe:"spear"};
  const startingArmor = Object.freeze({name:"革鎧",hp:3,def:1});
  const allies = [
    ["lycoris","リコリス・ヴァルクリート","K","sword",12,7,2],
    ["iris","イリス・ベルナ","N","spear",11,7,2],
    ["toma","トーマ・ロウリー","P","sword",10,6,2],
    ["garen","ガレン・ブロウ","P","axe",12,5,3],
    ["mylina","マイリーナ・セイル","B","spear",9,5,2]
  ];
  const sheryl = ["sheryl","シェリル・フォルネ","N","sword",10,7,1];
  const enemies = [
    ["vald-greave","ヴァルド・グレイヴ","R","spear",16,6,3,"D1",3],
    ["","第3小隊兵","P","sword",10,6,2,"B3",1],
    ["","第3小隊兵","P","spear",10,6,2,"D3",1],
    ["","第3小隊兵","P","axe",10,6,2,"E3",1],
    ["","第3小隊兵","N","sword",9,6,1,"F2",1]
  ];
  const fort = {
    title:"第1戦 国境の砦", stage:1, limit:5, width:6, height:6, blocked:[],
    deploy:["B5","D5","A6","B6","C6","D6","E6"],
    boss:"E1", defense:{E1:["C1","D1","E1","D2"]}
  };

  const upgrades=[
    {cost:250,atk:1,hp:2,def:0},
    {cost:450,atk:3,hp:4,def:1},
    {cost:800,atk:5,hp:7,def:2},
    {cost:1400,atk:8,hp:11,def:3},
    {cost:2400,atk:12,hp:16,def:5}
  ];

  function equipUpgrades(units,equipment){
    for(const unit of units){
      if(unit.side!=="ally")continue;
      const saved=equipment[unit.id];
      const weapon=upgrades[(saved?.weapon??0)-1];
      unit.atk+=(weapon?.atk??0)-(unit.weaponUpgradeAtk??0);
      unit.weaponUpgradeAtk=weapon?.atk??0;
      unit.weaponRank=weapon?saved.weapon:0;
      if(unit.armor&&saved?.armor){
        const armor=upgrades[saved.armor-1];
        if(!armor)continue;
        const hp=startingArmor.hp+armor.hp;
        const gain=hp-unit.armor.hp;
        unit.armor={...startingArmor,hp,def:startingArmor.def+armor.def};
        unit.maxHP+=gain;
        unit.hp+=gain;
        unit.armorRank=saved.armor;
      }
    }
  }

  const recruits=[
    ["lux-hald","ルークス・ハルド","R","axe",13,6,3,"guard",[[2,3,true],[2,3,true],null]],
    ["emina","エミナ・フェルイール","N","axe",10,8,1,"attack",[[4,4,true],null,[4,7,true]]],
    ["viola","ヴィオラ・ネイス","B","sword",8,7,1,"attack",[[6,6],[6,8],null]],
    ["noel","ノエル・リンドベル","P","spear",11,7,1,"attack",[[8,9],null,[8,19]]],
    ["kai","カイ・ルドラン","R","sword",12,8,2,"attack",[null,[3,4,true],null]],
    ["livia","リヴィア・アーレン","Q","sword",14,9,3,"attack",[null,[6,18,true],null]],
    ["claire-solem","クレア・ソレム","R","sword",9,8,1,"attack",[null,null,[5,11,true]]],
    ["rem-vane","レム・ヴェイン","Q","sword",16,8,4,"guard",[null,null,[9,26]]]
  ];
  const bossBonus={
    "balk-rain":[3,1,0],"dag-berg":[4,0,1],"diet-rauzen":[4,1,0],
    "milena-dolk":[4,0,1],"elsa-norn":[5,1,0],"sain-org":[5,2,0],
    "zed-alva":[5,2,0],"gilbert-eisen":[7,0,1],"roden-weiss":[6,1,1],"veronica-blueciel":[7,1,1]
  };

  function campaignMap(route,stage,difficulty){
    const data=window.CAMPAIGN;
    const index=stage===10&&route===2?8+difficulty:stage-2;
    const map=data.maps[route][index];
    return {...map,level:data.levels[stage][route*3+2-difficulty],
      bossLevel:data.bossLevels[stage]?.[route*3+2-difficulty],
      gold:data.gold[stage][route*3+difficulty],xp:data.xp[stage][route*3+difficulty]};
  }

  function campaignUnits(map,progress,sherylJoined=false){
    const party=makeUnits(sherylJoined).filter(u=>u.side==="ally");
    for(const [id,name,job,weapon,maxHP,atk,def,growth,dates] of recruits){
      const entry=dates[map.route];
      if(!entry||entry[0]>map.stage)continue;
      party.push({id,slug:id,name,job,weapon,maxHP,atk,def,side:"ally",level:entry[1],xp:0,group:"allies",growth,
        index:party.length,reinforcement:entry[0]===map.stage&&Boolean(entry[2]),cell:null,spent:false,uses:{},effects:[],damage:0});
    }
    for(const unit of party){
      const saved=progress[unit.id];
      unit.level=saved?.level??unit.level;
      unit.xp=saved?.xp??0;
      const growth=unit.growth??(unit.id==="garen"?"guard":"standard");
      unit.maxHP+=unit.level-1+(unit.level>=6&&growth==="standard"?2:0);
      unit.hp=unit.maxHP;
      unit.atk+=Math.floor((unit.level-1)/3)+(unit.level>=6&&growth==="attack"?1:0);
      unit.def+=Math.floor((unit.level-1)/4)+(unit.level>=6&&growth==="guard"?1:0);
    }
    const foes=map.foes.map(([id,cell,job,weapon,name,slug],index)=>{
      const commander=id===map.boss;
      const royal=name==="近衛隊指揮官";
      const emperor=slug==="albert-clytis";
      const level=emperor?30:slug||royal?(map.bossLevel??map.level):map.level;
      const [baseHP,baseAtk,baseDef]={R:[11,5,3],P:[10,6,2],N:[9,6,1],B:[8,5,1],K:[12,7,2]}[job];
      const [hpBonus,atkBonus,defBonus]=bossBonus[slug]??(royal?[6,1,1]:[commander?2:0,0,0]);
      const forged=map.route===2&&map.stage>=6;
      const steel=!forged&&(map.route===2||map.stage>=6);
      const armorHP=map.route===2&&map.stage===10?5:(map.route===2||map.stage===10)?3:0;
      const maxHP=emperor?48:baseHP+level-1+hpBonus+armorHP;
      return {id,slug,name,job,weapon,cell,side:"enemy",index,group:slug?"bosses":"mobs",commander,level,hp:maxHP,maxHP,
        atk:emperor?23:baseAtk+Math.floor((level-1)/3)+atkBonus+(forged?5:steel?2:0),
        def:emperor?14:baseDef+Math.floor((level-1)/4)+defBonus+(armorHP===5?2:armorHP>0?1:0),
        weaponGrade:emperor?"":forged?"鍛鉄":steel?"鋼":"鉄",stage:map.stage,route:map.route,imperialGuard:map.foes[0][5]==="albert-clytis",spent:false,damage:0,effects:[],uses:{}};
    });
    return [...party,...foes];
  }

  const secondMap=(route,difficulty)=>campaignMap(route,2,difficulty);
  const secondUnits=campaignUnits;

  const skill = (name, scope, detail, target, range, effect) => ({name, scope, detail, target, range, ...effect});
  const pieceSkills = {
    K:[
      skill("鼓舞","周囲8マスの味方1体","ATK＋2。","friend","adj",{stat:"atk", amount:2}),
      skill("救援交代","周囲8マスの味方1体","対象と入れ替わる。対象の行動は消費しない。","friend","adj",{swap:true})
    ],
    P:[
      skill("前方攻撃","正面1マスの敵1体","通常の威力で攻撃する。","foe","front",{attack:true}),
      skill("踏ん張り","自分","DEF＋2。","self","self",{stat:"def", amount:2})
    ],
    N:[
      skill("跳び込み","ナイトの攻撃範囲の敵1体","反撃なし。撃破してもその場に留まる。","foe","jump",{attack:true, noCounter:true, stay:true}),
      skill("退避跳躍","縦横2マス先の空きマス","途中の駒や障害物を飛び越える。","empty","leap",{move:true})
    ],
    Q:[
      skill("広域牽制","周囲8マスの敵全員","ATK−2。","self","self",{stat:"atk",amount:-2,group:"foeNearby"}),
      skill("制圧の一撃","縦横斜め3マス以内の敵1体","通常ダメージ−2。反撃なし。","foe","near3",{attack:true,penalty:2,noCounter:true,stay:true})
    ],
    R:[
      skill("直線強打","縦横2〜3マス先の敵1体","相性補正後のATK＋2。","foe","cross2to3",{attack:true,bonus:2}),
      skill("守備支援","真上・真下・左右に隣接する味方1体","DEF＋2。","friend","cross",{stat:"def",amount:2})
    ],
    B:[
      skill("斜線牽制","斜め2マス以内の敵1体","ATK−2。","foe","diag2",{stat:"atk", amount:-2}),
      skill("斜めの手当て","斜め2マス以内の味方1体","HPを4回復する。","friend","diag2",{heal:4})
    ]
  };
  const personalSkills = {
    sheryl:skill("返礼の一突き","ナイトの攻撃範囲にいる敵1体","相性補正後ATK＋3。","foe","jump",{attack:true,bonus:3}),
    "lux-hald":skill("通せん坊","縦横に隣接する敵1体","攻撃し、生き残った敵の通常移動を次の手番終了まで封じる。","foe","cross",{attack:true,lock:true}),
    lycoris:skill("指揮官の一撃","周囲8マスの敵1体","相性補正後のATK＋3。","foe","adj",{attack:true, bonus:3}),
    iris:skill("追い打ち","ナイトの攻撃範囲にいる、HPの減った敵1体","相性補正後のATK＋4。","foe","jump",{attack:true, bonus:4, wounded:true}),
    toma:skill("盾崩し","斜め前1マスの敵1体","攻撃し、生き残った敵のDEF−2。","foe","pawnStrike",{attack:true, stat:"def", amount:-2}),
    garen:skill("盾の壁","自分と真横の左右1マスにいる味方","対象全員のDEF＋3。","self","self",{stat:"def", amount:3, group:true}),
    mylina:skill("応急手当","周囲8マスの味方1体","最大HPの25％を回復。切り上げで最低6回復。","friend","adj",{healPercent:.25, heal:6})
  };
  const levelThree={
    lycoris:skill("防衛陣形","自分と周囲8マスの味方","DEF＋2。","self","self",{stat:"def",amount:2,group:"nearby"}),
    iris:skill("死角突き","斜め1マス先の敵","反撃を受けない。","foe","diagonal",{attack:true,noCounter:true}),
    toma:skill("正面牽制","正面1マス先の敵","攻撃し、生き残った敵のATK−2。","foe","front",{attack:true,stat:"atk",amount:-2}),
    garen:skill("護衛","周囲8マスの味方","DEF＋4。","friend","adj",{stat:"def",amount:4}),
    mylina:skill("遠くの負傷者へ","縦横斜め2マス以内の味方","HPを5回復する。","friend","near2",{heal:5}),
    "lux-hald":skill("腰を据える","自分","DEF＋3。","self","self",{stat:"def",amount:3})
  };
  const campaignSkills={
    sheryl:[
      [3,"値踏み","ナイトの攻撃範囲にいる敵1体",
        "シェリル側の次のターン開始まで、敵のDEF−3。",
        "foe","jump",{stat:"def",amount:-3}],
      [6,"近間の刺突","縦横に隣接する敵1体",
        "通常の威力で攻撃。反撃を受けず、撃破してもその場に留まる。",
        "foe","cross",{attack:true,noCounter:true,stay:true}],
      [12,"足止めの一突き","ナイトの攻撃範囲にいる敵1体",
        "相性補正後のATK＋3で攻撃。生き残った敵の通常移動を、敵側の次のターン終了まで封じる。",
        "foe","jump",{attack:true,bonus:3,lock:true}],
      [18,"懐崩し","ナイトの攻撃範囲にいる敵1体",
        "相性補正後のATK＋4で攻撃。生き残った敵のDEF−4。シェリル側の次のターン開始まで。",
        "foe","jump",{attack:true,bonus:4,stat:"def",amount:-4}],
      [25,"商談成立","ナイトの攻撃範囲にいる敵1体",
        "相性補正後のATK＋7で攻撃。生き残った敵のDEFを、味方の次のターン開始まで5下げる。",
        "foe","jump",{attack:true,bonus:7,stat:"def",amount:-5}]
    ],
    "lycoris":[[6,"攻勢陣形","自分と周囲8マスの味方全員","対象のATK＋2。","self","self",{"stat":"atk","amount":2,"group":"nearby"}],[12,"突破の一撃","縦・横の直線上、2マス以内の敵1体","相性補正後のATK＋6で攻撃。間に駒か通行不可マスがあれば届かない。","foe","cross2",{"attack":true,"bonus":6}],[18,"戦線立て直し","自分と周囲8マスの味方全員","対象ごとに最大HPの30％を回復する。最低6回復。","self","self",{"heal":6,"healPercent":0.3,"group":"nearby"}],[25,"決戦陣形","自分を中心とする5×5範囲の味方全員（自分を含む）","対象のATK＋5・DEF＋3。","self","self",{"stat":"atk","amount":5,"extraDef":3,"group":"square2"}]],"iris":[[6,"傷口狙い","ナイトの攻撃範囲にいる、HPが減った敵1体","攻撃し、生き残った敵のATK−3。","foe","jump",{"attack":true,"wounded":true,"stat":"atk","amount":-3}],[12,"大跳躍","縦横3マス先の通行可能な空きマス","選んだマスへ跳ぶ。途中の駒や障害物は飛び越えられる。","empty","leap3",{"move":true}],[18,"二連撃","ナイトの攻撃範囲にいる敵1体","通常ダメージの65％で最大2回攻撃する。各打は切り捨て・最低1。敵が生き残れば最後に1回反撃を受ける。","foe","jump",{"attack":true,"multiplier":0.65,"hits":2}],[25,"決着","ナイトの攻撃範囲にいる、HP半分以下の敵1体","相性補正後のATK＋8で攻撃。反撃なし。","foe","jump",{"attack":true,"bonus":8,"half":true,"noCounter":true}]],"toma":[[6,"援護の合図","周囲8マスの味方1人","対象のこのターン中の次の攻撃1回に、相性補正後のATK＋3。","friend","adj",{"stat":"attackBonus","amount":3,"once":true,"duration":"turn"}],[12,"二枚崩し","斜め前の左右1マスにいる敵全員","対象のDEF−3。","self","self",{"stat":"def","amount":-3,"group":"foePawn"}],[18,"押し込み","正面1マスの敵1体","攻撃する。反撃後に双方が生き残り、敵の後方が通行可能な空きマスなら敵を1マス押す。","foe","front",{"attack":true,"push":true}],[25,"突破口","正面と斜め前の計3マスにいる敵全員","対象のDEF−6。","self","self",{"stat":"def","amount":-6,"group":"foeFront"}]],"garen":[[6,"反撃の構え","自分","次の反撃1回に相性補正後のATK＋4。","self","self",{"stat":"counterBonus","amount":4,"once":true}],[12,"護衛交代","周囲8マスの味方1人","対象と位置を入れ替え、両者のDEF＋2。対象の行動は消費しない。","friend","adj",{"swap":true,"stat":"def","amount":2}],[18,"鉄壁","自分","次に受けるダメージを1回だけ8軽減する。軽減後のダメージは最低1。","self","self",{"stat":"shield","amount":8,"once":true}],[25,"守護陣","自分と周囲8マスの味方全員","対象が受けるダメージを5軽減する。軽減後のダメージは最低1。","self","self",{"stat":"shield","amount":5,"group":"nearby"}]],"mylina":[[6,"守りの手当て","周囲8マスの味方1人","HPを4回復し、DEF＋3。","friend","adj",{"heal":4,"stat":"def","amount":3}],[12,"広域手当て","周囲8マスの味方全員","HPを6回復する。","self","self",{"heal":6,"group":"nearby"}],[18,"集中治療","周囲8マスの味方1人","最大HPの60％を回復する。","friend","adj",{"heal":0,"healPercent":0.6}],[25,"総員救護","自分を中心とする5×5範囲の味方全員","対象ごとに最大HPの35％を回復する。","self","self",{"heal":0,"healPercent":0.35,"group":"square2"}]],"lux-hald":[[6,"迎撃の一手","縦横2マス以内の敵1体","攻撃する。生き残った敵のATK−2。","foe","cross2",{"attack":true,"stat":"atk","amount":-2}],[12,"守護線","自分と縦横に隣接する味方全員","対象のDEF＋3。","self","self",{"stat":"def","amount":3,"group":"cross"}],[18,"足止めの構え","縦横に隣接する敵全員","空きマスへの通常移動を、それぞれ次のターン終了まで封じる。","self","self",{"lock":true,"group":"foeCross"}],[25,"封鎖線","縦横の1方向、3マス以内の射線上で最初にいる敵1体","対象のATK−5。空きマスへの通常移動をその敵の次のターン終了まで封じる。","foe","cross3",{"stat":"atk","amount":-5,"lock":true}]],"emina":[[1,"先陣の一撃","ナイトの攻撃範囲にいる、HP満タンの敵1体","相性補正後のATK＋4で攻撃する。","foe","jump",{"attack":true,"full":true,"bonus":4}],[3,"正面騎撃","正面1マスの敵1体","相性補正後ATK＋2で攻撃する。","foe","front",{"attack":true,"bonus":2}],[6,"早駆け","一方に3マス、直交方向に1マス先の空きマス","選んだマスへ跳ぶ。途中の駒や障害物は飛び越えられる。","empty","longJump",{"move":true}],[12,"先手の急襲","ナイトの攻撃範囲にいるHP満タンの敵1体","相性補正後ATK＋6で攻撃する。反撃なし。","foe","jump",{"attack":true,"bonus":6,"full":true,"noCounter":true}],[18,"駆け抜け","ナイトの攻撃範囲内の敵1体","相性補正後ATK＋4で攻撃する。撃破して進入した場合、自分のDEF＋3。","foe","jump",{"attack":true,"bonus":4,"advanceDef":3}],[25,"疾風一閃","一方に3マス、直交方向に1マス先の敵1体","相性補正後ATK＋8で攻撃する。反撃なし。","foe","longJump",{"attack":true,"bonus":8,"noCounter":true}]],"noel":[[1,"踏み込み突き","正面1〜2マスの敵1体","相性補正後のATK＋2で攻撃する。","foe","front2",{"attack":true,"bonus":2}],[3,"横突き","真横1マスの敵1体","通常攻撃と同じ威力で攻撃する。","foe","side",{"attack":true}],[6,"強踏み込み","正面2マス先の敵1体","相性補正後ATK＋4で攻撃する。","foe","frontExact2",{"attack":true,"bonus":4}],[12,"間合い外し","正面2マス先の敵1体","通常攻撃と同じ威力で攻撃する。反撃なし。","foe","frontExact2",{"attack":true,"noCounter":true}],[18,"前列崩し","正面と斜め前の計3マスにいる敵全員","対象のATK−3。","self","self",{"stat":"atk","amount":-3,"group":"foeFront"}],[25,"三方突き","正面と斜め前の計3マスにいる敵全員","各対象に通常ダメージの80％を与える。反撃なし。発動者はその場に留まる。","foe","frontAll",{"attack":true,"multiplier":0.8,"noCounter":true,"stay":true,"all":true}]],"viola":[[1,"斜めの崩し","斜め3マス以内の敵1体","通常の威力で攻撃する。生き残った敵のDEF−3。ヴィオラ側の次のターン開始まで続く。","foe","diag3",{"attack":true,"stat":"def","amount":-3}],[3,"斜め撃ち","斜め3マス以内の敵1体","相性補正後ATK＋2で攻撃する。","foe","diag3",{"attack":true,"bonus":2}],[6,"斜めの追撃","斜め3マス以内の、DEFが下がっている敵1体","相性補正後ATK＋4で攻撃する。","foe","diag3",{"attack":true,"bonus":4,"loweredDef":true}],[12,"交差牽制","異なる斜め2方向の3マス以内にいる敵を各1体","対象のDEF−3。","foe","diag3",{"stat":"def","amount":-3,"select":2,"minimum":2}],[18,"深手","斜め4マス以内の負傷した敵1体","相性補正後ATK＋6で攻撃する。反撃なし。","foe","diag4",{"attack":true,"bonus":6,"wounded":true,"noCounter":true}],[25,"斜光の一撃","斜めの射線上にいる敵1体","相性補正後ATK＋8で攻撃する。生き残った敵のDEF−4。","foe","diagFar",{"attack":true,"bonus":8,"stat":"def","amount":-4}]],"kai":[[1,"助走の強打","縦横2〜3マス先の敵1体","相性補正後のATKに、2マス先なら＋3、3マス先なら＋5して攻撃する。","foe","cross2to3",{"attack":true,"charge":true}],[3,"近間の強打","縦横1マスの敵1体","相性補正後ATK＋3で攻撃する。","foe","cross",{"attack":true,"bonus":3}],[6,"押し開け","縦横1マスの敵1体","攻撃する。反撃後に双方が生存し、敵の後ろが通行可能な空きマスなら1マス押す。","foe","cross",{"attack":true,"push":true}],[12,"防具割り","縦横2マス以内の敵1体","相性補正後ATK＋3で攻撃する。生き残った敵のDEF−3。","foe","cross2",{"attack":true,"bonus":3,"stat":"def","amount":-3}],[18,"強襲突破","縦横3マス以内の敵1体","相性補正後ATK＋6で攻撃する。撃破して進入した場合、自分のDEF＋3。","foe","cross3",{"attack":true,"bonus":6,"advanceDef":3}],[25,"破陣の強打","縦横4マス以内の敵1体","相性補正後ATK＋9で攻撃する。生き残った敵のDEF−5。","foe","cross4",{"attack":true,"bonus":9,"stat":"def","amount":-5}]],"livia":[[1,"双方向の一撃","自分から異なる2方向の縦横斜め2マス以内にいる敵を各1体","各対象に通常ダメージの80％を与える。切り捨て・最低1。反撃なし。撃破してもその場に留まる。","foe","near2",{"attack":true,"multiplier":0.8,"noCounter":true,"stay":true,"select":2,"minimum":2}],[3,"斜めの剣閃","斜め2マス以内の敵1体","相性補正後ATK＋3で攻撃する。","foe","diag2",{"attack":true,"bonus":3}],[6,"崩しの二手","異なる縦横斜め2方向の2マス以内にいる敵を各1体","対象のDEF−3。","foe","near2",{"stat":"def","amount":-3,"select":2,"minimum":2}],[12,"挟撃の剣閃","異なる縦横斜め2方向の2マス以内にいる負傷した敵を各1体","各対象に通常ダメージの100％を与える。反撃なし。発動者はその場に留まる。","foe","near2",{"attack":true,"wounded":true,"noCounter":true,"stay":true,"select":2,"minimum":2}],[18,"四方牽制","縦横に隣接する敵全員","対象のATK−4。","self","self",{"stat":"atk","amount":-4,"group":"foeCross"}],[25,"三方向の剣閃","異なる縦横斜め1〜3方向の3マス以内にいる敵を各1体","各対象に通常ダメージの100％を与える。反撃なし。発動者はその場に留まる。","foe","near3",{"attack":true,"noCounter":true,"stay":true,"select":3}]],"claire-solem":[[1,"一線の決着","縦横の直線上にいる、HP半分以下の敵1体","相性補正後のATK＋6で攻撃する。","foe","crossFar",{"attack":true,"half":true,"bonus":6}],[3,"射線確認","縦横3マス以上離れた敵1体","相性補正後ATK＋2で攻撃する。","foe","crossLong",{"attack":true,"bonus":2}],[6,"距離を取る","縦横2マス先の空きマス","選んだマスへ移動し、自分のDEF＋2。","empty","crossExact2",{"move":true,"stat":"def","amount":2}],[12,"長射程の一撃","縦横3マス以上離れた敵1体","通常攻撃と同じ威力で攻撃する。反撃なし。発動者はその場に留まる。","foe","crossLong",{"attack":true,"noCounter":true,"stay":true}],[18,"深手狙い","縦横の射線上にいるHP半分以下の敵1体","相性補正後ATK＋6で攻撃する。反撃なし。発動者はその場に留まる。","foe","crossFar",{"attack":true,"half":true,"bonus":6,"noCounter":true,"stay":true}],[25,"遠き決着","縦横3マス以上離れたHP半分以下の敵1体","相性補正後ATK＋10で攻撃する。反撃なし。発動者はその場に留まる。","foe","crossLong",{"attack":true,"half":true,"bonus":10,"noCounter":true,"stay":true}]],"rem-vane":[[1,"庇護の誓い","周囲8マスの味方1人","対象が次に受けるダメージを半減する。切り捨て・最低1。使われず残った効果はレム側の次のターン開始時に消える。","friend","adj",{"stat":"halve","amount":1,"once":true}],[3,"庇護の手当て","隣接する味方1人","HPを6回復する。","friend","adj",{"heal":6}],[6,"守りの誓い","縦横斜め2マス以内の味方1人","対象のDEF＋4。","friend","near2",{"stat":"def","amount":4}],[12,"護りの一閃","縦横斜めの射線上、3マス以内の敵1体","相性補正後ATK＋7で攻撃する。反撃・撃破時の移動は通常攻撃どおり。","foe","near3",{"attack":true,"bonus":7}],[18,"二重の庇護","隣接する味方1〜2人","対象ごとに、次に受けるダメージを1回だけ半減する。","friend","adj",{"stat":"halve","amount":1,"once":true,"select":2}],[25,"不落の誓い","自分と周囲8マスの味方全員","対象ごとに、次に受けるダメージを1回だけ半減する。","self","self",{"stat":"halve","amount":1,"once":true,"group":"nearby"}]]};
  const bossSkill = skill("荒突き","縦横1〜2マスの敵1体","1マス先は相性補正後のATK＋4、2マス先は＋2。","foe","cross2",{attack:true, lunge:true});

  const enemySkills={
    "balk-rain":[skill("追い槍","負傷した敵","相性補正後ATK＋3。","foe","jump",{attack:true,wounded:true,bonus:3})],
    "dag-berg":[skill("荷止めの一撃","縦横に隣接する敵","通常移動を封じる。","foe","cross",{attack:true,lock:true})],
    "diet-rauzen":[skill("長槍の一閃","縦横2〜3マス","相性補正後ATK＋4。","foe","cross2to3",{attack:true,bonus:4})],
    "milena-dolk":[skill("検問陣形","自分と縦横の味方","DEF＋3。","self","self",{stat:"def",amount:3,group:"cross",duration:"recipientTurn",recipient:"ally",nearAlly:true}),
      skill("迎撃の斧","縦横に隣接する敵","相性補正後ATK＋4。","foe","cross",{attack:true,bonus:4})],
    "elsa-norn":[skill("崩し突き","斜め2マス以内","攻撃後、DEF−3。","foe","diag2",{attack:true,stat:"def",amount:-3,duration:"turn"}),
      skill("斜め槍","斜め2〜3マス","相性補正後ATK＋3。","foe","diag2to3",{attack:true,bonus:3})],
    "sain-org":[skill("影討ち","ナイトの攻撃範囲","反撃なし。","foe","jump",{attack:true,noCounter:true}),
      skill("仕留めの一手","HP半分以下の敵","相性補正後ATK＋5。","foe","jump",{attack:true,half:true,bonus:5})],
    "zed-alva":[skill("追討指令","縦横の距離の合計3以下","配下が対象を攻撃する際のATK＋3。","foe","manhattan3",{stat:"marked",amount:3,duration:"nextTurn"}),
      skill("強斬り","縦横に隣接する敵","相性補正後ATK＋5。","foe","cross",{attack:true,bonus:5})],
    "gilbert-eisen":[skill("書庫守の構え","自分","次の被弾までDEF＋5。","self","self",{stat:"def",amount:5,once:true,guardStance:true,duration:"recipientTurn",recipient:"ally"}),
      skill("薙ぎ払い","縦横に隣接する敵","他の隣接敵にも3ダメージ。","foe","cross",{attack:true,splash:3})],
    "roden-weiss":[skill("守りの槍","縦横に隣接する敵","攻撃前にDEF＋3。","foe","cross",{attack:true,beforeDef:3}),
      skill("門前の突き","縦横2マス先","相性補正後ATK＋4。","foe","crossExact2",{attack:true,bonus:4})],
    "veronica-blueciel":[skill("拘束命令","縦横に隣接する敵","攻撃後、ATK−4。","foe","cross",{attack:true,stat:"atk",amount:-4,duration:"recipientTurn"}),
      skill("衛兵の号令","剣装備の味方","ATK＋3。","self","self",{stat:"atk",amount:3,group:"swords",duration:"turn",order:true})],
    "albert-clytis":[skill("皇帝の一太刀","周囲8マスの敵","相性補正後ATK＋6。","foe","adj",{attack:true,bonus:6,uses:3}),
      skill("総攻撃の勅令","味方全員","HP半分以下で味方全員のATK＋4。","self","self",{stat:"atk",amount:4,group:"army",duration:"turn",order:true,imperial:true,uses:3})]
  };
  function enemySkillList(u){
    if(u.fortBoss)return [bossSkill];
    if(enemySkills[u.slug])return enemySkills[u.slug];
    if(u.name==="近衛隊指揮官")return [skill("近衛の一撃","縦横に隣接する敵","近衛が隣接しているときATK＋5。","foe","cross",{attack:true,bonus:5,nearAlly:true})];
    if(u.id==="E5"&&([4,9].includes(u.stage)&&u.route<2&&u.stage===9||u.stage===4&&u.route!==1)){
      return [skill("追撃","ナイトの範囲内で負傷した敵","相性補正後ATK＋2。","foe","jump",{attack:true,wounded:true,bonus:2,uses:1})];
    }
    if(u.id==="E5"&&u.stage===5&&u.route<2)return [{...pieceSkills.N[0],uses:1}];
    if(u.id==="E7"&&u.stage===9&&u.route===2)return [{...pieceSkills.B[1],uses:1}];
    if(u.id==="E3"&&u.stage===10&&u.route===0)return [skill("槍構え","自分","次の反撃にATK＋2。","self","self",{stat:"counterBonus",amount:2,once:true,uses:1})];
    if(u.id==="E4"&&u.stage===10&&u.route===2&&u.weaponGrade==="鍛鉄"&&u.imperialGuard)return pieceSkills.R.map(s=>({...s,uses:1}));
    return [];
  }

  function updatePassives(board){
    const emperor=board.units.find(u=>u.slug==="albert-clytis"&&u.hp);
    if(!emperor)return;
    emperor.passiveDef=range(board,emperor,directions).some(cell=>at(board,cell)?.side==="enemy")?4:0;
  }

  function coord(x,y) {
    return String.fromCharCode(65+x)+(y+1);
  }

  function position(cell) {
    return [cell.charCodeAt(0)-65, Number(cell.slice(1))-1];
  }

  function makeUnits(sherylJoined=false) {
    const roster=sherylJoined?[...allies,sheryl]:allies;
    return [
      ...roster.map(([id,name,job,weapon,maxHP,atk,def],index) => ({
        id,name,job,weapon,maxHP:maxHP+startingArmor.hp,atk,def,armor:startingArmor,side:"ally",level:1,xp:0,
        group:"allies",slug:id,index,cell:null,commander:index===0
      })),
      ...enemies.map(([slug,name,job,weapon,maxHP,atk,def,cell,level],index) => ({
        id:"E"+(index+1),slug,group:slug?"bosses":"mobs",name,job,weapon,maxHP,atk,def,cell,level,
        side:"enemy",index,commander:index===0,fortBoss:index===0
      }))
    ].map(u => ({...u,hp:u.maxHP,spent:false,damage:0,effects:[],uses:{}}));
  }

  function living(board) {
    return board.units.filter(u => u.hp>0 && u.cell);
  }

  function at(board, cell) {
    return board.units.find(u => u.cell===cell && u.hp>0);
  }

  function valid(board,x,y) {
    return x>=0 && y>=0 && x<board.map.width && y<board.map.height && !board.map.blocked.includes(coord(x,y));
  }

  function range(board,u,deltas,max=1) {
    const [x,y]=position(u.cell);
    const cells=[];
    for (const [dx,dy] of deltas) {
      for(let step=1; step<=max; step++){
        const cx=x+dx*step, cy=y+dy*step;
        if(!valid(board,cx,cy)) break;
        const cell=coord(cx,cy);
        cells.push(cell);
        if(at(board,cell)) break;
      }
    }
    return cells;
  }

  function forwardDirection(board,u){return (u.side==="ally"?-1:1)*(board.map.reverse?-1:1);}

  function actions(board,u) {
    const forward=forwardDirection(board,u);
    if(u.job==="P"){
      return [
        ...range(board,u,[[0,forward]]).filter(c=>!at(board,c)&&!u.movementLocked),
        ...range(board,u,[[-1,forward],[1,forward]]).filter(c=>{
          const target=at(board,c);
          return target && target.side!==u.side;
        })
      ];
    }
    const deltas={K:adjacent,N:jumps,B:diagonal,R:directions,Q:adjacent};
    return range(board,u,deltas[u.job],["B","R","Q"].includes(u.job)?Math.max(board.map.width,board.map.height):1)
      .filter(c=>at(board,c)?at(board,c).side!==u.side:!u.movementLocked);
  }

  function skills(u) {
    if(u.side==="enemy") return enemySkillList(u).map(s=>({...s,category:"敵固有"}));
    const learned=[personalSkills[u.id],u.level>=3?levelThree[u.id]:null,
      ...(campaignSkills[u.id]??[]).filter(([level])=>u.level>=level).map(([, ...params])=>skill(...params))].filter(Boolean);
    return [...pieceSkills[u.job].map(s=>({...s,category:"駒固有"})),...learned.map(s=>({...s,category:"キャラ固有"}))];
  }

  function targets(board,u,s){
    const forward=forwardDirection(board,u);
    const [x,y]=position(u.cell);
    if(s.nearAlly&&!range(board,u,directions).some(c=>at(board,c)?.side===u.side))return [];
    if(s.imperial&&u.hp>u.maxHP/2)return [];
    const cross=(n)=>range(board,u,directions,n);
    const distance=cell=>{const [cx,cy]=position(cell);return Math.max(Math.abs(cx-x),Math.abs(cy-y));};
    const front=[[0,forward]], pawn=[[-1,forward],[1,forward]], side=[[-1,0],[1,0]];
    const longJump=jumps.map(([a,b])=>[Math.abs(a)===2?Math.sign(a)*3:a,Math.abs(b)===2?Math.sign(b)*3:b]);
    const options={
      self:()=>[u.cell], adj:()=>range(board,u,adjacent), front:()=>range(board,u,front),
      pawnStrike:()=>range(board,u,pawn), jump:()=>range(board,u,jumps), longJump:()=>range(board,u,longJump),
      leap:()=>range(board,u,[[0,2],[0,-2],[2,0],[-2,0]]),
      leap3:()=>range(board,u,[[0,3],[0,-3],[3,0],[-3,0]]),
      manhattan3:()=>living(board).map(unit=>unit.cell).filter(cell=>{
        const [cx,cy]=position(cell);return Math.abs(cx-x)+Math.abs(cy-y)<=3;
      }),
      side:()=>range(board,u,side), frontAll:()=>range(board,u,[...front,...pawn]),
      front2:()=>range(board,u,front,2), frontExact2:()=>range(board,u,front,2).filter(c=>distance(c)===2),
      diagonal:()=>range(board,u,diagonal), diag2:()=>range(board,u,diagonal,2), diag3:()=>range(board,u,diagonal,3),
      diag4:()=>range(board,u,diagonal,4), diagFar:()=>range(board,u,diagonal,8),
      near2:()=>range(board,u,adjacent,2),near3:()=>range(board,u,adjacent,3),diag2to3:()=>range(board,u,diagonal,3).filter(c=>distance(c)>=2),
      cross:()=>cross(1),cross2:()=>cross(2),cross3:()=>cross(3),cross4:()=>cross(4),crossFar:()=>cross(8),
      crossExact2:()=>cross(2).filter(c=>distance(c)===2),crossLong:()=>cross(8).filter(c=>distance(c)>=3),
      cross2to3:()=>cross(3).filter(c=>distance(c)>=2)
    };
    return options[s.range]().filter(cell=>{
      const v=at(board,cell);
      if(s.target==="self")return !s.group||affected(board,u,cell,s).length>0;
      if(s.target==="empty")return !v;
      if(s.target==="friend")return v && v.side===u.side;
      return v && v.side!==u.side && (!s.wounded || v.hp<v.maxHP)&&(!s.half||v.hp<=v.maxHP/2)&&(!s.full||v.hp===v.maxHP)&&(!s.loweredDef||v.effects.some(e=>e.stat==="def"&&e.amount<0));
    });
  }

  function affected(board,u,cell,s) {
    if(s.all)return targets(board,u,s).map(c=>at(board,c));
    if(!s.group)return [at(board,cell)].filter(Boolean);
    const [x,y]=position(u.cell);
    const forward=forwardDirection(board,u);
    const inGroup=v=>{
      const [cx,cy]=position(v.cell);
      const dx=Math.abs(cx-x),dy=cy-y;
      if(s.group==="army")return true;
      if(s.group==="swords")return v!==u&&v.weapon==="sword";
      if(s.group==="square2")return dx<=2&&Math.abs(dy)<=2;
      if(s.group==="nearby"||s.group==="foeNearby")return dx<=1&&Math.abs(dy)<=1;
      if(s.group==="cross"||s.group==="foeCross")return dx+Math.abs(dy)<=1;
      if(s.group==="foeFront")return dx<=1&&dy===forward;
      if(s.group==="foePawn")return dx===1&&dy===forward;
      return dx<=1&&dy===0;
    };
    return living(board).filter(v=>(v.side!==u.side)===String(s.group).startsWith("foe")&&inGroup(v));
  }

  function maxUses(u,s) {return s?.uses??(u.side==="ally" && u.level>=10?3:2);}
  function remaining(u,s) {return maxUses(u,s)-(u.uses[s.name]??0);}

  function stat(u,key) {
    const amounts=u.effects.filter(e=>e.stat===key).map(e=>e.amount);
    return u[key]+(key==="def"?(u.armor?.def??0)+(u.passiveDef??0):0)+Math.max(0,...amounts)+Math.min(0,...amounts);
  }

  function affinity(a,b) {
    if(a.weapon==="greatsword")return "有利";
    if(b.weapon==="greatsword")return "不利";
    if(advantage[a.weapon]===b.weapon) return "有利";
    if(advantage[b.weapon]===a.weapon) return "不利";
    return "等倍";
  }

  function damage(a,b,bonus=0,mode="attackBonus") {
    const attack=stat(a,"atk");
    const matchup=affinity(a,b);
    const adjusted=matchup==="有利"?Math.ceil(attack*6/5):matchup==="不利"?Math.floor(attack*4/5):attack;
    const strongest=key=>Math.max(0,...b.effects.filter(e=>e.stat===key).map(e=>e.amount));
    const extra=Math.max(0,...a.effects.filter(e=>e.stat===mode).map(e=>e.amount));
    const marked=a.side==="enemy"&&a.slug!=="zed-alva"?strongest("marked"):0;
    const reduced=adjusted+bonus+extra+marked-stat(b,"def")-strongest("shield");
    return Math.max(1,strongest("halve")?Math.floor(reduced/2):reduced);
  }

  function predict(u,v,s) {
    let bonus=s?.bonus??0;
    if(s?.lunge){
      const [x,y]=position(u.cell), [tx,ty]=position(v.cell);
      bonus=Math.abs(tx-x)+Math.abs(ty-y)===1?4:2;
    }
    if(s?.charge){
      const [x,y]=position(u.cell), [tx,ty]=position(v.cell);
      bonus=Math.abs(tx-x)+Math.abs(ty-y)===2?3:5;
    }
    const raw=damage(u,v,bonus);
    const hit=Math.max(1,Math.floor(raw*(s?.multiplier??1))-(s?.penalty??0));
    const dealt=s?.hits===2&&hit<v.hp?hit+Math.max(1,Math.floor(raw*s.multiplier)):hit;
    const kill=dealt>=v.hp;
    return {dealt,kill,counter:!kill&&!s?.noCounter?damage(v,s?.beforeDef?{...u,def:u.def+s.beforeDef}:u,0,"counterBonus"):0,move:kill&&!s?.stay};
  }

  function heal(u,s) {
    return Math.min(u.maxHP-u.hp,Math.max(s.heal??0,Math.ceil(u.maxHP*(s.healPercent??0))));
  }

  function effect(u,v,s){
    if(s.stat)v.effects.push({name:s.name,stat:s.stat,amount:s.amount,expires:u.side,once:s.once,duration:s.duration,source:u.side,recipient:s.recipient??v.side,guardStance:s.guardStance});
    if(s.extraDef)v.effects.push({name:s.name,stat:"def",amount:s.extraDef,expires:u.side});
    if(s.lock)v.movementLocked="waiting";
  }

  function canPromote(unit,map){
    return unit?.side==="ally"&&unit.job==="P"&&unit.hp>0&&unit.cell?.slice(1)===String(map?.reverse?map.height:1);
  }

  function promote(unit,job,map){
    if(!canPromote(unit,map)||!promotionJobs.includes(job))return false;
    unit.job=job;
    return true;
  }

  function resolve(board,u,cell,s,more=[]){
    if(!s?.all&&!s?.select){
      const event=resolveSingle(board,u,cell,s);
      updatePassives(board);
      return event;
    }
    const cells=s.all?targets(board,u,s):[cell,...more];
    const prior=u.uses[s.name]??0;
    const events=cells.map(target=>resolveSingle(board,u,target,s));
    u.uses[s.name]=prior+1;
    updatePassives(board);
    return {say:events.map(e=>e.say).join(" ／ "),support:!s.attack};
  }

  function resolveSingle(board,u,cell,s) {
    const v=at(board,cell);
    u.spent=true;
    if(s)u.uses[s.name]=(u.uses[s.name]??0)+1;
    if(s?.swap){
      [u.cell,v.cell]=[v.cell,u.cell];
      if(s.stat){effect(u,u,s);effect(u,v,s);}
      return {say:u.name+"と"+v.name+"が交代した",support:true};
    }
    if(!v || s?.move){
      u.cell=cell;
      if(s?.stat)effect(u,u,s);
      return {say:u.name+"が"+cell+"へ移動"};
    }
    if(!s || s.attack){
      const p=predict(u,v,s);
      const adjacentFoes=s?.splash?affected(board,u,cell,{group:"foeCross"}).filter(t=>t!==v):[];
      const consume=(unit,...keys)=>{unit.effects=unit.effects.filter(e=>!e.once||!(keys.includes(e.stat)||e.guardStance&&keys.includes("guardStance")));};
      consume(u,"attackBonus");
      consume(v,"shield","halve","guardStance");
      u.damage+=Math.min(v.hp,p.dealt);
      v.hp=Math.max(0,v.hp-p.dealt);
      if(p.counter){
        consume(v,"counterBonus");
        consume(u,"shield","halve","guardStance");
        v.damage+=Math.min(u.hp,p.counter);
        u.hp=Math.max(0,u.hp-p.counter);
      }
      if(p.move){
        u.cell=cell;
        if(s?.advanceDef)effect(u,u,{name:s.name,stat:"def",amount:s.advanceDef});
      }
      if(s?.beforeDef)effect(u,u,{name:s.name,stat:"def",amount:s.beforeDef,duration:"recipientTurn",recipient:"ally"});
      if(v.hp&&s&&(s.stat||s.lock||s.extraDef))effect(u,v,s);
      if(s?.push&&u.hp&&v.hp){
        const [x,y]=position(u.cell),[tx,ty]=position(v.cell);
        const nx=tx+Math.sign(tx-x),ny=ty+Math.sign(ty-y);
        if(valid(board,nx,ny)&&!at(board,coord(nx,ny)))v.cell=coord(nx,ny);
      }
      for(const other of adjacentFoes){
        u.damage+=Math.min(other.hp,s.splash);
        other.hp=Math.max(0,other.hp-s.splash);
      }
      return {say:u.name+" → "+v.name+"　"+p.dealt+"ダメージ"+(p.counter?" ／ 反撃 "+p.counter:"")};
    }
    for(const target of affected(board,u,cell,s)){
      if(s.heal!==undefined||s.healPercent)target.hp+=heal(target,s);
      effect(u,target,s);
    }
    return {say:u.name+"が「"+s.name+"」を発動",support:true};
  }

  function startSide(board,side) {
    for(const unit of board.units){
      if(unit.side===side&&unit.movementLocked==="waiting")unit.movementLocked="active";
      if(unit.side!==side&&unit.movementLocked==="active")unit.movementLocked=false;
    }
    for(const unit of board.units){
      unit.effects=unit.effects.filter(e=>e.duration==="nextTurn"?
        (side!==e.source||!e.started)&&(side!==e.source||Boolean(e.started=true)):
        e.duration==="turn"?e.source===side:
        e.duration==="recipientTurn"?side===(e.recipient??unit.side):e.expires!==side);
      if(unit.side===side)unit.spent=false;
    }
  }

  function outcome(board){
    if(!board.units.find(u=>u.id==="lycoris").hp)return "loss";
    if(board.map.boss ? !board.units.find(u=>u.id===board.map.boss).hp : !living(board).some(u=>u.side==="enemy"))return "win";
    return null;
  }

  function futureBoard(board,u,cell,removed=null) {
    return {...board,units:board.units.filter(v=>v!==removed).map(v=>v===u?{...v,cell}:v)};
  }

  function compareCells(a,b){
    const [ax,ay]=position(a),[bx,by]=position(b);
    return ay-by||ax-bx;
  }

  function attackTargets(board,u,attackSkills,guard){
    const targetsInRange=new Set();
    for(const [skill,cells] of [[null,actions(board,u)],...attackSkills.map(s=>[s,targets(board,u,s)])]){
      for(const cell of cells){
        const defender=at(board,cell);
        if(defender?.side!=="ally")continue;
        if(guard&&!guard.includes(cell)&&predict(u,defender,skill).move)continue;
        targetsInRange.add(cell);
      }
    }
    return targetsInRange;
  }

  function pathToAttack(board,u,moves,attackSkills,guard){
    const seen=new Set([u.cell,...moves]);
    const queue=moves.map(cell=>({cell,first:cell,steps:1}));
    for(let i=0;i<queue.length;i++){
      const {cell,first,steps}=queue[i];
      const next=futureBoard(board,u,cell);
      const actor=next.units.find(v=>v.id===u.id);
      if(attackTargets(next,actor,attackSkills,guard).size)return {cell:first,steps};
      for(const destination of actions(next,actor)){
        if(!seen.has(destination)&&!at(next,destination)&&(!guard||guard.includes(destination))){
          seen.add(destination);
          queue.push({cell:destination,first,steps:steps+1});
        }
      }
    }
  }

  function approach(board,u,moves,attackSkills,guard){
    if(!moves.length)return;
    const here=attackTargets(board,u,attackSkills,guard).size;
    if(here){
      if(!guard)return;
      let best=here,cell;
      for(const destination of moves){
        const next=futureBoard(board,u,destination);
        const actor=next.units.find(v=>v.id===u.id);
        const coverage=attackTargets(next,actor,attackSkills,guard).size;
        if(coverage>best){best=coverage;cell=destination;}
      }
      if(cell)return {cell,net:best-here};
      return;
    }

    const direct=pathToAttack(board,u,moves,attackSkills,guard);
    if(direct)return {cell:direct.cell,net:1-direct.steps};
    if(guard)return;
    // Future turns may clear a friendly blocker. The immediate move still uses the real board.
    const openLanes={...board,units:board.units.filter(v=>v.side==="ally"||v===u)};
    if(attackTargets(openLanes,u,attackSkills).size)return;
    const inFormation=pathToAttack(openLanes,u,moves,attackSkills);
    if(inFormation){
      const foes=living(board).filter(v=>v.side==="ally");
      const nearest=cell=>{
        const [cx,cy]=position(cell);
        return Math.min(...foes.map(v=>{
          const [tx,ty]=position(v.cell);
          return Math.abs(cx-tx)+Math.abs(cy-ty);
        }));
      };
      const conservative=nearest(inFormation.cell)<nearest(u.cell);
      if(conservative)return {cell:inFormation.cell,net:-inFormation.steps-8};
    }
  }

  function opensCommanderAttack(board,u,v,cell,p){
    const oldThreats=living(board).filter(w=>w.side==="enemy"&&w!==u&&!w.spent);
    const next=futureBoard(board,u,p.move?cell:u.cell,v);
    const commander=next.units.find(w=>w.id==="lycoris");
    return oldThreats.some(w=>{
      const moved=next.units.find(t=>t.id===w.id);
      const threatened=(b,actor)=>actions(b,actor).includes(commander.cell)
        || skills(actor).some(s=>s.attack&&remaining(actor,s)&&targets(b,actor,s).includes(commander.cell));
      return !threatened(board,w)&&threatened(next,moved);
    });
  }

  function chooseEnemy(board) {
    updatePassives(board);
    const candidates=[];
    for(const u of living(board).filter(v=>v.side==="enemy"&&!v.spent)){
      const guard=board.map.defense[u.id];
      const normal=actions(board,u);
      const available=skills(u).filter(s=>remaining(u,s)>0);
      const special=available.flatMap(s=>targets(board,u,s).map(cell=>({cell,s})));
      const moves=normal.filter(cell=>!at(board,cell)&&(!guard||guard.includes(cell))).sort(compareCells);
      const movement=approach(board,u,moves,available.filter(s=>s.attack),guard);
      if(movement)candidates.push({u,...movement,rank:6,opens:0});
      for(const {cell,s} of [...normal.map(cell=>({cell})),...special]){
        const v=at(board,cell);
        if(s&&!s.attack){
          const subjects=affected(board,u,cell,s);
          const units=living(board).filter(w=>w.side===u.side&&!w.spent&&w!==u);
          const active=units.filter(w=>actions(board,w).some(c=>at(board,c)?.side!==w.side&&at(board,c)));
          const threatened=target=>living(board).some(w=>w.side!==u.side&&actions(board,w).includes(target.cell));
          if(s.imperial&&active.length)candidates.push({u,cell,s,rank:1.5,net:0,opens:0});
          else if(s.order&&active.filter(w=>subjects.includes(w)).length>=2)candidates.push({u,cell,s,rank:3,net:0,opens:0});
          else if(s.heal!==undefined&&v&&heal(v,s)>=3||s.stat==="def"&&subjects.some(threatened)
            ||s.stat==="counterBonus"&&threatened(u)||s.stat==="marked"&&active.filter(w=>actions(board,w).includes(cell)).length>=2)
            candidates.push({u,cell,s,rank:5,net:s.heal!==undefined&&v?heal(v,s):0,opens:0});
          continue;
        }
        if(v){
          const p=predict(u,v,s);
          if(p.move && guard && !guard.includes(cell))continue;
          const net=Math.min(v.hp,p.dealt)-Math.min(u.hp,p.counter);
          if(!p.kill&&p.counter>=u.hp)continue;
          const rank=p.kill?(v.commander?1:2):net>0?4:7;
          candidates.push({u,cell,s,rank,net,opens:rank===2&&opensCommanderAttack(board,u,v,cell,p)?1:0});
        }
      }
    }
    const ordered=(a,b)=>a.rank-b.rank||b.opens-a.opens||b.net-a.net||a.u.index-b.u.index
      ||compareCells(a.cell,b.cell);
    return candidates.sort(ordered)[0];
  }

  function rewards(board){
    const survivors=living(board).filter(u=>u.side==="ally");
    const [mvp]=[...survivors].sort((a,b)=>b.damage-a.damage||a.level-b.level||a.xp-b.xp||a.index-b.index);
    return board.units.filter(u=>u.side==="ally"&&u.cell).map(u=>{
      const xp=u.hp?((board.map.xp??150)+(u===mvp?40:0)):0;
      const level=Math.min(30,u.level+Math.floor((u.xp+xp)/100));
      return {...u,xp,level,previousLevel:u.level,mvp:u===mvp};
    });
  }
  window.Battle={fort,campaignMap,campaignUnits,secondMap,secondUnits,upgrades,equipUpgrades,jobs,weapons,coord,position,allies,makeUnits,living,at,actions,skills,targets,affected,maxUses,
    remaining,stat,affinity,predict,heal,resolve,startSide,outcome,chooseEnemy,rewards,promotionJobs,canPromote,promote,updatePassives};
})();
