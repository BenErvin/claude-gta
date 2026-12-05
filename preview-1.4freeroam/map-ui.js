import {makeRoadGraph} from './navigation.js';
export function createMapUI(map,segments,points,getPosition,onPause,onResume){
 const dialog=document.getElementById('world-map'),canvas=document.getElementById('map-canvas'),mini=document.getElementById('mini-map'),select=document.getElementById('route-target'),status=document.getElementById('route-status');
 const graph=makeRoadGraph(segments),b=map.extent;
 const base=document.createElement('canvas');base.width=base.height=1200;
 const ctx=base.getContext('2d'),scale=Math.min(1160/(b.maxX-b.minX),1160/(b.maxZ-b.minZ));
 const center={x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2},bx=x=>600+(x-center.x)*scale,bz=z=>600+(z-center.z)*scale;
 ctx.fillStyle='#17343c';ctx.fillRect(0,0,1200,1200);ctx.fillStyle='#566661';ctx.fillRect(bx(b.minX),bz(b.minZ),(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);
 function path(f){ctx.beginPath();f.points.forEach(([x,z],i)=>i?ctx.lineTo(bx(x),bz(z)):ctx.moveTo(bx(x),bz(z)));}
 for(const f of map.features){if(!['water','park','beach','building'].includes(f.type))continue;path(f);ctx.closePath();ctx.fillStyle={water:'#386f86',park:'#597e59',beach:'#c9b48b',building:'#8b9694'}[f.type];ctx.fill();}
 for(const f of map.features){if(f.type!=='road')continue;path(f);ctx.strokeStyle=f.bridge||f.tunnel||f.layer?'#b28d52':['footway','path','steps'].includes(f.class)?'#a7b9ad':'#e3e4d7';ctx.lineWidth=Math.max(.65,f.width*scale);ctx.stroke();}
 let zoom=1,panX=0,panY=0,route=null,drag=null,last=0;
 for(const p of points){const o=document.createElement('option');o.value=p.id;o.textContent=p.label;select.append(o);}
 function mark(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
 function draw(){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,s=Math.min(w,h)/1200*zoom,ox=w/2-600*s+panX,oy=h/2-600*s+panY;
  const px=x=>ox+bx(x)*s,pz=z=>oy+bz(z)*s;
  c.fillStyle='#14282e';c.fillRect(0,0,w,h);c.drawImage(base,ox,oy,1200*s,1200*s);
  if(route){c.beginPath();route.points.forEach(([x,z],i)=>i?c.lineTo(px(x),pz(z)):c.moveTo(px(x),pz(z)));c.strokeStyle='#ffe099';c.lineWidth=4;c.lineJoin='round';c.stroke();}
  for(const p of points){mark(c,px(p.x),pz(p.z),4,'#9df4de');}
  const p=getPosition();mark(c,px(p.x),pz(p.z),6,'#fff4cf');mark(c,px(p.x),pz(p.z),3,'#1679a1');
 }
 function routeTo(){const target=points.find(p=>p.id===select.value);route=target?graph.route(getPosition(),target):null;status.textContent=target?(route?Math.round(route.length)+' m along connected mapped centerlines (approximate)':'No connected mapped route from this position.'):'Choose a fictional activity or shop.';draw();}
 function open(){if(dialog.open)return;onPause();dialog.showModal();routeTo();}
 function close(){if(!dialog.open)return;dialog.close();}
 dialog.addEventListener('close',()=>{drag=null;onResume();});
 document.getElementById('map-open').onclick=open;document.getElementById('map-close').onclick=close;
 document.getElementById('map-reset').onclick=()=>{zoom=1;panX=panY=0;draw();};
 select.onchange=routeTo;
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.5,Math.min(8,zoom*Math.exp(-e.deltaY*.001)));draw();},{passive:false});
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
 canvas.onpointermove=e=>{if(!drag)return;const r=canvas.getBoundingClientRect();panX+=(e.clientX-drag[0])*canvas.width/r.width;panY+=(e.clientY-drag[1])*canvas.height/r.height;drag=[e.clientX,e.clientY];draw();};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
 function update(now){
  if(now-last<180)return;last=now;
  const c=mini.getContext('2d'),p=getPosition(),s=mini.width/(240*scale),x=bx(p.x),z=bz(p.z);
  c.fillStyle='#14282e';c.fillRect(0,0,mini.width,mini.height);c.drawImage(base,mini.width/2-x*s,mini.height/2-z*s,1200*s,1200*s);
  for(const q of points)mark(c,mini.width/2+(bx(q.x)-x)*s,mini.height/2+(bz(q.z)-z)*s,3,'#9df4de');
  mark(c,mini.width/2,mini.height/2,5,'#fff4cf');
 }
 return {open,close,isOpen:()=>dialog.open,update,routeTo,stats:()=>({nodes:graph.nodes,route:route?{length:route.length,points:route.points.length}:null,zoom,panX,panY})};
}
