// A dedicated final island per biome; earlier unique bosses are retained.
// The first eight encounters mix legacy and new captains; nothing is removed.
import { voyageBoss,cycleFor } from './voyage.js';
// Single balance source for all 33 captains and every voyage cycle.
export const BOSS_BALANCE=Object.freeze({move:1.5,attack:2,health:1.25,damage:1.30});
const mobility={
 fan:'pounce',slam:'shockwave',rain:'pounce',beam:'blinkdash',roar:'shockwave',garden:'meteor',rush:'rollrush',cross:'shockwave',summon:'blinkdash',spiral:'rollrush',ice:'meteor',stampede:'rollrush',volcano:'meteor',venom:'blinkdash',dragon:'pounce',tail:'rollrush',dream:'blinkdash',magma:'rollrush',sun:'meteor',clock:'blinkdash',eclipse:'pounce',voltage:'shockwave',phantom:'blinkdash',armor:'shockwave',cosmic:'meteor',swarm:'pounce',stag:'rollrush',bamboo:'shockwave',lion:'pounce',penguin:'rollrush',walrus:'shockwave',frostdragon:'pounce',phoenix:'meteor'
};
const signatureText={pounce:'Hedefe sıçrar ve indiği yerde alan hasarı verir.',rollrush:'Hızlı yuvarlanarak işaretli hatta saldırır.',blinkdash:'Kısa kaybolup işaretli noktaya sıçrar.',meteor:'Gökten işaretli enerji parçaları yağdırır.',shockwave:'Geniş çember ve itici dalga saldırısı.'};
const row=(index,name,style,patterns,desc,tempo=1)=>{
 const special=mobility[style]||'pounce',second=['pounce','rollrush','blinkdash'].includes(special)?(index%2?'meteor':'shockwave'):(index%2?'pounce':'rollrush');
 return {index,name,style,mobility:special,patterns:[patterns[0],special,...patterns.slice(1,3),second,...patterns.slice(3)],desc:desc+' '+signatureText[special],tempo};
};
export const BOSS_PROFILES=[
 row(5,'Kaptan Sekiz','fan',['fan','rush','fan','wheel'],'Mürekkep yaylımı ve hızlı hücum.'),
 row(60,'Demir Kıskaç','slam',['slam','fan','rush','slam'],'Ağır kıskaçlarını yere indirir; çizgisel sarsıntılardan kaç.',.94),
 row(11,'Kral Mantar','rain',['rain','rush','fan','rain'],'Zemine işaretli spor yağmuru bırakır.'),
 row(61,'Fener Lordu','beam',['beam','rain','fan','beam'],'Feneriyle üç yönlü enerji çizgileri saçar.',.98),
 row(17,'Ulu Kütük','roar',['wheel','roar','fan','rush'],'Dalgalar halinde tohum saçar, yardımcı çağırır.'),
 row(62,'Mercan Kraliçesi','garden',['garden','wheel','rain','garden'],'Kademeli genişleyen mercan halkaları oluşturur.'),
 row(23,'Altın Sfenks','rush',['rush','rain','rush','wheel'],'İşaretli güzergâhta hızla hücum eder.'),
 row(63,'Çapa Golemi','cross',['cross','rush','slam','cross'],'Dört ana yönde ağır enerji dalgası atar.',.92),
 row(29,'Cin Paşa','summon',['roar','fan','wheel','rain'],'Yardımcı çağırır ve ateş topları yayar.'),
 row(64,'Kasırga Kabuk','spiral',['spiral','wheel','cross','spiral'],'Dönen kabuğundan spiral mermi halkaları çıkar.'),
 row(35,'Kar Devi','ice',['rain','wheel','fan','wheel'],'Buz yağmuru ve çevresel kar dalgaları kullanır.',.88),
 row(65,'Buzul Mamut','stampede',['stampede','slam','rain','stampede'],'Çift aşamalı buz hücumu ve sarsıntı halkası.',.92),
 row(41,'Kızıl Krater','volcano',['rush','roar','rain','rush'],'Ateş yağdırır ve yaklaşarak saldırır.'),
 row(66,'Zümrüt Kobra','venom',['venom','fan','beam','venom'],'Zehirli bölgeler ve yelpaze halinde zehir tükürür.'),
 row(47,'Köz Ejderi','dragon',['fan','wheel','rain','fan'],'Alev yelpazesi, çevresel fırtına ve gökten ateş.'),
 row(67,'Kum Akrebi','tail',['tail','rush','cross','tail'],'Kuyruk vuruşunu takip eden hedefli üç patlama.'),
 row(53,'Düş Ustası','dream',['rain','rush','wheel','roar'],'Rüya tuzakları, hızlanma ve halka atışları.'),
 row(68,'Magma Timsahı','magma',['magma','fan','rush','magma'],'Lav çizgileri ve seri alev tükürür.'),
 row(59,'Güneş Han','sun',['wheel','rush','rain','fan','roar'],'Güneş halkaları ve beş farklı saldırı.'),
 row(69,'Saatçi Korsan','clock',['clock','cross','spiral','clock'],'Saat yönünde hareket eden işaretli patlama sırası.'),
 row(70,'Ay Yarasa','eclipse',['eclipse','fan','beam','eclipse'],'Karanlık ay enerjisi ve karşılıklı yaylım.'),
 row(71,'Voltaj Ahtapot','voltage',['voltage','wheel','beam','voltage'],'Elektrik halkaları ve merkezden çıkan enerji çizgileri.'),
 row(72,'Hayalet Denizci','phantom',['phantom','roar','rush','phantom'],'Yanlara hızlı sıçrar, sahte saldırı izleri bırakır.'),
 row(73,'Obsidyen Şövalye','armor',['armor','cross','slam','armor'],'Zırhını parlatıp geniş patlama zinciri başlatır.',.9),
 row(74,'Yıldız Leviathan','cosmic',['cosmic','spiral','rain','beam','cosmic'],'Yıldız yağmuru, spiral atış ve çok yönlü ışın ile final dövüşü.',1.05),
 row(80,'Bal Kraliçesi','swarm',['roar','garden','fan','spiral'],'Arı sürüsü çağırır; bal kapanları ve altın iğneler.',1.12),
 row(81,'Boynuz İmparatoru','stag',['stampede','slam','tail','cross'],'Dallanmış boynuzlarıyla çift hücum ve kademeli yersarsıntıları.',1.10),
 row(82,'Bambu Efendisi','bamboo',['cross','slam','armor','wheel'],'Bambu kargıları, taş gibi zırh ve dairesel rüzgar.',.96),
 row(83,'Kum Aslanı','lion',['stampede','fan','tail','rush'],'Aslan hücumu, kum pençesi ve çok yönlü sıçramalar.',1.17),
 row(84,'Penguen İmparatoru','penguin',['wheel','garden','rush','rain'],'Kutup halkaları, buz kayması ve düşen buz parçaları.',1.02),
 row(85,'Buzul Morsu','walrus',['slam','beam','armor','tail'],'Dev dişler, üç yönlü buz çatlakları ve buz zırhı.',.93),
 row(86,'Kutup Ejderi','frostdragon',['eclipse','rain','stampede','spiral'],'Kristal nefes, dondurucu yağmur ve kanat fırtınası.',1.12),
 row(87,'Anka Kralı','phoenix',['eclipse','magma','spiral','cosmic'],'Kül kanatları, magma çizgileri ve ateş yıldızları.',1.13),
];
export const BOSS_ORDER=BOSS_PROFILES.map(p=>p.index);
export const BOSS_NAMES=Array.from({length:15},(_,i)=>BOSS_PROFILES.find(p=>p.index===60+i).name);
export const bossProfile=index=>BOSS_PROFILES.find(p=>p.index===index)||BOSS_PROFILES[0];
export const bossCycle=cycleFor;
export const bossAt=voyageBoss;
export const cycleHues=[0,.095,.23,.53,.79,.36];
export const cycleName=stage=>['Turkuaz','Zümrüt','Altın','Buzul','Kızıl','Yıldız'][bossCycle(stage)%6];
