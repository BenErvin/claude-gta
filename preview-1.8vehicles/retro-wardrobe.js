// Original coastal pedestrian wardrobe. No extracted game meshes or textures.
export const WARDROBE=[
 ['Harbor local','#437e91','#303c49','#bd8c6b','#352a22','leaf'],
 ['Cafe staff','#eee0bf','#574c41','#82583f','#231e1c','solid'],
 ['Weekend tourist','#d6a16a','#657c7e','#e0b89a','#594232','stripe'],
 ['Office commuter','#637b94','#343741','#ba8c73','#483c30','collar'],
 ['Market vendor','#934c54','#b8a785','#a77554','#292522','check'],
 ['Promenade visitor','#ded2b5','#4a616a','#d9aa86','#75543e','stripe'],
 ['Bookshop regular','#667a55','#92837a','#93664e','#292521','solid'],
 ['Hotel attendant','#e9e5d7','#3b515c','#c39274','#3e3028','collar'],
 ['Art student','#b9778b','#535869','#e1b79c','#69412b','check'],
 ['Gardener','#7c9272','#777a50','#a57351','#342822','solid'],
 ['Retiree','#b5b6c9','#a99a7b','#d2ad91','#b4b0a5','stripe'],
 ['Cycling visitor','#c38c45','#454f55','#875c48','#251f1c','solid'],
 ['Music fan','#534a65','#566f80','#d4a384','#493628','leaf'],
 ['Designer','#8e9c9b','#594b53','#bc9073','#3c2f29','collar'],
 ['Coastal visitor','#c9a7aa','#717d72','#96674f','#322824','check'],
 ['Shop customer','#d1b96e','#566274','#e0b699','#7a5434','leaf']
];
export function rigSpec(style=0){
 const i=((style%WARDROBE.length)+WARDROBE.length)%WARDROBE.length;
 const height=[1,.97,1.035,1.01,.98,1.025][i%6],width=[1,.93,1.09,.98,1.12,.94][i%6];
 return {style:i,height,width,name:WARDROBE[i][0]};
}
