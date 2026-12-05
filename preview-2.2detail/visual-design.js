// Deterministic original architectural detail and short fictional exploration activity.
export function facadePanels(f){
 if(f.type!=='building'||f.height<2.7)return [];
 const p=f.points;
 let area=0;for(let i=1;i<p.length;i++)area+=p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1];
 if(Math.abs(area)<.001)return [];
 const sign=Math.sign(area),floors=Math.min(16,Math.floor(f.height/3.1)),out=[];
 if(!floors)return out;
 for(let i=1;i<p.length;i++){
  const [ax,az]=p[i-1],[bx,bz]=p[i],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
  if(l<3.2)continue;
  const nx=sign*dz/l,nz=-sign*dx/l,cols=Math.min(10,Math.floor(l/3));
  for(let row=0;row<floors;row++)for(let col=0;col<cols;col++){
   const t=(col+.5)/cols,y=(row+.5)*f.height/floors;
   out.push({x:ax+dx*t+nx*.035,z:az+dz*t+nz*.035,y,yaw:Math.atan2(nx,nz),w:Math.min(1.75,l/cols*.55),h:Math.min(1.65,f.height/floors*.58),lit:(i*7+col*3+row*5+Number(f.id.split('/').at(-1)))%11<3});
  }
 }
 // Bound GPU work on exceptionally large or complex footprints.
 return out.length>192?out.filter((_,i)=>i%Math.ceil(out.length/192)===0):out;
}
export function makeTour(spawn,valid){
 const dx=-Math.sin(spawn.yaw),dz=-Math.cos(spawn.yaw),points=[-6,0,6].map((n,i)=>({x:spawn.x+dx*n,z:spawn.z+dz*n,label:['Coastal welcome','Neighborhood landmark','Promenade finish'][i]}));
 if(!points.every(p=>valid(p.x,p.z)))throw Error('Tour markers need supported geometry');
 let next=0,active=false,finished=false;
 return {start(){next=0;active=true;finished=false;},update(p){if(!active||finished)return false;const m=points[next];if(Math.hypot(p.x-m.x,p.z-m.z)>1.1)return false;next++;if(next===points.length){finished=true;active=false;}return true;},state(){return {next,active,finished,total:points.length,reward:finished?100:0,marker:active?{...points[next]}:null};},points:points.map(p=>({...p}))};
}
