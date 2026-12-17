/* BAR ECLUNE — local, buildless CASE01 implementation. */
(()=>{'use strict';
let D=window.ECLUNE_DATA;const CASES=window.ECLUNE_CASES||{1:D},E=window.ECLUNE_ENGINE,A=window.ECLUNE_AUDIO,V=window.ECLUNE_VOICES;
const $=id=>document.getElementById(id),main=$('main'),portraits=$('portraits'),dialogue=$('dialogue');
const PREFIX='bar-eclune-v01-',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storageOK=true;function read(key,fallback){try{const v=localStorage.getItem(PREFIX+key);return v?JSON.parse(v):fallback;}catch(_){storageOK=false;return fallback;}}
function write(key,val){try{localStorage.setItem(PREFIX+key,JSON.stringify(val));return true;}catch(_){storageOK=false;toast('保存できませんでした。記録を書き出して保管してください。');return false;}}
function normalizeSettings(value){const v=value&&typeof value==='object'?value:{};const level=(x,f)=>typeof x==='number'&&Number.isFinite(x)?Math.max(0,Math.min(1,x)):f;return {...v,audioDefaultsVersion:2,bgm:level(v.audioDefaultsVersion!==2&&v.bgm===.35?.175:v.bgm,.175),se:level(v.audioDefaultsVersion!==2&&v.se===.45?.225:v.se,.225),voice:level(v.voice,.8),speed:typeof v.speed==='number'&&Number.isFinite(v.speed)?Math.max(0,Math.min(70,v.speed)):35,voiceCharacters:Object.fromEntries(['紅','藍','翠'].map(c=>[c,level(v.voiceCharacters?.[c],1)]))};}
const activeVoices=[];
let voiceContext=null;
function voiceLevel(speaker){
 return settings.voice*(settings.voiceCharacters[speaker]??1);
}
function getVoiceContext(){
 const AudioContextClass=window.AudioContext||window.webkitAudioContext;
 if(!AudioContextClass)return null;
 try{
  voiceContext ||= new AudioContextClass();
  if(voiceContext.state==='suspended')voiceContext.resume().catch(()=>{});
  return voiceContext;
 }catch(_){return null;}
}
function updateVoiceLevels(){
 for(const clip of activeVoices){
  if(!clip.audio)continue;
  const level=voiceLevel(clip.speaker)*clip.gain;
  if(clip.gainNode)clip.gainNode.gain.value=level;
  else clip.audio.volume=Math.min(1,level);
 }
}
function voiceIsPlaying(){
 return activeVoices.some(clip=>clip.pending||(clip.audio&&!clip.audio.ended&&!clip.audio.paused));
}
function localVoiceBytes(path){
 return new Promise(resolve=>{
  const script=document.createElement('script');
  script.src=path;
  script.onload=()=>{
   const data=window.ECLUNE_LOCAL_VOICES?.[path];
   if(window.ECLUNE_LOCAL_VOICES)delete window.ECLUNE_LOCAL_VOICES[path];
   script.remove();
   if(!data){resolve(null);return;}
   try{
    const binary=atob(data);
    const bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    resolve(URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})));
   }catch(_){resolve(null);}
  };
  script.onerror=()=>{script.remove();resolve(null);};
  document.head.appendChild(script);
 });
}
function startVoiceClip(clip,context,url){
 if(!activeVoices.includes(clip)){
  if(url)URL.revokeObjectURL(url);
  return;
 }
 clip.pending=false;
 clip.objectUrl=url;
 clip.audio=new Audio(url||clip.path);
 if(context&&(url||window.location?.protocol!=='file:')){
  try{
   clip.source=context.createMediaElementSource(clip.audio);
   clip.gainNode=context.createGain();
   clip.source.connect(clip.gainNode).connect(context.destination);
  }catch(_){
   clip.source?.disconnect();
   clip.gainNode=null;
  }
 }
 updateVoiceLevels();
 clip.audio.play().catch(()=>{});
}
function playVoice(id,speaker){
 stopVoice();
 const entry=V[id];
 if(!entry)return;
 const lines=Array.isArray(entry)?entry:[entry];
 const defaultSpeaker=speaker||S.log.findLast(r=>r.id===id)?.speaker||
  Object.values(CASES).flatMap(d=>d.rows||[]).find(r=>r.id===id)?.speaker||null;
 for(const line of lines){
  const source=typeof line==='string'?{path:line}:line;
  if(!source?.path)continue;
  const clip={path:source.path,gain:source.gain??1,speaker:source.speaker??defaultSpeaker,pending:false};
  activeVoices.push(clip);
  const context=clip.gain>1?getVoiceContext():null;
  if(context&&typeof location!=='undefined'&&window.location?.protocol==='file:'&&source.local){
   clip.pending=true;
   localVoiceBytes(source.local).then(url=>startVoiceClip(clip,context,url));
  }else startVoiceClip(clip,context,null);
 }
}
let records=read('records',E.newRecords()),S=E.newState(),settings=normalizeSettings(read('settings',null)),caseIndex=0,textTimer=null,toastTimer=null,bgm=null,bgmId=null,se=null,fadeTimer=null,fullText='',typing=false,modalBack=null;
write('settings',settings);
let playbackMode=null,playbackTimer=null,currentRead=false;
records.readLines=records.readLines||[...new Set(['auto','slot1','slot2','slot3'].flatMap(key=>{const v=read(key,null),state=v?.state||v;return (state?.log||[]).slice(0,-1).map(r=>r.id);} ))];
const baseCharImages={'紅':1,'藍':5,'翠':9,'宮本':13,'男':13,'宮本浩司':13,'小林':14,'小林美月':14,'田辺':15,'田辺翔太':15,'俊介':16,'宮本俊介':16,'？？？':16};
const image=(id,folder='characters')=>`assets/${folder}/img-${String(id).padStart(3,'0')}.png`,evImage=id=>image(id,'evidence');
let charImages={...baseCharImages};let series=read('series',{version:1,unlocked:records.unlocked,cases:{1:records}}),activeCase=1;
function activateCase(n){if(!CASES[n])return;activeCase=n;D=CASES[n];records=series.cases[n]||(series.cases[n]=E.newRecords());records.readLines=records.readLines||[];records.unlocked=series.unlocked;charImages=n===1?{...baseCharImages}:{'紅':1,'藍':5,'翠':9,...(D.npc||{})};}
function currentCase(){return S.case||1;}
function caseLabel(n=currentCase()){return 'CASE '+String(n).padStart(2,'0');}
function persistRecords(){series.cases[activeCase]=records;series.unlocked=Math.max(series.unlocked,records.unlocked);write('series',series);if(activeCase===1)write('records',records);}
activateCase(1);
const names=['消えた売上金','消えた婚約指輪','帰ってこない娘','事故死した男','存在しない男','騙された女'];
function btn(label,action,cls='',disabled=false){return `<button class="btn ${cls}" data-action="${action}" ${disabled?'disabled':''}>${esc(label)}</button>`;}
function bind(){main.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>act(b.dataset.action));}
function toast(t){$('toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2800);}
let visualBackground=null,curtainAnimation=null,chapterKey=null;
function sceneTransition(){
 if(playbackMode==='skip'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 let curtain=$('scene-curtain');
 if(!curtain){curtain=document.createElement('div');curtain.id='scene-curtain';curtain.setAttribute('aria-hidden','true');$('app').appendChild(curtain);}
 curtainAnimation?.cancel();
 curtainAnimation=curtain.animate?.([{opacity:.96},{opacity:0}],{duration:600,easing:'cubic-bezier(.22,.61,.36,1)'});
}
function bg(id,folder='backgrounds'){
 $('app').dataset.screen=S.screen;S.background=[id,folder];
 const key=folder+':'+id;
 if(visualBackground!==null&&visualBackground!==key&&S.screen==='dialogue')sceneTransition();
 visualBackground=key;
 $('scene-bg').style.backgroundImage=`url("${image(id,folder)}")`;
}
function chapterCard(r){
 const key=currentCase()+':'+S.route+':'+r.id;
 if(chapterKey!==key){sceneTransition();chapterKey=key;}
 return `<section class="chapter-card" aria-label="場面転換"><div class="chapter-halo"></div><div class="chapter-content"><div class="chapter-brand">BAR ECLUNE</div><div class="chapter-rule"></div><p class="chapter-index">${caseLabel()}<span>／</span>DAY ${String(S.day||1).padStart(2,'0')}</p><h1>${esc(r.text)}</h1><div class="chapter-rule chapter-rule-bottom"></div><p class="chapter-prompt">クリックして進む<span>◆</span></p></div></section>`;
}
function stopVoice(){
 for(const clip of activeVoices.splice(0)){
  clip.audio?.pause();
  clip.source?.disconnect();
  clip.gainNode?.disconnect();
  if(clip.objectUrl)URL.revokeObjectURL(clip.objectUrl);
 }
}
function music(id){if(bgmId===id)return;clearInterval(fadeTimer);const old=bgm;bgmId=id;bgm=id&&A.bgm[id]?new Audio(A.bgm[id]):null;if(bgm){bgm.loop=true;bgm.volume=0;bgm.play().catch(()=>{});}let n=0;fadeTimer=setInterval(()=>{n++;if(old)old.volume=Math.max(0,old.volume*.7);if(bgm)bgm.volume=Math.min(settings.bgm,settings.bgm*n/12);if(n>=12){if(old)old.pause();clearInterval(fadeTimer);}},50);}
function sound(id){if(!A.se[id])return;if(se)se.pause();se=new Audio(A.se[id]);se.volume=settings.se;se.play().catch(()=>{});}
function remember(){if(S.screen!=='title'&&S.screen!=='cases'){write('auto',E.copy(S));}persistRecords();}
function header(){let context=S.day?`${caseLabel()}　／　DAY ${S.day}`:'BAR ECLUNE';$('topbar').innerHTML=`<button class="brand" id="home-button">BAR ECLUNE</button><span class="context">${esc(context)}</span><nav><button id="evidence-button">証拠</button><button id="log-button">ログ</button><button id="menu-button">メニュー</button></nav>`;$('home-button').onclick=()=>confirmTitle();$('evidence-button').onclick=()=>evidenceModal();$('log-button').onclick=()=>logModal();$('menu-button').onclick=()=>menuModal();$('footer').innerHTML=`<span>${S.route?esc('担当：'+D.routes[S.route].character):'BAR ECLUNE'}</span><span class="fiction">この物語はフィクションです</span><span>${storageOK?'':'記録の保存が利用できません　'}CASE01–06　<span class="keyhint">Enter：送り ／ Esc：メニュー</span></span>`;}
function updatePlayback(){$('app').dataset.playback=playbackMode||'manual';if(playbackMode==='skip')curtainAnimation?.cancel();for(const [id,mode] of [['skip-button','skip'],['auto-button','auto']]){const b=$(id);b.setAttribute('aria-pressed',String(playbackMode===mode));b.className=playbackMode===mode?'on':'';} }
function stopPlayback(){clearTimeout(playbackTimer);playbackTimer=null;playbackMode=null;updatePlayback();}
function markRead(){const row=S.queue[S.index];if(!row)return;if(!records.readLines.includes(row.id)){records.readLines.push(row.id);persistRecords();} }
function schedulePlayback(){
 clearTimeout(playbackTimer);
 if(!playbackMode||S.screen!=='dialogue'||$('modal').open||document.hidden)return;
 if(playbackMode==='skip'&&!currentRead){stopPlayback();return;}
 const mode=playbackMode;
 function advance(){
  if(mode!==playbackMode)return;
  if(mode==='auto'&&(typing||voiceIsPlaying())){
   playbackTimer=setTimeout(advance,100);
   return;
  }
  if(mode==='skip'){
   clearInterval(textTimer);
   typing=false;
   $('message').textContent=fullText;
   markRead();
  }
  next(true);
 }
 playbackTimer=setTimeout(advance,mode==='skip'?100:typing?100:Math.min(6500,1200+Array.from(fullText).length*35));
}
function togglePlayback(mode){if(S.screen!=='dialogue')return;if(playbackMode===mode){stopPlayback();return;}stopPlayback();if(mode==='skip'&&!currentRead){toast('未読の文章ではスキップできません。');return;}playbackMode=mode;if(mode==='skip')stopVoice();updatePlayback();schedulePlayback();}
function clean(){dialogue.className='';clearInterval(textTimer);typing=false;fullText='';dialogue.hidden=true;portraits.innerHTML='';main.className='';main.innerHTML='';}
function render(){if(S.screen!=='dialogue')stopPlayback();clean();header();if(S.screen==='title')title();else if(S.screen==='cases')cases();else if(S.screen==='select')characterSelect();else if(S.screen==='explore')explore();else if(S.screen==='dialogue')showRow();else if(S.screen==='reason')reason();else if(S.screen==='confirm')confirmAnswers();else if(S.screen==='result')result();else if(S.screen==='final-choice')finalChoice();bind();}
function title(){bg(190,'ui');music(2);main.innerHTML=`<div class="title-menu">${btn('はじめる','cases','primary')}${btn('つづきから','continue','',!read('auto',null))}${btn('事件記録','records')}${btn('設定','settings')}<div class="title-note">全6事件</div></div>`;}
function cases(){main.className='case-select';bg(192,'ui');music(2);const n=caseIndex+1,locked=n>series.unlocked,rec=series.cases[n];main.innerHTML=`<div class="select-head"><div><div class="eyebrow">CASE FILES</div><h1>事件を選ぶ</h1></div>${btn('タイトルへ','title','small ghost')}</div><div class="case-slider"><button class="case-arrow" data-action="prevcase" aria-label="前の事件">‹</button><article class="case-card"><div class="case-media">${locked?'<div class="case-locked">◇</div>':`<img src="${image('193-'+String(n).padStart(2,'0'),'ui')}" alt="事件の象徴画像">`}</div>${rec?.best?'<span class="stamp">✓ CLEAR</span>':''}<div class="case-caption"><div class="eyebrow">${caseLabel(n)}</div><h2>${locked?'？？？？？？':esc(names[caseIndex])}</h2>${btn(locked?'未解放':'事件を開く','start','primary',locked)}<div class="case-meta">${rec?.best?`<p class="muted">最高評価 ${rec.best}</p>`:''}</div></div></article><button class="case-arrow" data-action="nextcase" aria-label="次の事件">›</button></div><div class="case-progress">${names.map((_,i)=>`<button data-action="case:${i}" class="${i===caseIndex?'active':''}" aria-label="CASE ${i+1}">${String(i+1).padStart(2,'0')}</button>`).join('')}</div>`;}
function start(){const n=caseIndex+1;if(n>series.unlocked||!CASES[n])return;activateCase(n);S=E.newState(n,D.questions.length);S.day=1;S.scene='bar';S.background=[65,'backgrounds'];play(D.prologue,'choose1');}
function play(rows,after,images=[]){S.queue=E.copy(rows);S.index=0;S.after=after;S.clueImages=images;S.clueIndex=0;S.screen='dialogue';S.conditionEvidence=[...(S.allRunEvidence||[])];render();remember();}
function characterSelect(){bg(66);music(2);main.innerHTML=`<div class="cast-select-head"><div class="eyebrow">DAY ${S.day} ／ ASSIGNMENT</div><h1>今日は、誰が行く？</h1></div><div class="character-grid">${['紅','藍','翠'].map((c,i)=>`<button class="character-card" style="--accent:${['#b65055','#587ab4','#599577'][i]}" data-action="choose:${c}" ${S.day===2&&c===S.first?'disabled':''}><img src="${image(charImages[c])}" alt="${c}"><div class="character-label" style="--accent:${['#b65055','#587ab4','#599577'][i]}">${c}<span>${['べに','あい','みどり'][i]}${S.day===2&&c===S.first?'　DAY1担当':''}</span></div></button>`).join('')}</div>`;}
function choose(c){if(S.day===2&&c===S.first)return;if(S.day===1){S.first=c;S.route=c;}else{S.second=c;S.route=S.first+'→'+c;}S.done=[];S.runEvidence=[];S.dayEvidence=[];S.location=D.routes[S.route].location||'店内';S.noticeShown=false;S.visibleCharacters=[];S.castScope=null;S.locationTitle=null;S.scene=S.day===1?'kitchen':'bar';S.background=[S.day===1?69:66,'backgrounds'];let rows=D.routes[S.route].intro;if(currentCase()===1&&S.first==='紅'&&!E.foundCash(S))rows=rows.filter(r=>![815,816].includes(r.row));play(rows,'explore');}
function inScene(r){if(currentCase()>1){const id=r.background||S.background?.[0]||65;const previous=S.background?.[0];if(previous!==id){S.visibleCharacters=[];S.castScope=null;S.locationTitle=null;S.clueImages=[];}S.scene=[65,66].includes(id)?'bar':'field';bg(id);if(r.kind==='見出し')S.locationTitle=r.text;music(S.result?9:S.screen==='reason'?7:S.scene==='bar'?2:currentCase()>=3?8:5);return;}if(r.kind==='見出し'){if(/BAR/.test(r.text)){S.scene='bar';bg(65);music(2);}else if(/キッチン宮本/.test(r.text)||/DAY 1/.test(r.text)){S.scene='kitchen';bg(69);music(5);}return;}if(S.scene==='bar')music(r.row>=1180&&r.row<=1209?9:2);else music(5);}
function shouldShow(r){if(r.kind==='削除')return false;if(currentCase()>1)return rowAllowed(r); if(S.first==='紅'&&!E.foundCash(S)&&[815,816,826,839,840,841,842,848,849,850].includes(r.row))return false;if(r.row===1103||r.row===1127)return E.foundCash(S);return true;}
function rowAllowed(r){const note=r.note||'',have=S.allRunEvidence||[],before=S.conditionEvidence||have;if(currentCase()===5&&/E16取得時|補助証拠E16取得時/.test(note)&&!have.includes('E16'))return false;if(currentCase()===6){if(/E07取得済み時|E07取得時/.test(note)&&!have.includes('E07'))return false;if(/E18〜E28.*未完了/.test(note)&&before.includes('E28'))return false;if(/E55・E57.*未完了/.test(note)&&before.includes('E55')&&before.includes('E57'))return false;if(/貸付後の時系列確認が未完了/.test(note)&&(before.includes('E17')||before.includes('E33')))return false;const match=note.match(/今回の経路で((?:E\d{2}[・、]?)+)取得済み/);if(match&&!match[1].match(/E\d{2}/g).every(k=>have.includes(k)))return false;}return true;}
function acquireRow(row){for(const id of row.awards||[]){if(!D.evidence[id])continue;for(const list of [records.evidence,S.runEvidence,S.allRunEvidence||(S.allRunEvidence=[]),S.dayEvidence||(S.dayEvidence=[])])if(!list.includes(id))list.push(id);}if(currentCase()>1&&((row.awards||[]).length||row.displayImages)){S.clueImages=[...new Set([...(row.displayImages||[]),...(row.awards||[]).flatMap(id=>D.evidence[id]?.images||[])])];S.clueIndex=0;}}
function showRow(){while(S.index<S.queue.length&&!shouldShow(S.queue[S.index]))S.index++;if(S.index>=S.queue.length){endQueue();return;}const r=S.queue[S.index];currentRead=records.readLines.includes(r.id);if(currentCase()===1&&[1106,1171].includes(r.row)){const found=S.allRunEvidence||(S.allRunEvidence=[]);if(!found.includes('E04'))found.push('E04');if(!records.evidence.includes('E04')){records.evidence.push('E04');persistRecords();}}main.className='empty';main.innerHTML='';inScene(r);acquireRow(r);if(r.kind==='見出し')S.locationTitle=r.text;if(S.locationTitle)main.innerHTML=`<div class="page-banner"><h1>${esc(S.locationTitle)}</h1></div>`;if(S.background)bg(...S.background);let text=r.text;if(r.kind==='見出し'){portraits.innerHTML='';main.className='empty chapter-screen';main.innerHTML=chapterCard(r);}else{drawPortraits(r);if(S.clueImages?.length){const at=currentCase()>1?(S.clueIndex||0):Math.min(S.clueImages.length-1,Math.floor(S.index/Math.max(1,S.queue.length/S.clueImages.length)));S.clueIndex=at;main.innerHTML+=`<figure class="clue-frame"><img class="clue-photo" src="${evImage(S.clueImages[at])}" alt="調査中の証拠">${S.clueImages.length>1?`<div class="clue-controls">${S.clueImages.map((_,i)=>btn(String(i+1),'clueimage:'+i,'small')).join('')}</div>`:''}</figure>`;}}
 dialogue.className=r.kind==='見出し'?'chapter-mode':'';if(r.kind!=='見出し')chapterKey=null;dialogue.hidden=false;$('nameplate').textContent=r.kind==='台詞'?(r.note||'').includes('表示名：？？？')?'？？？':r.speaker:'';fullText=text;$('message').textContent='';typing=r.kind!=='見出し'&&settings.speed>0;clearInterval(textTimer);if(!typing){$('message').textContent=fullText;markRead();}else{let n=0;const chars=Array.from(fullText);textTimer=setInterval(()=>{n++;$('message').textContent=chars.slice(0,n).join('');if(n>=chars.length){clearInterval(textTimer);typing=false;markRead();schedulePlayback();}},settings.speed);}const linekey=S.route+'|'+r.id;if(S.lastRendered!==linekey){S.log.push({id:r.id,speaker:r.speaker,text:r.text,kind:r.kind});if(S.log.length>1500)S.log.shift();S.lastRendered=linekey;stopVoice();if(V[r.id]&&!(playbackMode==='skip'&&currentRead))playVoice(r.id,r.speaker);if(r.note.includes('SE：ドアベル')||/入口のベルが鳴る/.test(r.text))sound(10);if(r.note.includes('SE：氷'))sound(11);if(currentCase()===1&&r.row===1207)sound(12);if(currentCase()===1&&r.row===388)sound(13);if(currentCase()>1&&/グラス.*置|グラス.*合わせ/.test(r.text))sound(12);if(currentCase()>1&&/鍵.*開け|錠.*開け/.test(r.text))sound(13);}schedulePlayback();remember();}
function revealCharacters(r){const scope=`${currentCase()}:${S.day}:${S.route||'intro'}:${S.scene}:${S.background?.[0]}:${S.location||''}`;if(S.castScope!==scope){S.castScope=scope;S.visibleCharacters=[];}const speaking=r.kind==='台詞'&&(!r.remote||r.speaker===D.routes[S.route]?.character)?(r.speaker==='三人'?['紅','藍','翠']:Object.keys(charImages).filter(c=>r.speaker.split(/[・、／]/).includes(c))):[];for(const c of speaking){const id=charImages[c];if(!S.visibleCharacters.some(x=>charImages[x]===id))S.visibleCharacters.push(c);}return speaking;}
function drawPortraits(r){const speaking=revealCharacters(r),ids=speaking.map(c=>charImages[c]);const chars=S.visibleCharacters;portraits.style.setProperty('--cast-count',Math.max(1,chars.length));portraits.innerHTML=chars.map(c=>`<div class="portrait-slot ${ids.includes(charImages[c])?'speaking':''}"><img class="portrait ${ids.includes(charImages[c])?'active':''}" src="${image(charImages[c])}" alt="${esc(c)}"></div>`).join('');if(r.remote&&r.kind==='台詞'&&r.speaker!==D.routes[S.route]?.character)portraits.innerHTML+=`<div class="remote-speaker">${charImages[r.speaker]?`<div class="remote-face"><img src="${image(charImages[r.speaker])}" alt="${esc(r.speaker)}"></div>`:''}<span>電話 ／ ${esc(r.speaker)}</span></div>`;}
function next(automatic=false){if(!automatic)stopPlayback();if(bgm)bgm.play().catch(()=>{});if(S.screen!=='dialogue')return;if(typing){clearInterval(textTimer);$('message').textContent=fullText;typing=false;markRead();return;}stopVoice();S.index++;showRow();}
function endQueue(){stopPlayback();const after=S.after;S.queue=[];S.index=0;S.lastRendered=null;if(after==='choose1'){S.screen='select';S.day=1;}else if(after==='choose2'){S.screen='select';S.day=2;}else if(after==='explore'){S.screen='explore';S.scene='kitchen';S.background=[currentCase()>1?investigationPoints().find(p=>p.location===S.location)?.background||65:S.location==='事務室'?70:69,'backgrounds'];}else if(after==='point'){const point=D.routes[S.route].points.find(p=>p.key===S.activePoint);E.acquire(S,records,point);S.screen='explore';S.clueImages=[];persistRecords();if(E.ready(S,records,D)&&!S.noticeShown){S.noticeShown=true;play([D.routes[S.route].ready],'explore');return;}}else if(after==='day2bar'){S.scene='bar';S.background=[65,'backgrounds'];play(D.day2End,'day3');return;}else if(after==='day3'){S.day=3;S.locationTitle=null;S.scene='bar';S.background=[65,'backgrounds'];play(D.day3Intro,'reason');return;}else if(after==='reason')S.screen='reason';else if(after==='final-choice'){S.screen='final-choice';}else if(after==='additional-intro'){play(D.additional,'additional-done');return;}else if(after==='additional-done'){if(!['E85','E86','E87','E88','E89'].every(k=>S.allRunEvidence.includes(k)))throw Error('追加調査の完了条件を満たしていません');S.day=4;play(D.day4,'final-reason');return;}else if(after==='final-reason'){if(!S.allRunEvidence.includes('E90'))throw Error('DAY4の確認が未完了です');S.question=4;S.screen='reason';}else if(after==='result'){E.finish(S,records);persistRecords();}render();remember();}
const icons={person:'<circle cx="9" cy="5" r="3"/><path d="M2 17v-2a7 7 0 0 1 14 0v2z"/>',object:'<circle cx="7" cy="7" r="5"/><path d="m11 11 6 6"/>',record:'<rect x="3" y="1" width="12" height="16" rx="1"/><path d="M6 5h6M6 9h6M6 13h4"/>'};
function reviewPoints(){if(S.day!==2||!S.first)return [];const existing=new Set(D.routes[S.route].points.map(p=>p.label));return D.routes[S.first].points.filter(p=>p.type!=='person'&&!existing.has(p.label)&&(S.day1Done||[]).includes(p.key)).map(p=>({...p,key:'review-'+p.key,review:true,requires:[],evidence:[],knownEvidence:p.evidence.filter(id=>records.evidence.includes(id))}));}
function investigationPoints(){return [...D.routes[S.route].points,...reviewPoints()];}
function reviewPoint(p){const character=D.routes[S.route].character,kind=p.type==='record'?'R04':'R02';const rows=[{id:'DAY2-REVIEW-'+S.route+'-'+p.key,kind:'台詞',speaker:character,text:D.revisit[kind][character],note:''},...p.knownEvidence.map(id=>({id:'DAY2-REVIEW-'+S.route+'-'+p.key+'-'+id,kind:'地の文',speaker:'',text:D.evidence[id].description,note:''}))];const images=p.knownEvidence.flatMap(id=>D.evidence[id].images);play(rows,'explore',images);}
function explore(){const route=D.routes[S.route],loc=S.location;S.scene=currentCase()>1?'field':'kitchen';bg(currentCase()>1?investigationPoints().find(p=>p.location===loc)?.background||65:loc==='事務室'?70:69);music(currentCase()>=3?8:5);const available=investigationPoints().filter(p=>E.available(S,records,p));const locations=[...new Set(investigationPoints().map(p=>p.location))];if(!locations.includes(loc))S.location=locations[0];const pts=available.filter(p=>p.location===S.location);const canReturn=E.ready(S,records,D);main.innerHTML=`<div class="invest-layout"><div class="invest-place">${currentCase()===1?'キッチン宮本 ／ ':''}${esc(S.location)}</div><section class="invest-panel"><div class="eyebrow">INVESTIGATION</div><div class="tabs">${locations.map(l=>`<button data-action="location:${l}" class="${l===S.location?'selected':''}">${esc(l)}</button>`).join('')}</div>${pts.length?pts.map(p=>`<button class="invest-point" data-action="point:${p.key}"><span><svg viewBox="0 0 18 18" aria-hidden="true">${icons[p.type]}</svg>${esc(p.label)}</span><span class="state">${p.review?'再確認':E.pointDone(S,p.key)?'調査済':'NEW'}</span></button>`).join(''):'<p class="muted">ここに調査できる項目はまだありません。</p>'}<div class="return-note">${canReturn?'調査を終了できます。':'調査を続けましょう。'}</div>${btn('調査を終了する','return','return-btn '+(canReturn?'primary':''))}</section></div>`;portraits.innerHTML=`<div class="portrait-slot invest-portrait"><img class="portrait active" src="${image(charImages[route.character])}" alt="${route.character}"></div>`;}
function point(key){const p=investigationPoints().find(p=>p.key===key);if(!p||!E.available(S,records,p))return;if(p.review){reviewPoint(p);return;}if(E.pointDone(S,key)){const type=p.type==='person'?'R03':p.type==='record'?'R04':'R02';play([{id:'REVISIT-'+type+'-'+D.routes[S.route].character,kind:'台詞',speaker:D.routes[S.route].character,text:D.revisit[type][D.routes[S.route].character],note:''}],'explore');return;}S.activePoint=key;S.location=p.location;S.locationTitle=p.label;if(currentCase()>1){S.background=[p.background,'backgrounds'];S.castScope=null;S.visibleCharacters=[];}play(p.rows,'point',currentCase()>1?[]:p.images);}
function attemptReturn(){if(!E.ready(S,records,D)){if(D.routes[S.route].blocked)play([D.routes[S.route].blocked],'explore');else toast('必要な調査が残っています。');return;}openModal('調査を終了する',`<p class="instructions">BARへ戻りますか？</p><div class="row">${btn('BARへ戻る','return-confirm','primary')}${btn('もう少し調べる','close')}</div>`);}
function returnConfirm(){if(!E.ready(S,records,D)){attemptReturn();return;}closeModal();for(const c of [D.routes[S.route].character])if(!records.characters.includes(c))records.characters.push(c);let rows=D.routes[S.route].exit;if(S.day===1){S.day1Done=[...S.done];if(currentCase()===1&&S.first==='紅'&&!E.foundCash(S))rows=rows.filter(r=>!((r.row>=284&&r.row<=289)||(r.row>=293&&r.row<=306)));play(rows,'choose2');}else play(rows,'day2bar');}
function answered(value){return Array.isArray(value)?value.length>0:value!==null&&value!==undefined;}
function answerText(q,value){return Array.isArray(value)?value.map(i=>q.options[i]).join('／'):q.options[value]??'未回答';}
function reason(){bg(192,'ui');music(7);const q=D.questions[S.question];main.innerHTML=`<div class="reason-layout"><section class="panel"><div class="eyebrow">REASONING ／ ${caseLabel()}</div><h1>事件の真相を推理する</h1><p class="instructions">集めた情報をもとに、事件の真相を推理してください。<br>証拠をすべて集める必要はありません。<br>あなた自身の推理が正しければ、事件を解決できます。</p><div class="question-tabs">${D.questions.map((_,i)=>`<button ${currentCase()===6&&S.day===3&&i===4?'disabled':''} data-action="question:${i}" class="${i===S.question?'current':''}" aria-label="設問 ${i+1}">${i+1}${answered(S.answers[i])?' ✓':''}</button>`).join('')}</div><div class="eyebrow">QUESTION ${S.question+1} ／ ${D.questions.length}</div><div class="question-title">${esc(q.text)}</div>${q.multi?'<p class="muted">当てはまるものをすべて選んでください。</p>':''}${q.options.map((o,i)=>`<button class="option ${(Array.isArray(S.answers[S.question])?S.answers[S.question].includes(i):S.answers[S.question]===i)?'chosen':''}" data-action="answer:${i}">${String.fromCharCode(65+i)}　${esc(o)}</button>`).join('')}<div class="row">${S.question<(currentCase()===6&&S.day===3?3:D.questions.length-1)?btn('次の設問へ','question:'+(S.question+1),'',!answered(S.answers[S.question])):''}${currentCase()===6&&S.day===3?btn('Q5：情報不足 ― 追加調査へ','additional','primary',S.answers.slice(0,4).some(a=>!answered(a))):btn('回答一覧へ','confirm','primary',S.answers.some(a=>!answered(a)))}</div></section><aside class="panel"><div class="eyebrow">EVIDENCE</div><h2>取得した証拠</h2>${records.evidence.map(id=>miniEvidence(id)).join('')||'<p class="muted">証拠はまだありません。</p>'}</aside></div>`;}
function miniEvidence(id){return `<button class="mini-evidence" data-action="evidence:${id}">${esc(D.evidence[id].name)}<span>${id}</span></button>`;}
function confirmAnswers(){bg(192,'ui');music(7);main.innerHTML=`<section class="panel" style="max-width:850px;margin:auto"><div class="eyebrow">FINAL CONFIRMATION</div><h1>回答一覧</h1>${D.questions.map((q,i)=>`<div class="confirm-answer">Q${i+1}　${esc(q.text)}<p>→ ${esc(answerText(q,S.answers[i]))}</p></div>`).join('')}<div class="row">${btn('この推理で決定する','submit','primary',S.answers.some(a=>!answered(a)))}${btn('回答を見直す','review')}</div></section>`;}
function submit(){if(S.answers.some(a=>!answered(a)))return;if(!S.rescueUsed){S.rescueUsed=true;remember();openModal('最終確認',`<div class="confirm-banner">翠「……本当にそれでいいの？」</div><div class="row">${btn('考え直す','rescue-review')}${btn('これで決定','grade','primary')}</div>`);return;}doGrade();}
function doGrade(){closeModal();if(S.result)return;S.result=E.grade(S.answers,D.questions,currentCase());S.scene='bar';S.background=[65,'backgrounds'];play(E.verdict(S,records,D),currentCase()===3?'final-choice':'result');}
function finalChoice(){bg(65);music(8);main.innerHTML=`<section class="panel decision-panel"><div class="eyebrow">${caseLabel()} ／ 最終判断</div><h1>${esc(D.finalChoice.text)}</h1><p class="muted">この選択に正解・不正解はありません。推理評価には影響しません。</p><div class="row">${D.finalChoice.options.map((v,i)=>btn(v,'final-choice:'+i,'primary')).join('')}</div></section>`;}
function result(){bg(192,'ui');music(2);const n=currentCase();main.innerHTML=`<section class="result"><div class="eyebrow">RESULT</div><h1>${caseLabel()}<br>${esc(D.name)}</h1><div class="progress-divider"></div><div class="grade">${esc(S.result.grade)}</div><div class="result-line">✓ CLEAR</div><p class="unlock-notice">${n<6?`${caseLabel(n+1)}「${esc(names[n])}」が解放されました。`:'全6事件をクリアしました。'}</p><div class="row">${btn('事件選択へ','cases','primary')}${btn('事件記録','records')}${n===6?btn('Xで共有','share','ghost'):''}</div></section>`;}
function openModal(title,html){stopPlayback();modalBack=null;$('modal-inner').innerHTML=`<div class="modal-head"><h2>${esc(title)}</h2><button class="btn small" id="modal-close">閉じる</button></div><div class="modal-body">${html}</div>`;$('modal-close').onclick=closeModal;$('modal-inner').querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>act(b.dataset.action));if(!$('modal').open)$('modal').showModal();}
function closeModal(){$('modal').close();modalBack=null;}
function evidenceModal(){const cards=records.evidence.map(id=>{const e=D.evidence[id];return `<button class="evidence-card" data-action="evidence:${id}">${e.images.length?`<img src="${evImage(e.images[0])}" alt="${esc(e.name)}">`:'<div style="height:100px;display:grid;place-items:center;color:var(--gold)">◇</div>'}<h3>${esc(e.name)}</h3><span class="muted">${esc(e.category)}　${id}</span></button>`;}).join('');openModal('証拠一覧',`<div class="evidence-grid">${cards||'<p class="muted">取得した証拠はありません。</p>'}</div>`);}
function evidenceDetail(id,n=0){if(!records.evidence.includes(id))return;const e=D.evidence[id];openModal(e.name,`<div class="evidence-detail"><div>${e.images.length?`<img src="${evImage(e.images[n])}" alt="${esc(e.name)}">`:'<div class="panel center">証言・調査記録</div>'}${e.images.length>1?`<div class="image-controls">${e.images.map((_,i)=>btn(String(i+1),'evimage:'+id+':'+i,'small')).join('')}</div>`:''}</div><div><div class="eyebrow">${esc(e.category)} ／ ${id}</div><p>${esc(e.description)}</p>${btn('証拠一覧へ','evidence','small')}</div></div>`);}
function logModal(){openModal('会話ログ',S.log.slice(-250).map(r=>`<div class="log-row"><strong>${esc(r.speaker)}</strong>${esc(r.text)}${V[r.id]?btn('再生','voice:'+r.id,'small'):''}</div>`).join('')||'<p class="muted">ログはまだありません。</p>');setTimeout(()=>{const el=$('modal').querySelector('.modal-body');el.scrollTop=el.scrollHeight;},0);}
function settingsModal(){const sliders=[['bgm-volume','BGM','bgm',null],['se-volume','SE','se',null],['voice-volume','ボイス全体','voice',null],['voice-beni-volume','紅','voiceCharacters','紅'],['voice-ai-volume','藍','voiceCharacters','藍'],['voice-midori-volume','翠','voiceCharacters','翠']];openModal('設定',sliders.map(([id,label,key,char])=>{const value=char?settings[key][char]:settings[key];return `<div class="settings-row"><label for="${id}">${label}</label><input id="${id}" type="range" min="0" max="1" step="0.025" value="${value}"><output id="${id}-value" for="${id}">${Number((value*100).toFixed(1))}%</output></div>`;}).join('')+`<p class="muted">キャラ別音量はボイス全体の音量に掛け合わせます。0%でそのキャラを消音します。</p><div class="settings-row"><label for="text-speed">文字の表示間隔（0：一括）</label><input id="text-speed" type="range" min="0" max="70" step="5" value="${settings.speed}"></div><p class="muted">操作・文字送り・証拠取得は無音です。</p>`);for(const [id,label,key,char]of sliders)$(id).oninput=e=>{const value=Math.max(0,Math.min(1,Number(e.target.value)));if(!Number.isFinite(value))return;if(char)settings[key][char]=value;else settings[key]=value;$(id+'-value').textContent=Number((value*100).toFixed(1))+'%';if(bgm)bgm.volume=settings.bgm;if(se)se.volume=settings.se;updateVoiceLevels();write('settings',settings);};$('text-speed').oninput=e=>{settings.speed=Math.max(0,Math.min(70,Number(e.target.value)||0));write('settings',settings);};}
function menuModal(){openModal('メニュー',`<div class="menu-grid">${btn('セーブ','save','',S.screen==='title'||S.screen==='cases')}${btn('ロード','load')}${btn('設定','settings')}${btn('記録を書き出す','export')}${btn('記録を読み込む','import')}${btn('タイトルへ','ask-title','ghost')}</div>`);}
function slotModal(mode){const slots=[1,2,3].map(n=>{const save=read('slot'+n,null);return `<div class="slot"><h3>SLOT ${n}</h3><p>${save?`${esc(new Date(save.date).toLocaleString('ja-JP'))}<br>${caseLabel(save.state.case||1)}　DAY ${save.state.day}<br>${esc(save.state.route||'BAR導入')}`:'空きスロット'}</p>${btn(mode==='save'?'ここに保存':'ロード',mode+'slot:'+n,'small',mode==='load'&&!save)}</div>`;}).join('');openModal(mode==='save'?'セーブ':'ロード',`<div class="slots">${slots}</div>`);}
const correctedDialogueIds=new Set(["C01-R1156", "C01-R1209", "C03-R0458", "C03-R1255", "C03-R1261", "C03-R1288", "C05-R0372", "C05-R0379", "C05-R0554", "C05-R1166", "C05-R1457", "C06-R0130", "C06-R0152", "C06-R0841", "C06-R1216", "C02-R0579", "C02-R0969", "C02-R1587", "C05-R0674", "C05-R0740", "C06-R0477"]);
function refreshSavedDialogue(){
 const correctedRows=new Map(D.rows.filter(row=>correctedDialogueIds.has(row.id)).map(row=>[row.id,row]));
 for(const line of [...(S.queue||[]),...(S.log||[])]){
  const row=correctedRows.get(line.id);
  if(row){
   line.text=row.text;
   line.speaker=row.speaker;
   line.kind=row.kind;
   if ('note' in line) line.note=row.note;
  }
 }
 if(S.log)S.log=S.log.filter(line=>line.kind!=='削除');
}
function loadState(state){stopPlayback();if(!validState(state)){toast('このセーブは読み込めません。');return;}stopVoice();S=E.copy(state);S.case=S.case||1;activateCase(S.case);refreshSavedDialogue();S.allRunEvidence=S.allRunEvidence||[];S.dayEvidence=S.dayEvidence||[];S.lastRendered=null;closeModal();render();}
function validState(s){return s&&s.version===1&&['title','cases','select','explore','dialogue','reason','confirm','result','final-choice'].includes(s.screen)&&Array.isArray(s.answers)&&s.answers.length===(CASES[s.case||1]?.questions.length||0)&&Array.isArray(s.queue)&&CASES[s.case||1]&&(!s.route||CASES[s.case||1].routes[s.route]);}
function recordsModal(){openModal('事件記録',Object.entries(CASES).filter(([n])=>Number(n)<=series.unlocked).map(([n,d])=>{const rec=series.cases[n]||E.newRecords();return `<div class="record-card"><div class="eyebrow">${caseLabel(n)}</div><h2>${esc(d.name)}</h2><p>最高評価：${esc(rec.best||'未クリア')}</p><p>証拠：${rec.evidence.length} ／ ${Object.keys(d.evidence).length}</p><p>調査済：${esc(rec.characters.join('・')||'なし')}</p>${Number(n)===3&&rec.history.length?`<p>最後の判断：${esc(rec.history.at(-1).choice===0?'伝える':rec.history.at(-1).choice===1?'伝えない':'未記録')}</p>`:''}</div>`;}).join(''));}
function confirmTitle(){if(S.screen==='title')return;openModal('タイトルへ戻る',`<p>現在の進行は自動保存されます。</p><div class="row">${btn('タイトルへ戻る','title','primary')}${btn('続ける','close')}</div>`);}
function confirmExport(){openModal('記録を書き出す',`<p>セーブデータをファイルで書き出しますか？</p><div class="row">${btn('書き出す','export-confirm','primary')}${btn('キャンセル','menu')}</div>`);}
function exportSave(){closeModal();remember();const data={format:'bar-eclune-save',version:1,series,records,state:S,settings,slots:[1,2,3].map(n=>read('slot'+n,null))};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='bar-eclune-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function importSave(){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const d=JSON.parse(await input.files[0].text());if(d.format!=='bar-eclune-save'||!validState(d.state)||!Array.isArray(d.records.evidence)||d.records.evidence.some(e=>!CASES[d.state.case||1].evidence[e]))throw Error();series=d.series||{version:1,unlocked:d.records.unlocked,cases:{1:d.records}};activeCase=d.state.case||1;D=CASES[activeCase];records=d.records;series.cases[activeCase]=records;records.readLines=records.readLines||[];settings=normalizeSettings(d.settings);for(let n=1;n<=3;n++)write('slot'+n,d.slots?.[n-1]||null);persistRecords();write('settings',settings);write('auto',d.state);loadState(d.state);toast('記録を読み込みました。');}catch(_){toast('記録ファイルを読み込めませんでした。');}};input.click();}
function act(action){if(bgm)bgm.play().catch(()=>{});const [a,p,q]=action.split(':');if(a==='auto'||a==='skip'){togglePlayback(a);return;}if(a==='title'){remember();closeModal();S.screen='title';stopVoice();render();}else if(a==='ask-title')confirmTitle();else if(a==='cases'){remember();closeModal();S.screen='cases';stopVoice();render();}else if(a==='start')start();else if(a==='continue'){const st=read('auto',null);if(st)loadState(st);}else if(a==='nextcase'){caseIndex=(caseIndex+1)%6;render();}else if(a==='prevcase'){caseIndex=(caseIndex+5)%6;render();}else if(a==='case'){caseIndex=Number(p);render();}else if(a==='choose')choose(p);else if(a==='location'){S.location=p;render();remember();}else if(a==='point')point(p);else if(a==='return')attemptReturn();else if(a==='return-confirm')returnConfirm();else if(a==='question'){if(currentCase()===6&&S.day===3&&Number(p)>3)return;S.question=Number(p);render();remember();}else if(a==='answer'){const q=D.questions[S.question],n=Number(p);if(!Number.isInteger(n)||n<0||n>=q.options.length)return;if(q.multi){const values=Array.isArray(S.answers[S.question])?S.answers[S.question]:[];S.answers[S.question]=values.includes(n)?values.filter(i=>i!==n):[...values,n].sort((a,b)=>a-b);}else S.answers[S.question]=n;render();remember();}else if(a==='additional'){if(currentCase()===6&&S.day===3&&S.answers.slice(0,4).every(answered)){play(D.additionalIntro,'additional-intro');}}else if(a==='final-choice'){if(currentCase()===3&&S.screen==='final-choice'&&['0','1'].includes(p)){S.finalChoice=Number(p);play([...D.finalChoice.branches[S.finalChoice],...D.finalChoice.epilogue],'result');}}else if(a==='confirm'){if(!S.answers.some(x=>!answered(x))){S.screen='confirm';render();remember();}}else if(a==='review'||a==='rescue-review'){closeModal();S.screen='reason';render();remember();}else if(a==='submit')submit();else if(a==='grade')doGrade();else if(a==='evidence'){p?evidenceDetail(p):evidenceModal();}else if(a==='evimage')evidenceDetail(p,Number(q));else if(a==='clueimage'){const n=Number(p);if(S.screen==='dialogue'&&Number.isInteger(n)&&n>=0&&n<(S.clueImages?.length||0)){S.clueIndex=n;const img=main.querySelector('.clue-photo');if(img)img.src=evImage(S.clueImages[n]);remember();}}else if(a==='log')logModal();else if(a==='menu')menuModal();else if(a==='settings')settingsModal();else if(a==='records')recordsModal();else if(a==='save'||a==='load')slotModal(a);else if(a==='saveslot'){const n=Number(p);if(read('slot'+n,null)){openModal('上書き保存',`<p>SLOT ${n}に上書きしますか？</p><div class="row">${btn('上書きする','overwrite:'+n,'primary')}${btn('戻る','save')}</div>`);}else saveSlot(n);}else if(a==='overwrite')saveSlot(Number(p));else if(a==='loadslot'){const v=read('slot'+p,null);if(v)loadState(v.state);}else if(a==='close')closeModal();else if(a==='export')confirmExport();else if(a==='export-confirm')exportSave();else if(a==='import')importSave();else if(a==='voice'&&V[p])playVoice(p);else if(a==='share')window.open('https://twitter.com/intent/tweet?text='+encodeURIComponent('またのお越しを♡\nhttps://note.com/mei_takanashi/n/n1a9ad772fc1f\n#BARECLUNE'),'_blank','noopener');}
function saveSlot(n){if(write('slot'+n,{date:new Date().toISOString(),state:E.copy(S)})){toast('保存しました。');slotModal('save');}}
$('skip-button').onclick=e=>{e.stopPropagation();togglePlayback('skip');};$('auto-button').onclick=e=>{e.stopPropagation();togglePlayback('auto');};$('next').onclick=e=>{e.stopPropagation();next();};$('app').onclick=e=>{if(S.screen==='dialogue'&&!$('modal').open&&!e.target.closest('button,a,input,select,textarea,[role=button]'))next();};document.addEventListener('keydown',e=>{if($('modal').open)return;if(e.key==='Escape'){e.preventDefault();menuModal();}else if(['Enter',' '].includes(e.key)&&!['BUTTON','INPUT'].includes(document.activeElement.tagName)){e.preventDefault();next();}else if(S.screen==='cases'&&e.key==='ArrowRight')act('nextcase');else if(S.screen==='cases'&&e.key==='ArrowLeft')act('prevcase');});document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPlayback();if(bgm)bgm.pause();stopVoice();}else if(bgm)bgm.play().catch(()=>{});});window.addEventListener('beforeunload',()=>remember());if(window.ECLUNE_TEST)window.ECLUNE_TEST_API={act,next,snapshot:()=>E.copy(S),position:()=>({screen:S.screen,index:S.index,case:S.case,day:S.day}),records:()=>E.copy(records),series:()=>E.copy(series),playback:()=>playbackMode,render};render();
})();
