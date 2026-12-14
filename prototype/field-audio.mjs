import {HORDE_SOUNDS,isFieldAlert} from "./field-cues.mjs";
import {mechanicalBank} from "./mobility-audio.mjs";
import {localRadio,radioBank} from "./radio-audio.mjs";
import {VEHICLE_AUDIO_CUES,VEHICLE_AUDIO_SECONDS} from "./vehicle-audio-v156.mjs";

// Offsets are in source samples, independent of the device's AudioContext rate.
// This original 24 kHz mono bank is addressed in seconds after decoding.
export const FIELD_CUES = Object.freeze({
  pulse:[0,6720], smartgun:[7152,7200], pistol:[14784,6000], sentry:[21216,7920],
  cannon:[29568,12480], fire:[42480,12480], reload:[55392,13920], metal:[69744,7200],
  acid:[77376,12000], door:[89808,18960], tracker:[109200,9600], alarm:[119232,18720],
  confirm:[138384,6480], radio:[145296,12720], power:[158448,19920], extract:[178800,21600],
  blast:[200832,18480], leap:[219744,8640], step:[228816,5040], wind:[234288,96000],
  duct:[330720,96000], warrior:[427152,15600], gravel:[443184,5760]
});
export const HIVE_CUES = Object.freeze({
  queenAwaken:[0,27840], queenWindup:[28272,15600], queenCharge:[44304,14400],
  queenTail:[59136,10560], queenStagger:[70128,19920], queenFall:[90480,35520],
  queenBreach:[126432,24480], airlockLock:[151344,18000], carrierLink:[169776,15360],
  hive:[185568,120000], queenTailWindup:[306000,14880]
});
export const SEEGSON_CUES=Object.freeze({
  joeWake:[0,20640],joeWindup:[21072,12000],joeImpact:[33504,10080],joeStun:[44016,16800],
  joeDown:[61248,21120],batonStrike:[82800,5760],batonHit:[88992,9360],empCraft:[98784,14400],
  empPlace:[113616,8640],empArm:[122688,10800],empPulse:[133920,22560],seegsonRestore:[156912,22320],
  rankUp:[179664,19200],rankChoose:[199296,10080],seegson:[209808,96000]
});
export const AURIGA_CUES=Object.freeze({aurigaDive:[0,22080],aurigaAir:[22512,20160],aurigaFlooded:[43104,96000]});
const pursuitBank = {cues:{swimmerCoil:[0,16560],swimmerRush:[16992,10560]},
  url:() => new URL("../assets/audio/auriga-pursuit.wav",import.meta.url)};
const floodedBank = {cues:AURIGA_CUES, url:() => new URL("../assets/audio/auriga-water.wav",import.meta.url)};
const stationBank = {cues:SEEGSON_CUES, url:() => new URL("../assets/audio/seegson-maintenance.wav",import.meta.url)};
const field = {cues:FIELD_CUES, url:() => new URL("../assets/audio/field-console.wav", import.meta.url)};
const hive = {cues:HIVE_CUES, url:() => new URL("../assets/audio/hive-control.wav", import.meta.url)};
const lureBank={cues:{noisemaker:[0,12000]},url:()=>new URL("../assets/audio/noisemaker.wav",import.meta.url)};
export const RENAISSANCE_CUES=Object.freeze({huggerTap:[0,16320],huggerClasp:[16752,8160],renaissanceAir:[25344,96000]});
const renaissanceBank={cues:RENAISSANCE_CUES,url:()=>new URL("../assets/audio/renaissance-huggers.wav",import.meta.url)};
const rainRifleBank={cues:{f44aa:[0,6720]},url:()=>new URL("../assets/audio/f44aa.wav",import.meta.url)};
// Textures ORI indépendantes, six secondes chacune. La pluie et le souffle
// restent sous les mêmes volume, limiteur et ducking que le fond existant.
export const WEATHER_CUES=Object.freeze({hadleyWind:[0,144000],hadleyRain:[0,144000],dropshipWash:[0,144000]});
const weatherBanks={
  hadleyWind:{cues:{hadleyWind:WEATHER_CUES.hadleyWind},url:()=>new URL("../assets/audio/v155/hadley-wind.wav",import.meta.url)},
  hadleyRain:{cues:{hadleyRain:WEATHER_CUES.hadleyRain},url:()=>new URL("../assets/audio/v155/hadley-rain.wav",import.meta.url)},
  dropshipWash:{cues:{dropshipWash:WEATHER_CUES.dropshipWash},url:()=>new URL("../assets/audio/v155/dropship-wash.wav",import.meta.url)}
};
// URL littérales : le paquet autonome doit embarquer ces trois WAV exacts.
const vehicleBanks={
  apcDrive:{cues:{apcDrive:VEHICLE_AUDIO_CUES.apcDrive},url:()=>new URL("../assets/audio/v156/apc-drive.wav",import.meta.url)},
  jetLift:{cues:{jetLift:VEHICLE_AUDIO_CUES.jetLift},url:()=>new URL("../assets/audio/v156/cheyenne-lift.wav",import.meta.url)},
  jetSettle:{cues:{jetSettle:VEHICLE_AUDIO_CUES.jetSettle},url:()=>new URL("../assets/audio/v156/cheyenne-settle.wav",import.meta.url)}
};
const additionalBanks=[rainRifleBank,hive,stationBank,floodedBank,pursuitBank,lureBank,renaissanceBank,
  ...Object.values(weatherBanks),...Object.values(vehicleBanks)];
