// Original stylized articulated character animation, in meters.
export function gait(phase,amount=1){
 if(!Number.isFinite(phase)||!Number.isFinite(amount))throw Error('Invalid gait');
 amount=Math.max(0,Math.min(1,amount));
 return {bob:Math.sin(phase*2)*.024*amount,hip:[0,1].map(i=>Math.sin(phase+i*Math.PI)*.48*amount),knee:[0,1].map(i=>Math.max(0,Math.cos(phase+i*Math.PI))*.68*amount),arm:[0,1].map(i=>-Math.sin(phase+i*Math.PI)*.4*amount),elbow:[0,1].map(i=>(.12+Math.max(0,-Math.sin(phase+i*Math.PI))*.25)*amount)};
}
export const VEHICLE_PROFILES=[
 {name:'Aster',rings:[[-1.98,.72,.42,.72],[-1.7,.88,.34,.83],[-.83,.88,.32,.85],[.9,.88,.32,.85],[1.74,.83,.33,.81],[1.98,.68,.43,.68]],cabin:[[-.84,.83,.65],[-.48,1.36,.62],[.55,1.36,.62],[1.02,.83,.69]]},
 {name:'Mistral',rings:[[-1.98,.63,.40,.72],[-1.7,.79,.34,.83],[-.8,.78,.32,.85],[.95,.86,.32,.85],[1.74,.83,.33,.81],[1.98,.68,.43,.68]],cabin:[[-.73,.78,.65],[-.31,1.24,.59],[.48,1.24,.59],[1.15,.84,.68]]},
 {name:'Cove',rings:[[-1.98,.83,.43,.72],[-1.7,.96,.34,.83],[-.83,.97,.32,.85],[.9,.97,.32,.85],[1.74,.93,.33,.81],[1.98,.83,.43,.68]],cabin:[[-.78,.96,.68],[-.42,1.48,.68],[1.20,1.48,.68],[1.68,.94,.70]]},
 {name:'Solana',open:true,rings:[[-1.98,.69,.41,.72],[-1.72,.82,.34,.83],[-.84,.82,.32,.85],[.86,.85,.32,.85],[1.74,.81,.33,.81],[1.98,.66,.42,.68]],cabin:[[-.82,.80,.67],[-.42,1.25,.61],[.61,1.25,.61],[1.10,.84,.66]]},
 {name:'Pelican',rings:[[-1.98,.77,.41,.71],[-1.7,.92,.34,.81],[-.8,.92,.32,.83],[.95,.91,.32,.83],[1.74,.90,.33,.80],[1.98,.75,.41,.70]],cabin:[[-.85,.92,.68],[-.57,1.48,.63],[1.11,1.48,.63],[1.55,.92,.68]]}
];
export function vehicleEnvelope(profile){return {length:profile.rings.at(-1)[0]-profile.rings[0][0],width:Math.max(...profile.rings.map(r=>r[3]))*2,height:Math.max(...profile.cabin.map(r=>r[1]))};}
