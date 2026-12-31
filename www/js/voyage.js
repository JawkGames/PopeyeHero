// One persistent stage number, independent of display or 3D coordinates.
// Every five islands form a native biome, every thirty biomes a voyage.
export const BIOME_COUNT=30,ISLANDS_PER_BIOME=5,STAGES_PER_VOYAGE=150;
const row=(title,kind,boss,pool,landmark,alternate=null)=>Object.freeze({title,kind,boss,pool:Object.freeze(pool),landmark,alternate});
export const BIOMES=Object.freeze([
 row('Çapa Koyu','shore',60,[0,2,4,6,3,78,7,9,1],'fener'),
 row('Mercan İskelesi','reef',62,[8,2,0,1,6,9,3,7,78],'mercan'),
 row('Korsan Sığınağı','shore',5,[78,9,7,4,0,3,1,2,6],'gemi',63),
 row('Muz Adası','tropic',64,[6,4,2,78,0,3,1,8,9],'palmiye'),
 row('Yelken Burnu','shore',61,[4,9,7,2,6,3,78,1,0],'yelken'),
 row('Mantar Korusu','woods',11,[16,13,12,15,10,14,18,19,76],'mantar'),
 row('Bal Bahçesi','woods',80,[76,18,12,14,15,16,13,10,19],'kovan'),
 row('Nilüfer Gölü','wetland',81,[10,13,12,18,14,15,19,16,76],'nilüfer'),
 row('Kızıl Yaprak','woods',17,[15,13,12,16,10,76,14,18,19],'kızılçam'),
 row('Bambu Geçidi','bamboo',82,[76,18,13,12,15,16,19,10,14],'bambu'),
 row('Güneş Piramidi','desert',23,[75,20,21,25,22,24,26,27,28],'piramit',59),
 row('Kaktüs Vadisi','desert',67,[20,28,21,75,24,27,26,22,25],'kaktüs'),
 row('Baharat Pazarı','desert',83,[75,26,24,25,20,28,27,22,21],'pazar'),
 row('Kehribar Harabeleri','desert',66,[26,20,21,75,27,25,28,22,24],'harabe'),
 row('Lokum Vahası','oasis',29,[24,20,28,75,21,26,25,27,22],'vaha'),
 row('Çam Tepesi','snow',35,[30,33,77,31,36,38,39,34,37],'çam'),
 row('Penguen Koyu','ice',84,[30,33,32,36,77,31,38,39,34],'buzdağı'),
 row('Kuzey Işıkları','snow',85,[38,37,77,33,31,30,36,39,32],'aurora'),
 row('Buz Sarayı','ice',65,[39,33,32,31,38,77,30,36,34],'buzsaray'),
 row('Şeker Karı','snow',86,[36,33,77,30,34,31,39,37,38],'kar'),
 row('Köz Tapınağı','lava',41,[40,48,44,42,45,46,43,49],'tapınak'),
 row('Yakut Madeni','lava',73,[49,46,44,45,42,40,48,43],'maden'),
 row('Ejder Kayası','lava',47,[43,48,44,40,45,46,42,49],'ejder'),
 row('Buhar Çarkı','lava',68,[42,46,45,44,40,48,43,49],'çark'),
 row('Yanardağ Ağzı','lava',87,[44,48,40,42,49,45,46,43],'krater'),
 row('Pamuk Bulutlar','sky',53,[55,52,56,79,54,50,51,57,58],'bulut'),
 row('Gezegen Bahçesi','crystal',69,[57,56,79,50,51,52,54,55,58],'gezegen',72),
 row('Ay Terası','sky',70,[50,56,79,54,55,57,52,51,58],'ay'),
 row('Kristal Ufuk','crystal',71,[79,56,50,51,52,55,54,57,58],'kristal'),
 row('Yıldız Kapısı','crystal',74,[58,56,79,57,50,51,54,55,52],'yıldız'),
]);
export const safeStage=n=>Math.max(1,Math.min(Number.MAX_SAFE_INTEGER-1,Math.floor(+n)||1));
export const groupFor=n=>Math.floor((safeStage(n)-1)/5);
// Visit a different environment family at every five-stage boundary.
// Keep physical scene/roster IDs stable (also for old saved encounters).
export const VOYAGE_ORDER=Object.freeze(Array.from({length:BIOME_COUNT},(_,i)=>(i%6)*5+Math.floor(i/6)));
export const biomeFor=n=>VOYAGE_ORDER[groupFor(n)%BIOME_COUNT];
export const progressionRegion=n=>Math.floor((groupFor(n)%BIOME_COUNT)/5);
export const cycleFor=n=>Math.floor(groupFor(n)/BIOME_COUNT);
export const stopFor=n=>(safeStage(n)-1)%5;
export const isBossStage=n=>stopFor(n)===4;
export const groupStage=(group,stop=0)=>safeStage(Math.max(0,Math.floor(group))*5+1+Math.max(0,Math.min(4,Math.floor(stop))));
export const stageRoster=n=>BIOMES[biomeFor(n)].pool.slice(0,Math.min(6,3+stopFor(n)));
export const voyageBoss=n=>{if(!isBossStage(n))return null;const b=BIOMES[biomeFor(n)];return b.alternate&&cycleFor(n)%2?b.alternate:b.boss;};
export const stageDifficulty=n=>{n=safeStage(n);return 1+.055*Math.min(149,n-1)+1.8*Math.log1p(Math.max(0,n-150)/30);};
export const stageSpeed=n=>1+Math.min(1.26,(safeStage(n)-1)/149+0.10*Math.log1p(Math.max(0,safeStage(n)-150)/150));
export const nextStage=cleared=>safeStage((Math.max(0,Math.floor(+cleared)||0))+1);
export const stopName=n=>['Sahil','Kıyı karakolu','Geçit','İç liman','Kaptan kalesi'][stopFor(n)];
export const mapStops=Object.freeze([
 {x:-6.8,z:10.6,r:3.1,dx:-3.12,dz:10.2},
 {x:6.8,z:6.1,r:3.3,dx:3.00,dz:6.6},
 {x:-6.8,z:.8,r:3.4,dx:-2.88,dz:1.4},
 {x:6.8,z:-4.5,r:3.5,dx:2.78,dz:-3.9},
 {x:-1.5,z:-12.2,r:4.9,dx:-.9,dz:-6.72}
].map(Object.freeze));