const bankFor=name=>additionalBanks.find(bank=>Object.hasOwn(bank.cues,name)) || field;
const sampleRate = 24000;
const voices = new Set(), nextCue = new Map();
const vehicleEvents=new Set();
const radio=localRadio();
let context, master, limiter, background, ambient, ambientGain, ambientName, requestedBed, fadingBed;
let volume = .65, reduced = false, spoken = false, nextSettings = -Infinity;
let initialized = false, interfaceGeneration = 0, interfaceVoice, radioVoice;
let detail,nextDetail=0;
let weatherRequest;
let vehicleRequest,vehicleVoice,retiringVehicle;
const weatherVoices=new Map();
const retiringWeather=new Map();
function cancelVehicleEvents(){
  for(const {source,gain} of vehicleEvents){
    gain.gain.setTargetAtTime(0,context.currentTime,.004);
    source.stop(context.currentTime+.025);
  }
  vehicleEvents.clear();
}
function stopVehicle(fade=.045){
  if(retiringVehicle){retiringVehicle.source.stop(context.currentTime);retiringVehicle=undefined;}
  if(!vehicleVoice)return;
  const voice=vehicleVoice;vehicleVoice=undefined;
  voice.gain.gain.setTargetAtTime(0,context.currentTime,Math.max(.004,fade));
  voice.source.stop(context.currentTime+fade*3);
  if(fade)retiringVehicle=voice;
}
function syncVehicle(){
  if(requestedBed!=="hadleyWind"||!vehicleRequest||!fieldSynthBus()||!document.hasFocus())return;
  if(vehicleRequest.level<=.001){stopVehicle(.06);return;}
  const now=context.currentTime,bank=vehicleBanks.apcDrive;
  if(!bank.buffer){loadBank(bank);return;}
  if(!vehicleVoice){
    if(retiringVehicle){retiringVehicle.source.stop(now);retiringVehicle=undefined;}
    const source=context.createBufferSource(),gain=context.createGain(),stereo=context.createStereoPanner?.(),filter=context.createBiquadFilter?.();
    source.buffer=bank.buffer;source.loop=true;source.loopStart=0;source.loopEnd=VEHICLE_AUDIO_SECONDS.apcDrive;
    gain.gain.value=0;
    if(filter){filter.type="lowpass";filter.Q.value=.5;source.connect(filter);filter.connect(gain);}
    else source.connect(gain);
    if(stereo){gain.connect(stereo);stereo.connect(background);}else gain.connect(background);
    const voice={source,gain,stereo,filter};vehicleVoice=voice;
    source.onended=()=>{
      if(vehicleVoice===voice)vehicleVoice=undefined;
      if(retiringVehicle===voice)retiringVehicle=undefined;
      source.disconnect();gain.disconnect();stereo?.disconnect();filter?.disconnect();
    };
    source.playbackRate.value=vehicleRequest.rate;
    if(stereo)stereo.pan.value=vehicleRequest.pan;
    if(filter)filter.frequency.value=vehicleRequest.occluded?950:4800;
    source.start(now,vehicleRequest.time%VEHICLE_AUDIO_SECONDS.apcDrive);
  }
  const {source,gain,stereo,filter}=vehicleVoice;
  gain.gain.setTargetAtTime(vehicleRequest.level,now,.12);
  source.playbackRate.setTargetAtTime?.(vehicleRequest.rate,now,.16);
  stereo?.pan.setTargetAtTime?.(vehicleRequest.pan,now,.1);
  filter?.frequency.setTargetAtTime?.(vehicleRequest.occluded?950:4800,now,.14);
}

