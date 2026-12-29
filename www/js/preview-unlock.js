// Developer preview only, never native purchase entitlements.
// A separate session flag is intentionally excluded from the persistent wallet.
export function createPreviewUnlock({hostname,native=false,storage,now=()=>Date.now()}={}){
  const allowed=!native&&['raw.githack.com','rawcdn.githack.com','localhost','127.0.0.1','::1'].includes(hostname);
  const key='hero-preview-unlock-v1';
  let active=false,started=0,buffer='';
  if(allowed)try{active=storage?.getItem(key)==='1';}catch{}
  return {
    get active(){return active;},
    key(event){
      if(!allowed||event.repeat||event.ctrlKey||event.altKey||event.metaKey||
         ['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName)||event.target?.isContentEditable)return null;
      const t=now();
      if(event.code==='KeyL'){started=t||1;buffer='';return 'armed';}
      if(!started)return null;
      if(t-started>15000){started=0;buffer='';return null;}
      if(event.key===' '||event.code==='Space')return 'collecting';
      if(!/^\d$/.test(event.key)){started=0;buffer='';return null;}
      buffer+=event.key;
      if(!'559255'.startsWith(buffer)){started=0;buffer='';return 'wrong';}
      if(buffer==='559255'){
        active=true;started=0;buffer='';
        try{storage?.setItem(key,'1');}catch{}
        return 'unlocked';
      }
      return 'collecting';
    },
  };
}
