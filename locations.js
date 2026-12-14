(function(){
'use strict';
const LOCATIONS=[
 {id:'loc1',name:'Фортпорт',icon:'tutorial.gif',levels:3,zombies:['normal','cone'],locked:false},
 {id:'loc2',name:'Гавайи',icon:'hawaii.gif',levels:5,zombies:['normal','cone','micro','kamikaze'],locked:false},
 {id:'loc3',name:'Локация 3',icon:'Lolk.gif',levels:5,zombies:['normal','cone','micro','kamikaze'],locked:true},
 {id:'loc4',name:'Локация 4',icon:'Lolk.gif',levels:5,zombies:['normal','cone','micro','kamikaze','giga'],locked:true},
 {id:'loc5',name:'Локация 5',icon:'Lolk.gif',levels:5,zombies:['normal','cone','micro','kamikaze','giga'],locked:true}
];
let current=null;
function data(){return window.Account&&window.Account.data;}
function progress(id){const d=data();return d&&d.locations&&d.locations[id]||{levelsDone:0};}
function isLocationUnlocked(id){
 const i=LOCATIONS.findIndex(x=>x.id===id);if(i===0)return true;
 const loc=LOCATIONS[i];if(!loc||loc.locked)return false;
 return progress(LOCATIONS[i-1].id).levelsDone>=LOCATIONS[i-1].levels;
}
function isLevelUnlocked(id,n){return isLocationUnlocked(id)&&n<=progress(id).levelsDone+1;}
function markLevelDone(id,n){
 const d=data();if(!d)return;
 if(!d.locations)d.locations={};
 if(!d.locations[id])d.locations[id]={levelsDone:0};
 d.locations[id].levelsDone=Math.max(d.locations[id].levelsDone,n);
 window.Account.emit();
}
function getZoneZombies(id){const l=LOCATIONS.find(x=>x.id===id);return l?l.zombies:['normal','cone'];}
function getCurrentLevel(){return current?{locId:current.locId,levelNum:current.levelNum}:null;}
function ensureUI(){
 if(document.getElementById('locationsOverlay'))return;
 const style=document.createElement('style');
 style.textContent=`
 #locationsOverlay{position:absolute;inset:0;z-index:4800;background:linear-gradient(135deg,#e8e6f0,#d4d0e8,#c8c4e0);display:none;flex-direction:column;align-items:center;justify-content:center;padding:34px;color:#29243c;font-family:Arial,sans-serif}
 #locationsOverlay.open{display:flex}
 #locationsOverlay h2{font-size:34px;margin-bottom:22px;text-shadow:0 2px #fff}
 .loc-grid{display:grid;grid-template-columns:repeat(3,minmax(180px,1fr));gap:16px;width:min(940px,96%);max-height:65%;overflow:auto}
 .loc-card{border:3px solid #554b76;border-radius:16px;background:#fff;padding:14px;min-height:160px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;box-shadow:0 5px 12px #51476a33}
 .loc-card.locked{background:#aaa9b2;color:#555;filter:grayscale(.7);border-color:#777;cursor:pointer}
 .loc-card img{width:72px;height:72px;object-fit:contain}.loc-card b{font-size:20px}.loc-card span{font-size:14px}
 .loc-back{margin-top:20px;border:0;border-radius:10px;padding:12px 30px;background:#55418a;color:white;font-weight:bold;font-size:17px;cursor:pointer}
 .level-grid{display:grid;grid-template-columns:repeat(5,76px);gap:14px;justify-content:center}
 .level-btn{height:70px;border:3px solid #44365f;border-radius:13px;font-size:24px;font-weight:bold;cursor:pointer;background:#7a58bd;color:white}
 .level-btn.done{background:#42a65c}.level-btn.locked{background:#999;color:#555}
 .loc-subtitle{margin:-12px 0 20px;font-size:17px}
 @media(max-width:650px){#locationsOverlay{padding:12px}#locationsOverlay h2{font-size:24px}.loc-grid{grid-template-columns:repeat(2,minmax(120px,1fr));gap:8px}.loc-card{min-height:125px;padding:8px}.loc-card img{width:54px;height:54px}.level-grid{grid-template-columns:repeat(5,52px);gap:8px}.level-btn{height:52px}}
 #hawaiiOverlay{position:absolute;inset:0;pointer-events:none;z-index:4;background:linear-gradient(135deg,rgba(164,69,190,.34),rgba(255,215,70,.30));mix-blend-mode:multiply}
 `;
 document.head.appendChild(style);
 const el=document.createElement('div');el.id='locationsOverlay';
 el.innerHTML='<h2 id="locationsTitle">ВЫБЕРИ ЛОКАЦИЮ</h2><div class="loc-subtitle" id="locationsSubtitle">Открывай уровни по порядку</div><div id="locationsBody"></div><button class="loc-back" id="locationsBack">НАЗАД</button>';
 document.getElementById('gameContainer').appendChild(el);
 document.getElementById('locationsBack').onclick=()=>{if(document.getElementById('locationsTitle').dataset.mode==='levels')showLocations();else close();};
}
function open(){ensureUI();showLocations();}
function showLocations(){
 ensureUI();const el=document.getElementById('locationsOverlay');el.classList.add('open');
 document.getElementById('locationsTitle').textContent='ВЫБЕРИ ЛОКАЦИЮ';
 document.getElementById('locationsTitle').dataset.mode='locations';
 document.getElementById('locationsSubtitle').textContent='Открывай уровни по порядку';
 const body=document.getElementById('locationsBody');body.className='loc-grid';body.innerHTML='';
 LOCATIONS.forEach(loc=>{
  const unlocked=isLocationUnlocked(loc.id),done=progress(loc.id).levelsDone;
  const card=document.createElement('div');card.className='loc-card'+(unlocked?'':' locked');
  card.innerHTML=`<img src="${loc.icon}" style="${loc.locked?'filter:grayscale(1)':''}" alt=""><b>${loc.name}</b><span>${done}/${loc.levels} ур.</span>`;
  card.onclick=()=>{if(!unlocked){const g=window.__game;if(g&&g.audioManager)g.audioManager.playSound('pause');return;}showLevels(loc.id);};
  body.appendChild(card);
 });
 document.getElementById('locationsBack').textContent='В МЕНЮ';
}
function showLevels(id){
 const loc=LOCATIONS.find(x=>x.id===id);if(!loc)return;
 document.getElementById('locationsTitle').textContent=loc.name.toUpperCase();
 document.getElementById('locationsTitle').dataset.mode='levels';
 document.getElementById('locationsSubtitle').textContent='Выбери уровень';
 const body=document.getElementById('locationsBody');body.className='level-grid';body.innerHTML='';
 for(let n=1;n<=loc.levels;n++){
  const done=progress(id).levelsDone>=n,unlocked=isLevelUnlocked(id,n);
  const btn=document.createElement('button');btn.className='level-btn'+(done?' done':unlocked?'':' locked');btn.textContent=n;
  btn.onclick=()=>{
   if(!unlocked){const g=window.__game;if(g&&g.audioManager)g.audioManager.playSound('pause');return;}
   current={locId:id,levelNum:n};close();
   const menu=document.getElementById('menuOverlay');if(menu)menu.classList.add('hidden');
   const g=window.__game;if(g){g.startGame();if(g.audioManager.musicEnabled)g.audioManager.playBackground();}
  };
  body.appendChild(btn);
 }
 document.getElementById('locationsBack').textContent='К ЛОКАЦИЯМ';
}
function close(){const el=document.getElementById('locationsOverlay');if(el)el.classList.remove('open');}
function onLevelComplete(id,n){markLevelDone(id,n);}
function applyLocationVisual(id){
 const old=document.getElementById('hawaiiOverlay');if(old)old.remove();
 const lawn=document.querySelector('.lawn-container');if(!lawn)return;
 if(id==='loc2'){const ov=document.createElement('div');ov.id='hawaiiOverlay';lawn.appendChild(ov);}
}
window.Locations={open,showMenu:showLocations,isLocationUnlocked,isLevelUnlocked,markLevelDone,getZoneZombies,getCurrentLevel,onLevelComplete,applyLocationVisual,locations:LOCATIONS};
window.addEventListener('load',()=>{ensureUI();const start=document.getElementById('startBtn');if(start)start.alt='Локации';});
})();