export function setFieldVehicle(mix,time=0){
  if(requestedBed!=="hadleyWind")return;
  vehicleRequest={level:Number.isFinite(mix?.level)?Math.max(0,Math.min(.34,mix.level)):0,
    pan:Number.isFinite(mix?.pan)?Math.max(-.84,Math.min(.84,mix.pan)):0,
    rate:Number.isFinite(mix?.rate)?Math.max(.65,Math.min(1.5,mix.rate)):1,
    occluded:!!mix?.occluded,time:Number.isFinite(time)?Math.max(0,time):0};
  syncVehicle();
}

function stopWeather(fade=.045){
  if(!fade){for(const {source} of retiringWeather.values())source.stop(context.currentTime);retiringWeather.clear();}
  for(const [name,voice] of weatherVoices){
    const {source,gain}=voice;
    retiringWeather.get(name)?.source.stop(context.currentTime);
    gain.gain.setTargetAtTime(0,context.currentTime,Math.max(.004,fade));
    source.stop(context.currentTime+fade*3);
    if(fade)retiringWeather.set(name,voice);
  }
  weatherVoices.clear();
}

function syncWeather(){
  if(requestedBed!=="hadleyWind"||!weatherRequest||!fieldSynthBus()||!document.hasFocus())return;
  const now=context.currentTime;
  if(ambientName==="hadleyWind")ambientGain?.gain.setTargetAtTime(weatherRequest.wind,now,.4);
  // Deux voix au maximum en plus du vent ; aucune voix de tir/radio consommée.
  for(const [name,key] of [["hadleyRain","rain"],["dropshipWash","wash"]]){
    const level=weatherRequest[key];let current=weatherVoices.get(name);
    if(current?.stopping&&level>.001){
      current.source.stop(now);weatherVoices.delete(name);current=undefined;
    }
    if(current){
      if(current.stopping)continue;
      current.gain.gain.setTargetAtTime(level,now,.18);
      current.stereo?.pan.setTargetAtTime?.(name==="dropshipWash"?weatherRequest.pan:0,now,.14);
      if(level<=.001){
        current.source.stop(now+.55);current.stopping=true;
      }
      continue;
    }
    if(level<=.001)continue;
    const bank=weatherBanks[name];
    if(!bank.buffer){loadBank(bank);continue;}
    retiringWeather.get(name)?.source.stop(now);retiringWeather.delete(name);
    const source=context.createBufferSource(),gain=context.createGain(),stereo=context.createStereoPanner?.();
    source.buffer=bank.buffer;source.loop=true;source.loopStart=0;source.loopEnd=6;
    gain.gain.value=0;gain.gain.setTargetAtTime(level,now,.18);
    source.connect(gain);
    if(stereo){stereo.pan.value=name==="dropshipWash"?weatherRequest.pan:0;gain.connect(stereo);stereo.connect(background);}
    else gain.connect(background);
    source.onended=()=>{
      if(weatherVoices.get(name)?.source===source)weatherVoices.delete(name);
      if(retiringWeather.get(name)?.source===source)retiringWeather.delete(name);
      source.disconnect();gain.disconnect();stereo?.disconnect();
    };
    source.start(now,weatherRequest.time%6);
    weatherVoices.set(name,{source,gain,stereo});
  }
}

