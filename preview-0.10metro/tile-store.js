// Bounded tile cache; asynchronous requests may finish out of order.
export function createTileStore(index,load,{maxCache=64,radius=3}={}){
 if(!Number.isInteger(radius)||radius<0||maxCache<(2*radius+1)**2)throw Error('Cache too small for active tiles');
 const cache=new Map(),pending=new Map();
 let active=new Set(),generation=0,loads=0;
 function touch(k,v){cache.delete(k);cache.set(k,v);}
 function trim(){for(const k of cache.keys()){if(cache.size<=maxCache)break;if(!active.has(k))cache.delete(k);}}
 async function get(k){
  if(cache.has(k)){const v=cache.get(k);touch(k,v);return v;}
  if(pending.has(k))return pending.get(k);
  const promise=Promise.resolve().then(()=>load(index.tiles[k].file)).then(v=>{
   if(v.schema!==1||v.key!==k||!Array.isArray(v.features)||v.features.length!==index.tiles[k].features)throw Error('Invalid tile '+k);
   loads++;touch(k,v.features);trim();return v.features;
  }).finally(()=>pending.delete(k));
  pending.set(k,promise);return promise;
 }
 async function update(x,z){
  const gx=Math.floor(x/index.tileSize),gz=Math.floor(z/index.tileSize),seq=++generation;
  const keys=[];
  for(let a=gx-radius;a<=gx+radius;a++)for(let b=gz-radius;b<=gz+radius;b++)if(Object.hasOwn(index.tiles,a+','+b))keys.push(a+','+b);
  active=new Set(keys);trim();
  const tiles=await Promise.all(keys.map(get));
  if(seq!==generation)return null;
  const features=new Map();for(const list of tiles)for(const f of list)features.set(f.id,f);
  trim();return {keys,features:[...features.values()],center:{x,z}};
 }
 return {update,stats:()=>({cached:cache.size,pending:pending.size,active:active.size,loads,maxCache,radius})};
}
