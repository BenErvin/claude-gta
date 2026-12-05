// Fictional shop economy: integer credits and bounded stock; no real payments.
export const CATALOG=[
 {id:'coffee',name:'Early Tide',brand:0,theme:'coffee',items:[{id:'espresso',name:'Espresso',price:4},{id:'pastry',name:'Butter pastry',price:6}]},
 {id:'books',name:'Meridian',brand:2,theme:'books',items:[{id:'notebook',name:'Pocket notebook',price:8},{id:'guide',name:'Coastal sketchbook',price:12}]},
 {id:'market',name:'Gulfside',brand:3,theme:'market',items:[{id:'orange',name:'Orange',price:3},{id:'juice',name:'Fresh juice',price:7}]}
];
export function createShops(sites,initial=100){
 if(!Number.isSafeInteger(initial)||initial<0)throw Error('Invalid starting balance');
 const stores=CATALOG.filter(s=>sites.some(p=>p.id===s.id)).map(s=>({...s,site:{...sites.find(p=>p.id===s.id)},items:s.items.map(p=>({...p}))}));
 const stock=new Map(stores.flatMap(s=>s.items.map(i=>[s.id+'/'+i.id,8])));
 const inventory={};let balance=initial,active=null,purchases=0;
 function open(id,p){const s=stores.find(s=>s.id===id);if(!s||!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.hypot(p.x-s.site.x,p.z-s.site.z)>2.5)return false;active=id;return true;}
 function close(){active=null;}
 function buy(id){const s=stores.find(s=>s.id===active),i=s?.items.find(i=>i.id===id);if(!i)return {ok:false,reason:'Select an item'};
  const key=s.id+'/'+i.id;if(stock.get(key)<=0)return {ok:false,reason:'Sold out'};
  if(balance<i.price)return {ok:false,reason:'Not enough credits'};
  balance-=i.price;stock.set(key,stock.get(key)-1);inventory[id]=(inventory[id]||0)+1;purchases++;return {ok:true,name:i.name};
 }
 function state(){return {balance,active,purchases,inventory:{...inventory},stores:stores.map(s=>({...s,site:{...s.site},items:s.items.map(i=>({...i,stock:stock.get(s.id+'/'+i.id)}))}))};}
 function credit(amount){if(!Number.isSafeInteger(amount)||amount<0||!Number.isSafeInteger(balance+amount))throw Error('Invalid credit');balance+=amount;}
 return {open,close,buy,state,credit};
}
export function findShopSites(signs,segments,valid){
 const sites=[];
 for(const store of CATALOG){
  let found=null;
  for(const s of signs.filter(s=>s.brand===store.brand)){
   let best=null;
   for(const r of segments){
    const dx=r.b[0]-r.a[0],dz=r.b[1]-r.a[1],l2=dx*dx+dz*dz;
    if(l2<=0)continue;
    const t=Math.max(0,Math.min(1,((s.x-r.a[0])*dx+(s.z-r.a[1])*dz)/l2));
    const x=r.a[0]+t*dx,z=r.a[1]+t*dz,d=Math.hypot(x-s.x,z-s.z);
    if(d>24||d<1||best&&d>=best.distance||sites.some(p=>Math.hypot(x-p.x,z-p.z)<4)||!valid(x,z))continue;
    best={id:store.id,x,z,distance:d,signId:s.id,yaw:Math.atan2(-(s.x-x),-(s.z-z))};
   }
   if(best){found=best;break;}
  }
  if(found)sites.push(found);
 }
 return sites;
}
