'use strict';

// Provisional role corrections measured on the 2026-12-02, 12-03, 12-06, and 12-07 web builds.
const VOICE_GAIN_DB = Object.freeze({
 KAYO: -2.9,
 YUTO: 0.5,
 SHUJI: -10.1,
 NAO: 0,
 RIKO: -4.1,
 KEISUKE: 0,
 CHIHIRO: 0,
 DAIGO: -4.6,
 SHIDO: 5.2,
});
// Restore the small level change measured after converting the published voices.
const MP3_VOICE_COMPENSATION_DB = 0.5;
const NATIVE_HEADROOM_DB = Math.max(0, ...Object.values(VOICE_GAIN_DB));
const voiceMixes = new WeakMap();
let voiceContext;

function applyVoiceMix(audio, mix) {
 const role = mix.id?.split('-')[0];
 const adjustment = VOICE_GAIN_DB[role];
 const correctionDb = adjustment === undefined ? 0 :
  adjustment - (mix.gain ? 0 : NATIVE_HEADROOM_DB);
 const level = mix.volume * 10 ** ((correctionDb + (mix.formatGainDb ?? 0)) / 20);
 if (mix.gain) {
  audio.volume = 1;
  mix.gain.gain.value = level;
 } else {
  // Local HTML and browsers without Web Audio use attenuation only.
  audio.volume = Math.max(0, Math.min(1, level));
 }
}

window.setRecordedVoiceVolume = (audio, id, playerVolume = 1) => {
 const mix = voiceMixes.get(audio) ?? {};
 mix.id = id;
 mix.volume = playerVolume;
 voiceMixes.set(audio, mix);
 applyVoiceMix(audio, mix);
};

function prepareVoiceOutput(audio) {
 const AudioContext = window.AudioContext || window.webkitAudioContext;
 if (!AudioContext || !/^https?:$/.test(window.location.protocol)) return;
 const mix = voiceMixes.get(audio);
 if (!mix) return;
 const connect = () => {
  if (mix.gain || voiceContext.state !== 'running') return;
  const gain = voiceContext.createGain();
  gain.connect(voiceContext.destination);
  voiceContext.createMediaElementSource(audio).connect(gain);
  mix.gain = gain;
  applyVoiceMix(audio, mix);
 };
 try {
  // The media-element audio graph needs same-origin media. Keep native
  // playback for configurations with an external manifest override.
  if (!mix.gain && Object.values(window.VOICE_MANIFEST ?? {}).some(path =>
   path && new URL(path, window.location.href).origin !== window.location.origin
  )) return;
  voiceContext ??= new AudioContext();
  if (voiceContext.state === 'running') connect();
  else if (voiceContext.state !== 'closed') voiceContext.resume().then(connect).catch(() => {});
 } catch {
  // If Web Audio cannot be opened, native playback remains available.
 }
}

window.playRecordedVoice = async (audio, id, isCurrent) => {
 if (!isCurrent()) return;
 prepareVoiceOutput(audio);
 const folder = id.split('-')[0];
 const base = `voices/${folder}/${id}`;
 const override = window.VOICE_MANIFEST?.[id];
 const paths = new Set([override, base + '.mp3', base + '.wav'].filter(Boolean));
 for (const path of paths) {
  if (!isCurrent()) return;
  const mix = voiceMixes.get(audio);
  if (mix) {
   mix.formatGainDb = /\.mp3(?:[?#]|$)/i.test(path) ? MP3_VOICE_COMPENSATION_DB : 0;
   applyVoiceMix(audio, mix);
  }
  audio.src = path;
  try {
   await audio.play();
   return;
  } catch (error) {
   if (error.name === 'AbortError' || !isCurrent()) return;
   if (error.name === 'NotAllowedError') throw error;
  }
 }
 throw new Error('音声ファイルを読み込めません。');
};
