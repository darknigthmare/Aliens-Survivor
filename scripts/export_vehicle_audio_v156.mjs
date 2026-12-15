import {mkdirSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {VEHICLE_AUDIO_FILES,VEHICLE_AUDIO_RATE,vehiclePcm} from "../prototype/vehicle-audio-v156.mjs";

const root=fileURLToPath(new URL("../",import.meta.url)),tracks=[];
mkdirSync(root+"assets/audio/v156/",{recursive:true});
mkdirSync(root+"docs/art/v156/",{recursive:true});
for(const [id,file] of Object.entries(VEHICLE_AUDIO_FILES)){
  const pcm=vehiclePcm(id),wav=Buffer.alloc(44+pcm.length*2);
  wav.write("RIFF",0);wav.writeUInt32LE(wav.length-8,4);wav.write("WAVEfmt ",8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(VEHICLE_AUDIO_RATE,24);wav.writeUInt32LE(VEHICLE_AUDIO_RATE*2,28);
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write("data",36);wav.writeUInt32LE(pcm.length*2,40);
  let peak=0,sum=0,squares=0;
  for(let i=0;i<pcm.length;i++){
    const quantized=Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767);
    wav.writeInt16LE(quantized,44+i*2);
    const value=quantized/32768;peak=Math.max(peak,Math.abs(value));sum+=value;squares+=value*value;
  }
  const path="assets/audio/v156/"+file;
  writeFileSync(root+path,wav);
  tracks.push({id,path,format:"PCM16_LE",channels:1,rate:VEHICLE_AUDIO_RATE,
    frames:pcm.length,seconds:pcm.length/VEHICLE_AUDIO_RATE,bytes:wav.length,peak,
    rms:Math.sqrt(squares/pcm.length),dc:sum/pcm.length,
    firstSample:wav.readInt16LE(44),lastSample:wav.readInt16LE(wav.length-2),
    loop:id==="apcDrive",loopSeam:id==="apcDrive"?Math.abs(wav.readInt16LE(44)-wav.readInt16LE(wav.length-2))/32768:null,
    sha256:createHash("sha256").update(wav).digest("hex"),status:"ORI_SYNTHESIZED_RUNTIME",filmAudio:false});
}
const report={version:156,recipe:"prototype/vehicle-audio-v156.mjs",
  method:"Deterministic oscillators, colored noise, filtered contact transient. APC equal-power loop overlap; one-shot attack/release envelopes. No borrowed samples.",
  physicalListeningPerformed:false,tracks,totalBytes:tracks.reduce((sum,t)=>sum+t.bytes,0)};
writeFileSync(root+"docs/art/v156/vehicle-audio-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({version:156,totalBytes:report.totalBytes,tracks:tracks.map(({id,seconds,bytes,sha256})=>({id,seconds,bytes,sha256}))}));
