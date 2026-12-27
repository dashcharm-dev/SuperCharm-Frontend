import { num, rowTechniques } from './dsc';
import { evalFilter } from './harmonicControls';
import { applyAmplitudeEnvelope, applyEcho, evalTechniqueCurve } from './exportChain';
import { AUDIO_RATE, decodeGlobalAudio } from './globalAudio';
import { DEFAULT_BEAT_CONFIG } from './defaultBeatConfig';

type Raw = Record<string,unknown>;
const records = (items:unknown):Raw[] => Array.isArray(items) ?
  items.filter(x=>x && typeof x === 'object' && !Array.isArray(x)) : [];
const presets = new Map([
  ['默认乐器_吉他',512], ['默认乐器_钢琴',570], ['默认乐器_鼓',574], ['默认乐器_沙锤',568],
]);

interface Hit {
  note:Raw;
  start:number;
  end:number;
  samplesPerBeat:number;
  transpose:number;
  melody:number;
  drums:number;
}
export function scheduleBeats(raw:unknown, config:Raw, length:number):Hit[] {
  const rows = records(raw).filter(row=>!row.跟随上一行一起播放);
  const patterns = new Map(records(config.打节拍).map(p=>[p.名称,p]));
  const fallback = records(config.打节拍)[0];
  const spans = rows.map(row=>records(row.音符).reduce((v,n)=>v+Math.max(0,num(n.时长)),0));
  const phrase = rows.map(row=>!!(row.自动谱曲 as Raw)?.自然段开始);
  const restart = rows.map((row,i)=>{
    if (!i || row.打节拍衔接==='重新开始') return true;
    if (row.打节拍衔接==='继续上一行') return false;
    return phrase[i] || row.打节拍配置名称!==rows[i-1].打节拍配置名称 ||
      !!row.纯音乐!==!!rows[i-1].纯音乐;
  });
  const starts=[0];
  const rates = rows.map(row=>AUDIO_RATE*60/(num(row.每分钟拍数)>0 ? num(row.每分钟拍数):120));
  spans.forEach((span,i)=>starts.push(starts[i]+Math.round(span*rates[i])));
  const phraseLengths:number[]=[];
  const ends:number[]=[];
  for(let i=rows.length-1;i>=0;i--){
    ends[i]=i===rows.length-1 ? length : restart[i+1] ? starts[i+1] : ends[i+1];
    phraseLengths[i]=spans[i]+(phrase[i+1]?0:(phraseLengths[i+1]??0));
  }
  const hits:Hit[]=[];
  let elapsed=0;
  for(let i=0;i<rows.length && starts[i]<length;i++){
    const row=rows[i], pattern=patterns.get(row.打节拍配置名称) ?? fallback;
    if(restart[i])elapsed=0;
    const before=elapsed;
    elapsed+=spans[i];
    if(!pattern || !spans[i])continue;
    const intro=Math.max(0,num(pattern.开始长度)), cycle=num(pattern.周期长度);
    const samplesPerBeat=rates[i];
    const add=(notes:Raw[], origin:number, transpose:number)=>{
      for(const note of notes){
        const start=origin+Math.round(num(note.开始时间)*samplesPerBeat);
        const end=Math.min(length,ends[i],start+Math.round(num(note.持续时间)*samplesPerBeat));
        if(start<0 || start>=end)continue;
        hits.push({note,start,end,samplesPerBeat,transpose,
          melody:num(row.打节拍旋律音量,.5),drums:num(row.打节拍鼓音量,.5)});
      }
    };
    if(restart[i])add(records(pattern.开始),starts[i],0);
    if(!(cycle>0) || cycle*samplesPerBeat<1)continue;
    const notes=records(pattern.音符数组);
    if(!notes.length)continue;
    let count=num(pattern.周期音高循环周期数,1);
    if(pattern.周期音高循环方式==='自然段') count=Math.round((phraseLengths[i]-intro)/cycle);
    if(pattern.周期音高循环方式==='句子') count=Math.round((spans[i]-(restart[i]?intro:0))/cycle);
    const curve=pattern.周期音高 as Raw;
    const first=(before-intro)/cycle;
    const limit=(elapsed-intro)/cycle;
    for(let n=Math.max(0,Math.ceil(first));n<limit;n++){
      const origin=starts[i]+Math.round((n-first)*cycle*samplesPerBeat);
      if(origin>=length || !Number.isSafeInteger(n))break;
      let offset=0;
      if(curve && records(curve.控制点数组).length){
        const position=count>1 ? (n%count+.5)/count : 0;
        const normalized=evalFilter(curve,position);
        const low=num(curve.最小值y,-24), high=num(curve.最大值y,24);
        offset=Math.round(low+(high-low)*(normalized+1)/2);
      }
      add(notes,origin,offset);
    }
  }
  return hits;
}

