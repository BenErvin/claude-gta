import * as THREE from 'three';
import {createRetroCharacter} from './retro-human.js';
import {WARDROBE} from './retro-wardrobe.js';
const canvas=document.getElementById('view'),renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x607e86);scene.add(new THREE.HemisphereLight(0xffecd4,0x81929e,1.3));const sun=new THREE.DirectionalLight(0xffe3be,1.55);sun.position.set(-4,7,-6);scene.add(sun);
const camera=new THREE.OrthographicCamera(-5,5,5,-5,.1,40);camera.position.set(0,0,-14);camera.lookAt(0,0,0);
const models=[];
for(let i=0;i<WARDROBE.length;i++){const m=createRetroCharacter(i),col=i%4,row=Math.floor(i/4);m.root.position.set((1.5-col)*2.05,(1.5-row)*2.40-.90,0);scene.add(m.root);models.push(m);
 const c=document.createElement('canvas');c.width=384;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#263c43';ctx.fillRect(0,0,384,64);ctx.font='24px system-ui';ctx.fillStyle='#f4e2c9';ctx.textAlign='center';ctx.fillText(WARDROBE[i][0],192,40);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Sprite(new THREE.SpriteMaterial({map:t}));label.position.set(m.root.position.x,m.root.position.y-.18,-.1);label.scale.set(1.82,.30,1);scene.add(label);
}
let turn=0,posed=false,frames=0;
function draw(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),half=Math.max(5.05,4.3/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();models.forEach((m,i)=>{m.root.rotation.y=turn;m.animate(i*.42,posed?.75:0);});renderer.render(scene,camera);frames++;}
document.getElementById('rotate').onclick=()=>{turn+=Math.PI/2;draw();};document.getElementById('pose').onclick=()=>{posed=!posed;draw();};window.addEventListener('resize',draw);draw();
window.__roster={report:()=>({models:models.length,triangles:models.map(m=>m.triangles),bones:models.map(m=>m.bones),frames,turn,posed})};
document.getElementById('status').textContent='Original painted diffuse atlases · articulated skeletal models · '+models[0].triangles+' triangles per base model';
