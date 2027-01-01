// USD reference catalog only. Native payment must use Play's returned localized
// price, not these estimates. Production checkout stays closed until a secure
// entitlement backend has been configured and verified.
import {paidClasses,classById} from './classes.js';
export const PRODUCTS=Object.freeze([
 {id:'hero_gems_1000',base:1000,gems:1000,bonus:0,usd:0.99},{id:'hero_gems_2000',base:2000,gems:2200,bonus:10,usd:1.99},
 {id:'hero_gems_5000',base:5000,gems:6000,bonus:20,usd:4.99},{id:'hero_gems_10000',base:10000,gems:13200,bonus:32,usd:9.99},
 {id:'hero_gems_20000',base:20000,gems:28800,bonus:44,usd:19.99},{id:'hero_gems_50000',base:50000,gems:80000,bonus:60,usd:49.99}
].map(Object.freeze));
export const HERO_PRODUCTS=Object.freeze(paidClasses().map(c=>Object.freeze({id:c.premiumSku,classId:c.id,usd:c.price})));
export function previewHeroPurchase(save,id){
 if(!billingTest)return false;const c=classById(id);
 if(c.id!==id||c.mode!=='paid'||save.classOwned.includes(id))return false;
 save.classOwned.push(id);return true;
}
export const SUBSCRIPTION=Object.freeze({id:'hero_no_ads_monthly',basePlan:'monthly',usd:4.99});
export const billingTest=typeof window!=='undefined'&&
 ['http:','https:'].includes(location.protocol)&&location.hostname!=='appassets.androidplatform.net'&&
 !window.HeroAds&&!window.HeroBilling&&new URLSearchParams(location.search).get('testbilling')==='1';
let previewUntil=0;
export const isAdFree=()=>{
 if(billingTest)return previewUntil>Date.now();
 try{return typeof window.HeroBilling?.verifiedAdFreeUntil==='function'&&Number(window.HeroBilling.verifiedAdFreeUntil())>Date.now();}catch{return false;}
};
// Only a deliberately separate browser demo can grant these simulated benefits.
// Real subscription status must come from verified native/backend entitlement.
export function subscribePreview(enabled){
 if(!billingTest)return false;
 previewUntil=enabled?Date.now()+30*86400000:0;
 try{sessionStorage.setItem('hero-billing-preview-until',String(previewUntil));}catch{}
 return true;
}
if(billingTest)try{previewUntil=Math.min(Date.now()+30*86400000,Number(sessionStorage.getItem('hero-billing-preview-until'))||0);}catch{}
export function previewPurchase(save,id){
 if(!billingTest)return false;
 const p=PRODUCTS.find(v=>v.id===id);if(!p)return false;
 save.gems=Math.min(1e9,Math.max(0,Number(save.gems)||0)+p.gems);return true;
}
let catalog={state:'unavailable',products:[]};let notify=()=>{};
export function billingCatalog(){return catalog;}
export function requestCatalog(onUpdate){
 notify=onUpdate||(()=>{});
 if(!window.HeroBilling?.queryCatalog)return;
 catalog={state:'loading',products:[]};
 try{window.HeroBilling.queryCatalog();}catch{catalog={state:'unavailable',products:[]};}
}
if(typeof window!=='undefined')window.__heroBillingCatalog=raw=>{
 if(!window.HeroBilling)return;
 try{
 const v=typeof raw==='string'?JSON.parse(raw):raw;
 const valid=new Set([...PRODUCTS.map(p=>p.id),...HERO_PRODUCTS.map(p=>p.id),SUBSCRIPTION.id]);
 catalog={state:v.state==='ready'?'ready':'unavailable',products:(Array.isArray(v.products)?v.products:[]).filter(p=>valid.has(p.id)&&typeof p.price==='string')};
 notify();
 }catch{}
};

export function nativeCheckoutReady(){
 try{return !!window.HeroBilling?.checkoutEnabled?.();}catch{return false;}
}
export function launchNativePurchase(id){
 if(!nativeCheckoutReady()||!catalog.products.some(p=>p.id===id))return false;
 try{window.HeroBilling.launchPurchase(id);return true;}catch{return false;}
}