const defaults = new Map<string,Promise<Float32Array>>();
async function instrumentData(instrument:Raw) {
  const name=String(instrument.名称);
  if(instrument.原始数据) return (await decodeGlobalAudio(instrument))?.samples;
  const id=presets.get(name);
  if(!id)return;
  if(!defaults.has(name)){
    const pending=fetch('/_510/_'+id+'.mp3').then(async response=>{
      if(!response.ok)throw new Error(name+' HTTP '+response.status);
      const ctx=new OfflineAudioContext(1,1,AUDIO_RATE);
      return (await ctx.decodeAudioData(await response.arrayBuffer())).getChannelData(0);
    }).catch(error=>{defaults.delete(name);throw error;});
    defaults.set(name,pending);
  }
  return defaults.get(name);
}

export async function renderBeats(raw:unknown, config:Raw, length:number) {
  const hits=scheduleBeats(raw,config,length);
  if(!hits.length)return;
  const instruments=new Map<string,{data:Raw; pitched:boolean}>();
  for(const bank of [DEFAULT_BEAT_CONFIG,config]){
    for(const key of ['旋律乐器','鼓乐器'] as const){
      for(const data of records(bank[key]))instruments.set(String(data.名称),{data,pitched:key==='旋律乐器'});
    }
  }
  const names=new Set(hits.map(h=>String(h.note.乐器名称)));
  const samples=new Map<string,Float32Array>();
  await Promise.all([...names].map(async name=>{
    const item=instruments.get(name);
    const pcm=item && await instrumentData(item.data);
    if(!pcm?.length)throw new Error('Missing beat sample · '+name);
    samples.set(name,pcm);
  }));
  const mix=new Float64Array(length);
  for(const hit of hits){
    const {note,start,end,transpose,samplesPerBeat}=hit;
    const name=String(note.乐器名称);
    const {pitched,data}=instruments.get(name)!;
    const pcm=samples.get(name)!;
    const gain=num(note.力度,1)*(pitched?hit.melody:hit.drums);
    if(!gain)continue;
    const step=pitched?2**((num(note.音高,60)+transpose-num(data.原始音高,60))/12):1;
    const tech=rowTechniques(0,{技巧:note.技巧数组},samplesPerBeat/AUDIO_RATE);
    const pitch=tech.filter(t=>t.type==='frequency');
    const duration=Math.round(num(note.持续时间)*samplesPerBeat);
    const fade= Math.min(duration,AUDIO_RATE/10);
    const short=duration*step<=pcm.length;
    const buffer=new Float64Array(end-start);
    for(let j=0,pos=0;j<buffer.length && Math.round(pos)<pcm.length;j++){
      const left=Math.floor(pos);
      const value=pcm[left]+((pcm[left+1]??pcm[left])-pcm[left])*(pos-left);
      const remaining=duration-j;
      const envelope=short && remaining<=fade ? (1-Math.cos(Math.PI*remaining/(fade+1)))/2:1;
      buffer[j]=value*envelope;
      let delta=0;
      for(const t of pitch)delta+=(t.increase?1:-1)*evalTechniqueCurve(t,j/AUDIO_RATE);
      pos+=step*2**(delta/12);
    }
    const output=tech.length ? applyEcho(applyAmplitudeEnvelope(buffer,tech,AUDIO_RATE),tech,AUDIO_RATE) : buffer;
    for(let j=0;j<output.length;j++)mix[start+j]+=output[j]*gain;
  }
  return mix;
}