export function setFieldWeather(mix,time=0){
  if(requestedBed!=="hadleyWind")return;
  const level=n=>Number.isFinite(n)?Math.max(0,Math.min(.4,n)):0;
  weatherRequest={wind:level(mix?.wind),rain:level(mix?.rain),wash:level(mix?.wash),
    pan:Number.isFinite(mix?.pan)?Math.max(-.84,Math.min(.84,mix.pan)):0,
    time:Number.isFinite(time)?Math.max(0,time):0};
  syncWeather();
}
function cancelDetail(){
  nextDetail=0;
  if(!detail)return;
  const {source,gain}=detail;
  detail=undefined;
  gain.gain.setTargetAtTime(0,context.currentTime,.014);
  source.stop(context.currentTime+.075);
}

function cancelRadio(){
  radio.stop();
  if(!radioVoice)return;
  const {source,gain}=radioVoice;
  radioVoice=undefined;
  gain.gain.setTargetAtTime(0,context.currentTime,.004);
  source.stop(context.currentTime+.025);
}

function cancelInterface() {
  interfaceGeneration++;
  if (!interfaceVoice) return;
  const {source, gain} = interfaceVoice;
  interfaceVoice = undefined;
  const now = context.currentTime;
  gain.gain.setTargetAtTime(0, now, .006);
  source.stop(now + .035);
}

