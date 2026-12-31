// Natural projectiles authored from the corresponding creature's sculpt palette.
// [form, main, secondary, highlight]; color changes follow the boss cycle.
import * as T from '../lib/three.module.js';
import {cycleHues} from './bosses.js';
import {creaturePalette} from './creatures.js';
const themeCache=new Map();
export const ENEMY_PROJECTILES=Object.freeze({
  2:['spines',0x087e8b,0xffbc21,0xffe463], // puffer, gold spines
  5:['bubble',0x087e8b,0x38b956,0xffbc21],
  8:['pearl',0xfff3db,0xff658e,0xff93bf],
  9:['bubble',0x433584,0x087e8b,0xffe463],
  11:['spore',0x9c4435,0xe78043,0xfff3db],
  13:['shell',0xe78043,0x5be9c4,0xffbc21],
  17:['seed',0x9c4435,0x38b956,0xa0e545],
  18:['seed',0x38b956,0xa0e545,0x5be9c4],
  20:['cactus',0x38b956,0x087e8b,0xfff3db],
  23:['scarab',0xffbc21,0xe78043,0xffe463],
  26:['venom',0x087e8b,0x38b956,0xffbc21],
  29:['vortex',0x433584,0xb47bfc,0xffbc21],
  33:['pebble',0x443456,0xe78043,0xffbc21],
  35:['snow',0xffffff,0xb3faff,0x49bafe],
  37:['feather',0xb8caeb,0xb3faff,0xfff3db],
  41:['magma',0x443456,0xff580e,0xffbc21],
  46:['coal',0x443456,0xff580e,0xffbc21],
  47:['magma',0xff580e,0xf43832,0xffbc21],
  48:['feather',0xff580e,0xf43832,0xffe463],
  53:['vortex',0xb47bfc,0x433584,0xffe463],
  55:['ring',0xb3faff,0x49bafe,0xffe463],
  56:['ember',0xff580e,0xf43832,0xffe463],
  59:['star',0xffbc21,0xff580e,0xffe463],
  60:['pebble',0x4b6178,0x758b9e,0xd2a854],
  61:['bubble',0x194b75,0x589eb0,0xffe463],
  62:['coral',0xfa7275,0xef566f,0xfff3db],
  63:['pebble',0x68778a,0x9ea7ad,0xffbc21],
  64:['shell',0x087e8b,0xffbc21,0xfff3db],
  65:['snow',0xb3faff,0x92c6dc,0xfff3db],
  66:['venom',0x087e8b,0x38b956,0xffbc21],
  67:['spines',0xe78043,0x9c4435,0xffe463],
  68:['magma',0x443456,0xff580e,0xffbc21],
  69:['cog',0x9c4435,0xffbc21,0xffe463],
  70:['vortex',0x433584,0xb47bfc,0xff658e],
  71:['spark',0x376ac7,0x49bafe,0xffe463],
  72:['wisp',0x5ac9ba,0x378c99,0xb0fce1],
  73:['pebble',0x38465b,0x616c7d,0xf43832],
  74:['star',0x372f72,0x8260c8,0xffe463],
  79:['shard',0x624da3,0xc9a5ff,0x9ceaff],
  80:['honey',0xf5b637,0x89511c,0xffd569],
  81:['twig',0x8b5236,0x43aa63,0x97e778],
  82:['bamboo',0x67a64a,0x3b7f46,0xd1d875],
  83:['spines',0xc97532,0xd89943,0xffcf72],
  84:['shard',0x203e6b,0x4d9ed6,0xb3faff],
  85:['snow',0x6789a8,0x92c6dc,0xd2f3fa],
  86:['shard',0x5da5c5,0x86d3ec,0xb3faff],
  87:['feather',0xe45b28,0xff580e,0xffe463],
});
export function enemyProjectileTheme(species,cycle=0){
 const phase=(Math.abs(Math.floor(cycle))||0)%cycleHues.length,key=species+':'+phase;
 if(themeCache.has(key))return themeCache.get(key);
 const [form,body,accent,light]=ENEMY_PROJECTILES[species]||['pebble',0x807397,0x443456,0xfff3db];
 const hue=cycleHues[phase]||0,palette=creaturePalette(species);
 // Match authored intent against the actual mesh material colors, avoiding
 // approximated palettes and palette drift when the creature model changes.
 const rgb=c=>[(c>>16)&255,(c>>8)&255,c&255];
 const nearest=(c,exclude=[])=>{
   const ref=rgb(c);let best=c,score=Infinity;
   for(const x of palette){if(exclude.includes(x))continue;const p=rgb(x),d=ref.reduce((n,v,i)=>n+(v-p[i])**2,0);if(d<score){score=d;best=x;}}
   return best;
 };
 const base=nearest(body),trim=nearest(accent,[base]),highlight=nearest(light,[base,trim]);
 const shade=c=>hue?new T.Color(c).offsetHSL(hue,.04,.015).getHex():c;
 const result=Object.freeze({form,body:shade(base),accent:shade(trim),light:shade(highlight)});
 themeCache.set(key,result);return result;
}
export const enemyProjectileColor=(species,cycle)=>enemyProjectileTheme(species,cycle).light;
