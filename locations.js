(function(){
'use strict';
const LOCATIONS=[
 {id:'loc1',name:'Лужайка',icon:'tutorial.gif',levels:3,zombies:['normal','cone'],locked:false},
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

function drawDashedLine(container, x1, y1, x2, y2, color){
 const dx=x2-x1, dy=y2-y1;
 const len=Math.sqrt(dx*dx+dy*dy);
 const ang=Math.atan2(dy,dx)*180/Math.PI;
 const line=document.createElement('div');
 line.className='loc-dashed-line';
 line.style.cssText='position:absolute;left:'+x1+'px;top:'+y1+'px;width:'+len+'px;height:0;border-top:3px dashed '+color+';transform-origin:0 0;transform:rotate('+ang+'deg);pointer-events:none;z-index:1;';
 container.appendChild(line);
 return line;
}
function clearDashedLines(container){
 container.querySelectorAll('.loc-dashed-line').forEach(el=>el.remove());
}

function ensureUI(){
 if(document.getElementById('locationsOverlay'))return;
 const style=document.createElement('style');
 style.textContent=`
 #locationsOverlay{position:absolute;inset:0;z-index:4800;background:linear-gradient(135deg,#e8e6f0,#d4d0e8,#c8c4e0);display:none;flex-direction:column;align-items:center;justify-content:center;padding:34px;color:#29243c;font-family:Arial,sans-serif}
 #locationsOverlay.open{display:flex}
 #locationsOverlay h2{font-size:34px;margin-bottom:22px;text-shadow:0 2px #fff}
 .loc-subtitle{margin:-12px 0 20px;font-size:17px}
 #locationsBody{position:relative;width:min(1100px,96%);flex:1;min-height:420px;max-height:70vh}
 .loc-card{position:absolute;width:150px;height:150px;border:4px solid #554b76;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;box-shadow:0 5px 12px #51476a33;transform:translate(-50%,-50%);transition:transform .2s;box-sizing:border-box;padding:8px;z-index:3}
 .loc-card:hover{transform:translate(-50%,-50%) scale(1.08)}
 .loc-card.locked{background:#aaa9b2;color:#555;filter:grayscale(.7);border-color:#777}
 .loc-card img{width:70px;height:70px;object-fit:contain;pointer-events:none}
 .loc-card b{font-size:14px;text-align:center;line-height:1.1;pointer-events:none}
 .loc-card span{font-size:12px;pointer-events:none}
 .loc-back{margin-top:20px;border:0;border-radius:10px;padding:12px 30px;background:#55418a;color:white;font-weight:bold;font-size:17px;cursor:pointer;z-index:5}
 .level-btn{position:absolute;width:96px;height:96px;border:4px solid #44365f;border-radius:50%;font-size:28px;font-weight:bold;cursor:pointer;background:#7a58bd;color:white;transform:translate(-50%,-50%);transition:transform .2s;z-index:3;box-sizing:border-box}
 .level-btn:hover{transform:translate(-50%,-50%) scale(1.08)}
 .level-btn.done{background:#42a65c}
 .level-btn.locked{background:#999;color:#555}
 @media(max-width:650px){
   #locationsOverlay{padding:12px}
   #locationsOverlay h2{font-size:24px}
   .loc-card{width:110px;height:110px}
   .loc-card img{width:50px;height:50px}
   .loc-card b{font-size:11px}
   .level-btn{width:70px;height:70px;font-size:20px}
 }
 #hawaiiOverlay{position:absolute;inset:0;pointer-events:none;z-index:4;background:linear-gradient(135deg,rgba(164,69,190,.34),rgba(255,215,70,.30));mix-blend-mode:multiply}
 `;
 document.head.appendChild(style);
 const el=document.createElement('div');el.id='locationsOverlay';
 el.innerHTML='<h2 id="locationsTitle">ВЫБЕРИ ЛОКАЦИЮ</h2><div class="loc-subtitle" id="locationsSubtitle">Открывай уровни по порядку</div><div id="locationsBody"></div><button class="loc-back" id="locationsBack">НАЗАД</button>';
 document.getElementById('gameContainer').appendChild(el);
 document.getElementById('locationsBack').onclick=()=>{
   if(document.getElementById('locationsTitle').dataset.mode==='levels')showLocations();
   else close();
 };
}

function open(){ensureUI();showLocations();}

function showLocations(){
 ensureUI();
 const el=document.getElementById('locationsOverlay');el.classList.add('open');
 document.getElementById('locationsTitle').textContent='ВЫБЕРИ ЛОКАЦИЮ';
 document.getElementById('locationsTitle').dataset.mode='locations';
 document.getElementById('locationsSubtitle').textContent='Открывай уровни по порядку';
 const body=document.getElementById('locationsBody');
 body.className='loc-container';body.innerHTML='';
 const slots=[
   {x:18,y:25},{x:50,y:20},{x:82,y:28},{x:30,y:72},{x:70,y:75}
 ];
 LOCATIONS.forEach((loc,idx)=>{
   const unlocked=isLocationUnlocked(loc.id),done=progress(loc.id).levelsDone;
   const card=document.createElement('div');
   card.className='loc-card'+(unlocked?'':' locked');
   const pos=slots[idx%slots.length];
   card.style.left=pos.x+'%';
   card.style.top=pos.y+'%';
   card.innerHTML='<img src="'+loc.icon+'" alt=""><b>'+loc.name+'</b><span>'+done+'/'+loc.levels+' ур.</span>';
   card.onclick=()=>{
     if(!unlocked){
       const g=window.__game;
       if(g&&g.audioManager)g.audioManager.playSound('pause');
       return;
     }
     showLevels(loc.id);
   };
   body.appendChild(card);
 });
 requestAnimationFrame(()=>{
   clearDashedLines(body);
   const br=body.getBoundingClientRect();
   const pts=Array.from(body.querySelectorAll('.loc-card')).map(card=>{
     const r=card.getBoundingClientRect();
     return {x:r.left+r.width/2-br.left, y:r.top+r.height/2-br.top};
   });
   for(let i=0;i<pts.length-1;i++){
     drawDashedLine(body,pts[i].x,pts[i].y,pts[i+1].x,pts[i+1].y,'#ffffff');
   }
 });
 document.getElementById('locationsBack').textContent='В МЕНЮ';
}

function showLevels(id){
 const loc=LOCATIONS.find(x=>x.id===id);if(!loc)return;
 document.getElementById('locationsTitle').textContent=loc.name.toUpperCase();
 document.getElementById('locationsTitle').dataset.mode='levels';
 document.getElementById('locationsSubtitle').textContent='Выбери уровень';
 const body=document.getElementById('locationsBody');
 body.className='level-container';body.innerHTML='';
 const posMap={};
 const levels=loc.levels||3;
 for(let i=0;i<levels;i++){
   const x=15 + i*(70/Math.max(1,levels-1));
   const y=30 + (i%2===0? -8 : 10) + (Math.random()*14-7);
   posMap[i+1]={x:Math.max(12,Math.min(88,x)), y:Math.max(25,Math.min(80,y))};
 }
 for(let n=1;n<=levels;n++){
   const done=progress(id).levelsDone>=n,unlocked=isLevelUnlocked(id,n);
   const btn=document.createElement('button');
   btn.className='level-btn'+(done?' done':unlocked?'':' locked');
   btn.textContent=n;
   const p=posMap[n];
   btn.style.left=p.x+'%';
   btn.style.top=p.y+'%';
   btn.onclick=()=>{
     if(!unlocked){
       const g=window.__game;
       if(g&&g.audioManager)g.audioManager.playSound('pause');
       return;
     }
     current={locId:id,levelNum:n};
     close();
     const menu=document.getElementById('menuOverlay');
     if(menu)menu.classList.add('hidden');
     const g=window.__game;
     if(g){
       g.startGame();
       if(g.audioManager.musicEnabled)g.audioManager.playBackground();
     }
   };
   body.appendChild(btn);
 }
 requestAnimationFrame(()=>{
   clearDashedLines(body);
   const br=body.getBoundingClientRect();
   const pts=Array.from(body.querySelectorAll('.level-btn')).map(btn=>{
     const r=btn.getBoundingClientRect();
     return {x:r.left+r.width/2-br.left, y:r.top+r.height/2-br.top};
   });
   for(let i=0;i<pts.length-1;i++){
     drawDashedLine(body,pts[i].x,pts[i].y,pts[i+1].x,pts[i+1].y,'#44365f');
   }
 });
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
