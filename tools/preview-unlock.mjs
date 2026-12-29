import assert from 'node:assert/strict';
import {createPreviewUnlock} from '../www/js/preview-unlock.js';
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
let t=10;const now=()=>t;
const make=(hostname='raw.githack.com',native=false)=>createPreviewUnlock({hostname,native,storage,now});
const event=k=>({key:k,code:k==='l'?'KeyL':'Digit'+k});
const enter=(a,s='559255')=>{a.key(event('l'));for(const k of s)a.key(event(k));};
let a=make();assert(!a.active);enter(a,'559254');assert(!a.active);a.key(event('l'));t+=16000;for(const k of '559255')a.key(event(k));assert(!a.active);
enter(a);assert(a.active);assert(make().active);
for(const [host,native] of [['appassets.androidplatform.net',false],['localhost',true],['example.org',false]]){const b=make(host,native);enter(b);assert(!b.active);}
console.log('Preview unlock: exact sequence, wrong code, timeout, session persistence, native/production isolation passed.');
