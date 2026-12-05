// Reports browser frame intervals and CPU submission time, not GPU VRAM or GPU execution time.
export function createProfiler(capacity=1800){
 if(!Number.isInteger(capacity)||capacity<10)throw Error('Invalid profiler capacity');
 const samples=new Float64Array(capacity),cpu=new Float64Array(capacity);let count=0,next=0,last=null,spikes=0,peak=0;
 function record(timestamp,submission,active=true){
  if(!Number.isFinite(timestamp)||!Number.isFinite(submission)||submission<0)throw Error('Invalid frame sample');
  if(!active){last=null;return;}
  if(last!==null&&timestamp>last){const d=timestamp-last;samples[next]=d;cpu[next]=submission;next=(next+1)%capacity;count=Math.min(capacity,count+1);if(d>25)spikes++;peak=Math.max(peak,d);}
  last=timestamp;
 }
 function summary(){const a=Array.from(samples.slice(0,count)).sort((x,y)=>x-y),b=Array.from(cpu.slice(0,count)).sort((x,y)=>x-y),mean=a.reduce((s,x)=>s+x,0)/(count||1);const q=(list,p)=>list.length?list[Math.min(list.length-1,Math.ceil(p*list.length)-1)]:0;
  return {samples:count,meanMs:mean,p95Ms:q(a,.95),p99Ms:q(a,.99),maxWindowMs:a.at(-1)||0,cpuSubmissionP95Ms:q(b,.95),estimatedFps:mean?1000/mean:0,spikesOver25Ms:spikes,peakMs:peak};
 }
 function reset(){count=next=spikes=peak=0;last=null;}
 return {record,summary,reset};
}
