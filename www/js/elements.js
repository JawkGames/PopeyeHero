// Ordered bitmask shared by simulation and 3D renderers.
// 4 single elements + 6 pairs + 4 triples + 1 four-element fusion.
export const ELEMENTS=['firebrand','frostbite','stormshot','venom'];
export const ELEMENT_COLORS=[0xff541d,0x62e9ff,0xffdf36,0x72e63b];
export const elementMask=names=>names.reduce((m,k)=>ELEMENTS.includes(k)?m|(1<<ELEMENTS.indexOf(k)):m,0)&15;
export const activeElements=ranks=>ELEMENTS.filter(k=>ranks[k]>0);
export const fusionElements=mask=>ELEMENTS.filter((k,i)=>mask&(1<<i));
