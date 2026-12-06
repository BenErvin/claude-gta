// Navigation over shared mapped centerline nodes; not certified for real-world travel.
export function makeRoadGraph(segments){
 const nodes=new Map(),edges=new Map(),key=p=>p[0].toFixed(2)+','+p[1].toFixed(2);
 for(const s of segments){
  if(![...s.a,...s.b,s.len].every(Number.isFinite)||s.len<=0)continue;
  const a=key(s.a),b=key(s.b);if(a===b)continue;
  nodes.set(a,s.a);nodes.set(b,s.b);
  if(!edges.has(a))edges.set(a,new Map());if(!edges.has(b))edges.set(b,new Map());
  edges.get(a).set(b,s.len);edges.get(b).set(a,s.len);
 }
 function nearest(p){let best=null,d=Infinity;for(const [k,v] of nodes){const q=Math.hypot(p.x-v[0],p.z-v[1]);if(q<d){best=k;d=q;}}return d<=100?best:null;}
 function route(from,to){
  const start=nearest(from),end=nearest(to);if(start===null||end===null)return null;
  const dist=new Map([[start,0]]),prev=new Map(),heap=[];
  function push(k,d){let i=heap.length;heap.push([k,d]);while(i){const p=(i-1)>>1;if(heap[p][1]<=d)break;heap[i]=heap[p];i=p;}heap[i]=[k,d];}
  function pop(){const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;if(heap[j][1]>=last[1])break;heap[i]=heap[j];i=j;}heap[i]=last;}return top;}
  push(start,0);
  while(heap.length){const [u,d]=pop();if(d!==dist.get(u))continue;if(u===end)break;for(const [v,w] of edges.get(u)||[]){const nd=d+w;if(nd<(dist.get(v)??Infinity)){dist.set(v,nd);prev.set(v,u);push(v,nd);}}}
  if(!dist.has(end))return null;const path=[];for(let k=end;k!==undefined;k=prev.get(k))path.push(nodes.get(k));path.reverse();return {points:path,length:dist.get(end)};
 }
 return {route,nodes:nodes.size};
}
