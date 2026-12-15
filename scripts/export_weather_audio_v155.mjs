// Exports reproductibles des trois textures ORI. Aucun service externe utilisé.
import {mkdirSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {WEATHER_FILES,WEATHER_RATE,weatherPcm} from "../prototype/weather-audio-v155.mjs";

const root=fileURLToPath(new URL("../",import.meta.url));
const directory=root+"assets/audio/v155/";
mkdirSync(directory,{recursive:true});
const tracks=[];
for(const [id,file] of Object.entries(WEATHER_FILES)){
  const pcm=weatherPcm(id),wav=Buffer.alloc(44+pcm.length*2);
  wav.write("RIFF",0);wav.writeUInt32LE(wav.length-8,4);wav.write("WAVEfmt ",8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(WEATHER_RATE,24);wav.writeUInt32LE(WEATHER_RATE*2,28);
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write("data",36);
  wav.writeUInt32LE(pcm.length*2,40);
  let peak=0,sum=0,squares=0;
  for(let i=0;i<pcm.length;i++){
    const quantized=Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767);
    wav.writeInt16LE(quantized,44+i*2);
    const value=quantized/32768;peak=Math.max(peak,Math.abs(value));sum+=value;squares+=value*value;
  }
  writeFileSync(directory+file,wav);
  tracks.push({id,path:"assets/audio/v155/"+file,format:"PCM16_LE",channels:1,rate:WEATHER_RATE,
    frames:pcm.length,seconds:pcm.length/WEATHER_RATE,bytes:wav.length,peak,rms:Math.sqrt(squares/pcm.length),
    dc:sum/pcm.length,loopSeam:Math.abs(wav.readInt16LE(44)-wav.readInt16LE(wav.length-2))/32768,
    sha256:createHash("sha256").update(wav).digest("hex"),status:"ORI_SYNTHESIZED_RUNTIME",filmAudio:false});
}
const report={version:155,method:"Deterministic colored noise, filtered impulses, original oscillators; equal-power loop overlap; 24 kHz mono PCM16.",
  recipe:"prototype/weather-audio-v155.mjs",tracks};
const reportPath=root+"docs/art/v155/weather-audio-review.json";
mkdirSync(root+"docs/art/v155/",{recursive:true});
writeFileSync(reportPath,JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report,null,2));