export function refreshFieldSettings(force = false) {
  const now = performance.now();
  if (force || now >= nextSettings) {
    nextSettings = now + 250;
    let storedVolume, fx, voice;
    try {
      storedVolume = localStorage.getItem("as-volume"); fx = localStorage.getItem("as-reduced-fx");
      voice = localStorage.getItem("as-radio-voice");
    } catch {}
    const n = storedVolume == null || storedVolume === "" ? .65 : Number(storedVolume);
    const nextVolume = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : .65;
    spoken=voice==="1";
    if(!nextVolume){cancelRadio();cancelDetail();stopWeather(0);stopVehicle(0);cancelVehicleEvents();vehicleRequest=undefined;}
    else if(!spoken||nextVolume!==volume)radio.stop();
    volume=nextVolume;
    reduced = fx === "1" || (fx !== "0" && !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    if (master) master.gain.setTargetAtTime(volume * .85, context.currentTime, .022);
  }
  return reduced;
}
function endBed(fade=0) {
  if(fadingBed&&(!fade||ambient)){fadingBed.stop();fadingBed=undefined;}
  if (ambient) {
    const old=ambient;
    if(fade){ambientGain.gain.setTargetAtTime(0,context.currentTime,fade/3);old.stop(context.currentTime+fade);fadingBed=old;}
    else {old.stop();old.disconnect();}
    ambient=null;ambientGain=undefined;
  }
  ambientName = undefined;
}
function syncBed() {
  if (!context || context.state !== "running" || document.hidden || !document.hasFocus()) return;
  if (ambientName === requestedBed) return;
  endBed(requestedBed ? .12 : 0);
  if (!requestedBed) return;
  const bank = bankFor(requestedBed);
  if (!bank.buffer) return;
  const [start, length] = bank.cues[requestedBed];
  const src = context.createBufferSource(), gain = context.createGain();
  src.buffer = bank.buffer; src.loop = true;
  src.loopStart = start / sampleRate; src.loopEnd = (start + length) / sampleRate;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(requestedBed==="hadleyWind"?(weatherRequest?.wind??.16):.18,context.currentTime,.06);
  src.connect(gain); gain.connect(background);
  src.onended = () => {if(fadingBed===src)fadingBed=undefined;src.disconnect();gain.disconnect();};
  src.start(0, src.loopStart); ambient = src;ambientGain=gain; ambientName = requestedBed;
}
export function setFieldAmbience(name) {
  const next = name === "duct" || name === "wind" || name === "hadleyWind" || name === "hive" || name === "seegson" || name === "aurigaFlooded" || name === "renaissanceAir" ? name : null;
  if (requestedBed && next !== requestedBed) { cancelInterface(); cancelRadio(); cancelDetail(); cancelVehicleEvents(); }
  if(next!=="hadleyWind"){stopWeather(next ? .035 : 0);weatherRequest=undefined;}
  if(next!=="hadleyWind"){stopVehicle(next ? .035 : 0);vehicleRequest=undefined;}
  if (next && requestedBed!==next && context) loadBank(bankFor(next));
  if(next==="hadleyWind"&&requestedBed!==next&&context)for(const bank of Object.values(vehicleBanks))loadBank(bank);
  requestedBed = next;
  syncBed();
}
function loadBank(bank) {
  if (bank===floodedBank && !pursuitBank.buffer) loadBank(pursuitBank);
  if (bank.buffer) return Promise.resolve();
  if (!bank.loading) {
    bank.loading = fetch(bank.url()).then(response => {
      if (!response.ok) throw new Error("audio");
      return response.arrayBuffer();
    }).then(data => context.decodeAudioData(data))
      .then(audio => { bank.buffer = audio; syncBed(); syncWeather(); syncVehicle(); })
      .catch(() => {}).finally(() => { bank.loading = null; });
  }
  return bank.loading;
}
function unlock(name=requestedBed) {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx || document.hidden) return Promise.resolve();
  if (!context) {
    try { context = new Ctx(); } catch { return Promise.resolve(); }
    master = context.createGain(); master.connect(context.destination);
    limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -5; limiter.knee.value = 4; limiter.ratio.value = 14;
    limiter.attack.value = .002; limiter.release.value = .12; limiter.connect(master);
    background = context.createGain(); background.connect(limiter);
    refreshFieldSettings(true);
  }
  const resume = context.state === "running" ? Promise.resolve() : context.resume().catch(() => {});
  // Prioritize the selected cue, and prime the current room and common effects.
  const ready = loadBank(bankFor(name));
  loadBank(field);
  loadBank(lureBank);
  loadBank(rainRifleBank);
  if (requestedBed) loadBank(bankFor(requestedBed));
  if(requestedBed==="hadleyWind")for(const bank of Object.values(vehicleBanks))loadBank(bank);
  return Promise.all([resume, ready]).then(syncBed);
}
function quiet() {
  cancelInterface(); cancelRadio(); cancelDetail(); stopWeather(0); stopVehicle(0);cancelVehicleEvents();vehicleRequest=undefined;endBed();
  for (const source of voices) source.stop();
  if (context?.state === "running") context.suspend().catch(() => {});
}
export function prepareFieldAudio() {
  if (initialized) return;
  initialized = true; refreshFieldSettings(true);
  for (const event of ["pointerdown","keydown"]) addEventListener(event,() => unlock(),{capture:true,passive:true});
  addEventListener("blur",quiet);
  addEventListener("pagehide",quiet);
  const restore = () => {
    if (context && !document.hidden && document.hasFocus()) unlock(requestedBed);
  };
  addEventListener("focus",restore);
  addEventListener("pageshow",restore);
  document.addEventListener("visibilitychange",() => { if (document.hidden) quiet(); else restore(); });
  addEventListener("storage",() => refreshFieldSettings(true));
}
export function playFieldSound(name, pan = 0, strength = 1) {
  const horde = Object.hasOwn(HORDE_SOUNDS,name);
  const sample = horde ? HORDE_SOUNDS[name] : name;
  const authored=Object.hasOwn(vehicleBanks,sample)?vehicleBanks[sample]:null;
  if(authored&&(!requestedBed||!document.hasFocus()))return;
  // Le son court historique reste disponible pendant un échec/retard réseau.
  // Aucun chargement ne rejoue ensuite l'événement déjà consommé.
  const bank = (authored?.buffer?authored:null) ?? mechanicalBank(context,sample) ?? radioBank(context,sample) ?? bankFor(sample);
  if (!bank.buffer || !Object.hasOwn(bank.cues, sample) || context.state !== "running" || document.hidden || !volume || strength < .025) return;
  const now = context.currentTime;
  const minGap = horde ? .65 : name === "acid" ? .085 : (name === "step" || name === "gravel") ? .15 : .028;
  const alert = isFieldAlert(name) || name==="radioAlarm";
  // Aliases share a sample cooldown, including simultaneous elite/finale alarms.
  if (now < (nextCue.get(sample) ?? -Infinity) || voices.size >= (alert ? 16 : 13)) return;
  nextCue.set(sample, now + minGap);
  if(authored)cancelVehicleEvents();
  const [offset, length] = bank.cues[sample], src = context.createBufferSource(), gain = context.createGain();
  src.buffer = bank.buffer; gain.gain.value = Math.min(1,strength);
  const rate = name === "hordeFinale" ? 1.2 : 1;
  if (rate !== 1) src.playbackRate.value = rate;
  const bus = alert ? limiter : background;
  if (alert && strength > .12) {
    // Reserve headroom in rapid gunfire. Leave the critical sound itself dry.
    const duck = background.gain;
    if (duck.cancelAndHoldAtTime) duck.cancelAndHoldAtTime(now);
    else { duck.cancelScheduledValues(now); duck.setValueAtTime(duck.value, now); }
    duck.linearRampToValueAtTime(.57, now + .025);
    duck.setTargetAtTime(1, now + Math.min(length / sampleRate / rate * .62, .50), .13);
  }
  const stereo = context.createStereoPanner?.();
  src.connect(gain);
  if (stereo) { stereo.pan.value = Math.max(-.9, Math.min(.9, pan)); gain.connect(stereo); stereo.connect(bus); }
  else gain.connect(bus);
  voices.add(src);
  const voice={source:src,gain,stereo};
  if(authored)vehicleEvents.add(voice);
  src.onended = () => {
    if (interfaceVoice?.source === src) interfaceVoice = undefined;
    if (radioVoice?.source === src) radioVoice = undefined;
    if (detail?.source === src) detail=undefined;
    vehicleEvents.delete(voice);
    voices.delete(src); src.disconnect(); gain.disconnect(); stereo?.disconnect();
  };
  src.start(now, offset / sampleRate, length / sampleRate);
  return voice;
}
// Une seule texture de proximité en plus du fond. On déplace cette voix avec
// l'auditeur, dans le budget d'ambiance et en amont du ducking des alertes.
export function spatialDetail(name,pan=0,strength=0){
  if(!requestedBed||!fieldSynthBus()||!document.hasFocus())return;
  const now=context.currentTime;
  if(detail&&detail.name!==name)cancelDetail();
  if(!name)return;
  if(detail){
    detail.stereo?.pan.setTargetAtTime?.(pan,now,.08);
    detail.gain.gain.setTargetAtTime(strength,now,.08);
  }else if(now>=nextDetail&&voices.size<10&&context.createBuffer){
    const call=playFieldSound(name,pan,strength);
    if(call){
      detail={...call,name};
      nextDetail=now+(name==="groundMotor"?1.5:name==="ductHiss"?2.45:name==="rainGust"?3.8:1.9);
    }
  }
}
export function playFieldRadio(text,alarm=false,pan=0,signal){
  if(!requestedBed||!fieldSynthBus()||!document.hasFocus())return;
  const sample=signal??(alarm?"radioAlarm":"radioLink");
  const call=playFieldSound(sample,pan,.8);
  if(!call)return;
  nextCue.set(sample,context.currentTime+(alarm?1.5:3.4));
  if(alarm)cancelRadio();
  radioVoice=call;
  if(spoken)radio.say(text,volume);
  return true;
}
export function playInterfaceCue(name) {
  prepareFieldAudio();
  cancelInterface();
  const generation = interfaceGeneration;
  return unlock(name).then(() => {
    if (generation === interfaceGeneration && !document.hidden && document.hasFocus()) {
      interfaceVoice = playFieldSound(name);
    }
  });
}
// v1.26 (BL-COH-39) : accès au contexte pour les sons synthétisés (pattern-audio.mjs). Rien n'est
// renvoyé tant que le joueur n'a pas déverrouillé l'audio, que l'onglet est masqué ou que le volume est nul.
export function fieldSynthBus() {
  if (!context || context.state !== "running" || document.hidden || !volume) return null;
  return {context, bus: background, reduced};
}
