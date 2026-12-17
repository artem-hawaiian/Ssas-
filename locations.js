(function(){
'use strict';
const LOCATIONS=[
 {id:'loc1',name:'Лужайка',icon:'tutorial.gif',levels:3,zombies:['normal','cone'],locked:false},
 {id:'loc2',name:'Гавайи',icon:'hawaii.gif',levels:5,zombies:['normal','cone','micro','kamikaze','giga'],locked:false},
 {id:'loc3',name:'Локация 3',icon:'Lolk.gif',levels:5,zombies:['normal','cone','micro','kamikaze'],locked:true},
 {id:'loc4',name:'Локация 4',icon:'Lolk.gif',levels:5,zombies:['normal','cone','micro','kamikaze','giga'],locked:true},
 {id:'loc5',name:'Локация 5',icon:'Lolk.gif',levels:5,zombies:['normal','cone','micro','kamikaze','giga'],locked:true}
];
let current=null;
function data(){return window.Account&&window.Account.data;}
function progress(id){const d=data();return d&&d.locations&&d.locations[id]||{levelsDone:0};}
function isLocationUnlocked(id){
 const i=LOCATIONS.findIndex(x=>x.id===id);if(i===0)return true;
 const prev=LOCATIONS[i-1];if(!prev)return false;
 return progress(prev.id).levelsDone>=prev.levels;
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

function maybeShowEchpochmak(){
 const d=data();if(!d)return;
 const secondUnlocked=isLocationUnlocked('loc2');
 if(secondUnlocked&&!d.echpochmakShown){
   d.echpochmakShown=true;
   try{if(window.Account&&window.Account.emit)window.Account.emit();}catch(e){}
   if(window.__checkEchpochmak)window.__checkEchpochmak();
   if(window.TutorialEchpochmak&&window.TutorialEchpochmak.start)window.TutorialEchpochmak.start();
 }
}
function areTwoLocationsDone(){
 const d=data();if(!d||!d.locations)return false;
 const loc1=d.locations['loc1'],loc2=d.locations['loc2'];
 const l1=LOCATIONS.find(x=>x.id==='loc1'),l2=LOCATIONS.find(x=>x.id==='loc2');
 if(!l1||!l2)return false;
 return (loc1&&loc1.levelsDone>=l1.levels)&&(loc2&&loc2.levelsDone>=l2.levels);
}

function openHawaiiOverlay(){
 let ov=document.getElementById('hawaiiIframeOverlay');
 if(!ov){
   ov=document.createElement('div');ov.id='hawaiiIframeOverlay';
   ov.style.cssText='position:absolute;inset:0;z-index:9000;background:#000;display:flex;align-items:center;justify-content:center;';
   ov.innerHTML='<iframe src="https://artem-hawaiian.github.io/123/" style="width:100%;height:100%;border:none;display:block;"></iframe>';
   document.getElementById('gameContainer').appendChild(ov);
 }else ov.style.display='flex';
}
function closeHawaiiOverlay(){const ov=document.getElementById('hawaiiIframeOverlay');if(ov)ov.style.display='none';}

let hawaiiDayTimer=null,hawaiiDayPhase=0,hawaiiDayOverlay=null,hawaiiNight=false;
function ensureHawaiiDayOverlay(){
 if(hawaiiDayOverlay)return;
 hawaiiDayOverlay=document.createElement('div');hawaiiDayOverlay.id='hawaiiDayOverlay';
 hawaiiDayOverlay.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:1500;background:#000;opacity:0;transition:opacity 3s;';
 document.getElementById('gameContainer').appendChild(hawaiiDayOverlay);
}
function startHawaiiDayCycle(){
 stopHawaiiDayCycle();ensureHawaiiDayOverlay();hawaiiDayPhase=0;hawaiiNight=false;
 if(hawaiiDayOverlay)hawaiiDayOverlay.style.opacity=0;
 hawaiiDayTimer=setInterval(()=>{
   const g=window.__game;
   if(!g||!g.gameRunning||g.locationId!=='loc2'){stopHawaiiDayCycle();return;}
   hawaiiDayPhase=(hawaiiDayPhase+1)%2;hawaiiNight=hawaiiDayPhase===1;
   if(hawaiiDayOverlay)hawaiiDayOverlay.style.opacity=hawaiiNight?0.55:0;
 },30000);
}
function stopHawaiiDayCycle(){if(hawaiiDayTimer){clearInterval(hawaiiDayTimer);hawaiiDayTimer=null;}if(hawaiiDayOverlay)hawaiiDayOverlay.style.opacity=0;hawaiiNight=false;}

function patchHawaiiGameplay(){
 if(!window.Game||!window.Game.prototype)return;
 if(window.Game.prototype.__hawaiiPatched)return;
 window.Game.prototype.__hawaiiPatched=true;
 const origSpawnSun=window.Game.prototype.spawnSun;
 if(typeof origSpawnSun==='function'){
   window.Game.prototype.spawnSun=function(){if(this.locationId==='loc2'&&hawaiiNight)return;return origSpawnSun.apply(this,arguments);};
 }
 const origOnCell=window.Game.prototype.onCellClick;
 if(typeof origOnCell==='function'){
   window.Game.prototype.onCellClick=function(cell){
     if(this.locationId==='loc2'&&hawaiiNight){
       const row=parseInt(cell.dataset.row,10),col=parseInt(cell.dataset.col,10);
       if(this.plants[row][col])return;
       const cost=this.getPlantCost(this.selectedPlant);if(this.sunCount<cost)return;
       const plantedType=this.selectedPlant;this.sunCount-=cost;
       const bonus=(window.Account&&window.Account.data&&window.Account.data.upgrades&&window.Account.data.upgrades.cooldown)||0;
       const reduction=Math.min(0.5,bonus*0.05);
       this.plantCooldowns[plantedType]=Date.now()+PLANT_COOLDOWNS[plantedType]*(1-reduction)*1.4;
       this.updateSunDisplay();this.audioManager.playSound('planting');this.plantOnCell(row,col,plantedType);
       this.selectedPlant=null;this.dom.ghostPlant.style.display='none';this.updateSeedButtons();return;
     }
     return origOnCell.apply(this,arguments);
   };
 }
 const origUpdateCooldown=window.Game.prototype.updateCooldownVisuals;
 if(typeof origUpdateCooldown==='function'){
   window.Game.prototype.updateCooldownVisuals=function(){
     const res=origUpdateCooldown.apply(this,arguments);
     if(this.locationId==='loc2'&&hawaiiNight){
       const now=Date.now(),cooldowns=this.dom.cooldowns||{};
       const bonus=(window.Account&&window.Account.data&&window.Account.data.upgrades&&window.Account.data.upgrades.cooldown)||0;
       const reduction=Math.min(0.5,bonus*0.05);
       for(const type of ALL_PLANT_TYPES){
         const el=cooldowns[type];if(!el)continue;
         const total=PLANT_COOLDOWNS[type]*(1-reduction)*1.4;
         const remaining=this.plantCooldowns[type]-now;
         el.style.height=remaining>0?((remaining/total)*100)+'%':'0%';
       }
     }
     return res;
   };
 }
 const origSpawn=window.Game.prototype.spawnZombie;
 if(typeof origSpawn==='function'){
   window.Game.prototype.spawnZombie=function(forcedRow){
     const before=this.zombies.length;const res=origSpawn.apply(this,arguments);
     if(this.locationId==='loc2'&&hawaiiNight){
       for(let i=before;i<this.zombies.length;i++){const z=this.zombies[i];if(z)z.speed*=1.25;}
     }
     return res;
   };
 }
}

const CUSTOM_DB_NAME='PvM_custom_levels',CUSTOM_STORE='levels';
function openCustomDB(){
 return new Promise((resolve,reject)=>{
   const req=indexedDB.open(CUSTOM_DB_NAME,1);
   req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(CUSTOM_STORE))db.createObjectStore(CUSTOM_STORE,{keyPath:'id'});};
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
async function customDbPut(level){const db=await openCustomDB();return new Promise((res,rej)=>{const tx=db.transaction(CUSTOM_STORE,'readwrite');tx.objectStore(CUSTOM_STORE).put(level);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});}
async function customDbAll(){try{const db=await openCustomDB();return new Promise((res,rej)=>{const tx=db.transaction(CUSTOM_STORE,'readonly');const r=tx.objectStore(CUSTOM_STORE).getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error);});}catch(e){return [];}}
async function customDbDel(id){const db=await openCustomDB();return new Promise((res,rej)=>{const tx=db.transaction(CUSTOM_STORE,'readwrite');tx.objectStore(CUSTOM_STORE).delete(id);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});}

function readCustomZip(arrayBuffer){
 const u8=new Uint8Array(arrayBuffer),dv=new DataView(arrayBuffer),files={};let i=0;
 while(i<u8.length-4){
   const sig=dv.getUint32(i,true);if(sig!==0x04034b50){i++;continue;}
   const compSize=dv.getUint32(i+18,true),nameLen=dv.getUint16(i+26,true),extraLen=dv.getUint16(i+28,true);
   const nameStart=i+30,name=new TextDecoder().decode(u8.slice(nameStart,nameStart+nameLen));
   const dataStart=nameStart+nameLen+extraLen,data=u8.slice(dataStart,dataStart+compSize);
   files[name]=data;i=dataStart+compSize;
 }
 return files;
}
function customB64(u8){let s='';for(let i=0;i<u8.length;i++)s+=String.fromCharCode(u8[i]);return btoa(s);}

async function importCustomZipFile(file){
 const buf=await file.arrayBuffer();
 const files=readCustomZip(buf);
 const levelName=Object.keys(files).find(n=>n.endsWith('level.json'));
 if(!levelName){alert('В ZIP нет level.json');return;}
 const data=JSON.parse(new TextDecoder().decode(files[levelName]));
 const id='lvl_'+Date.now();
 const settings=data.settings||{};
 const grid=data.grid||[];
 const spawnZombies=settings.spawnZombies!==false;

 const zombiesFile=Object.keys(files).find(n=>n.endsWith('zombies.json'));
 let zombiesConfig=null;
 if(zombiesFile){
   try{
     const zdata=JSON.parse(new TextDecoder().decode(files[zombiesFile]));
     if(zdata && Array.isArray(zdata.zombies)) zombiesConfig=zdata.zombies;
   }catch(e){}
 }

 const gridZombies=[];
 for(let r=0;r<grid.length;r++){
   const row=grid[r]||[];
   for(let c=0;c<row.length;c++){
     const cell=row[c];
     if(cell && cell.zombie) gridZombies.push({row:r,col:c,type:cell.zombie});
   }
 }
 const mapZombieTypes=Array.from(new Set(gridZombies.map(z=>z.type)));

 let spawnTypes;
 if(Array.isArray(settings.spawnTypes)){
   spawnTypes=settings.spawnTypes.filter(t=>typeof t==='string');
 } else {
   spawnTypes=mapZombieTypes.slice();
 }
 if(spawnTypes.length===0 && spawnZombies){
   spawnTypes=['normal','cone'];
 }

 let totalZombies=settings.totalZombies;
 if(totalZombies==null||totalZombies<0) totalZombies=gridZombies.length;
 if(gridZombies.length>0 && totalZombies<gridZombies.length) totalZombies=gridZombies.length;

 const rec={
   id,
   title:(data.meta&&data.meta.title)||'Кастомный уровень',
   desc:(data.meta&&data.meta.desc)||'',
   author:(data.meta&&data.meta.author)||'',
   settings,
   grid,
   gridZombies,
   mapZombieTypes,
   spawnTypes,
   zombiesConfig,
   totalZombies,
   spawnZombies,
   iconData:null, grassData:null, musicData:null
 };

 const iconFile=Object.keys(files).find(n=>n.endsWith('icon.png'));
 if(iconFile) rec.iconData='data:image/png;base64,'+customB64(files[iconFile]);
 const grassFile=Object.keys(files).find(n=>n.endsWith('grass.png'));
 if(grassFile) rec.grassData='data:image/png;base64,'+customB64(files[grassFile]);
 const musicFile=Object.keys(files).find(n=>/music\.(mp3|wav|ogg)$/i.test(n));
 if(musicFile){
   const ext=musicFile.split('.').pop().toLowerCase();
   const mime=ext==='mp3'?'audio/mpeg':ext==='wav'?'audio/wav':'audio/ogg';
   rec.musicData='data:'+mime+';base64,'+customB64(files[musicFile]);
 }
 await customDbPut(rec);
 await renderCustomLevels();
}

function ensureCustomStyles(){
 if(document.getElementById('customLevelsStyles'))return;
 const s=document.createElement('style');s.id='customLevelsStyles';
 s.textContent=`
 #customLevelsRow{display:flex;gap:24px;flex-wrap:wrap;justify-content:center;align-items:center;padding:16px 0}
 .cl-slot{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;background:transparent;border:none;cursor:pointer;width:200px;height:260px}
 .cl-slot:hover{filter:brightness(1.06)}
 .cl-slot img{width:160px;height:160px;object-fit:contain;display:block}
 .cl-slot .loc-slot-tag{margin-top:6px}
 .cl-slot .cl-del{position:absolute;top:0;right:0;width:26px;height:26px;border-radius:50%;background:#d40000;color:#fff;font:900 16px Arial;border:2px solid #000;display:flex;align-items:center;justify-content:center;z-index:2}
 #customLevelsImportBtn{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:4750;background:#3a3e44;color:#fff;border:2px solid #000;border-radius:8px;padding:8px 16px;font:900 13px Arial,sans-serif;cursor:pointer;box-shadow:0 3px 0 #000}
 `;
 document.head.appendChild(s);
}

async function renderCustomLevels(){
 ensureCustomStyles();
 const bank=document.getElementById('locationsBank');if(!bank)return;
 let row=document.getElementById('customLevelsRow');
 if(!row){row=document.createElement('div');row.id='customLevelsRow';bank.appendChild(row);}
 row.innerHTML='';
 const levels=await customDbAll();
 levels.forEach(lv=>{
   const slot=document.createElement('div');slot.className='cl-slot';
   const icon=lv.iconData||'loil.png';
   slot.innerHTML='<div class="cl-del">×</div><img src="'+icon+'" alt=""><div class="loc-slot-tag">'+(lv.title||'Кастомный уровень')+'</div>';
   slot.addEventListener('click',e=>{if(e.target.classList.contains('cl-del'))return;startCustomLevel(lv);});
   slot.querySelector('.cl-del').addEventListener('click',async e=>{e.stopPropagation();await customDbDel(lv.id);renderCustomLevels();});
   row.appendChild(slot);
 });
}

function ensureCustomImportButton(){
 ensureCustomStyles();
 const loc=document.getElementById('locationsOverlay');if(!loc)return;
 if(document.getElementById('customLevelsImportBtn'))return;
 const btn=document.createElement('button');btn.id='customLevelsImportBtn';btn.textContent='Загрузить ZIP-уровень';loc.appendChild(btn);
 const inp=document.createElement('input');inp.type='file';inp.accept='.zip';inp.style.display='none';inp.id='customLevelsImportInput';loc.appendChild(inp);
 btn.onclick=()=>inp.click();
 inp.onchange=async ()=>{const f=inp.files&&inp.files[0];if(!f)return;try{await importCustomZipFile(f);}catch(err){alert('Ошибка ZIP: '+err.message);}inp.value='';};
}

function startCustomLevel(lv){
 const locOverlay=document.getElementById('locationsOverlay');if(locOverlay)locOverlay.classList.remove('open');
 const menu=document.getElementById('menuOverlay');if(menu)menu.classList.add('hidden');
 const g=window.__game;if(!g)return;
 window.__customLevel=lv;
 window.__customGridZombies=lv.gridZombies?lv.gridZombies.slice():[];
 window.__customMapZombieTypes=lv.mapZombieTypes?lv.mapZombieTypes.slice():[];
 window.__customZombiesConfig=lv.zombiesConfig||null;

 g.locationId='custom';
 g.levelNum=1;
 g.startGame();

 if(g.spawnTimeout){clearTimeout(g.spawnTimeout);g.spawnTimeout=null;}
 g.spawnedZombies=0;

 applyCustomVisuals(lv);
 applyCustomGrid(lv);

 const spawnEnabled=lv.spawnZombies!==false;
 const hasSpawnTypes=Array.isArray(lv.spawnTypes)&&lv.spawnTypes.length>0;

 if(!spawnEnabled || !hasSpawnTypes){
   g.totalZombies=0;
   g.mainWaveZombies=0;
   window.__customSpawnTypes=[];
   if(g.spawnTimeout){clearTimeout(g.spawnTimeout);g.spawnTimeout=null;}
 } else {
   const total=(lv.totalZombies!=null&&lv.totalZombies>0)?lv.totalZombies:(lv.gridZombies?lv.gridZombies.length:10);
   g.totalZombies=total;
   g.mainWaveZombies=total;
   window.__customSpawnTypes=lv.spawnTypes.slice();

   const spawnNext=()=>{
     if(!g.gameRunning)return;
     if(g.spawnedZombies>=g.mainWaveZombies)return;
     if(typeof g.spawnZombie==='function') g.spawnZombie();
     g.spawnedZombies++;
     g.spawnTimeout=setTimeout(spawnNext,2500+Math.random()*3000);
   };
   g.spawnTimeout=setTimeout(spawnNext,5000);
 }

 if(g.audioManager&&g.audioManager.musicEnabled)g.audioManager.playBackground();
}

function applyCustomVisuals(lv){
 const cont=document.getElementById('gameContainer'),lawn=document.querySelector('.lawn-container');if(!cont||!lawn)return;
 let ov=document.getElementById('customLevelOverlay');
 if(!ov){ov=document.createElement('div');ov.id='customLevelOverlay';ov.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:1500;transition:opacity .5s;';cont.appendChild(ov);}
 const s=lv.settings||{};
 if(s.light==='night'){ov.style.background='#000';ov.style.opacity=0.55;}
 else if(s.light==='fog'){ov.style.background='linear-gradient(180deg, '+(s.gradColor1||'#aaaaaa')+', '+(s.gradColor2||'#444444')+')';ov.style.opacity=(s.fogOpacity!=null?s.fogOpacity:100)/100;}
 else{ov.style.background='#fff';ov.style.opacity=0;}
 if(lv.grassData){
   const cells=lawn.querySelectorAll('.cell');
   cells.forEach((c,i)=>{if((i%2)===0)c.style.backgroundImage='url(\''+lv.grassData+'\')';});
 }
 if(lv.musicData){
   try{
     if(window.__customMusic)window.__customMusic.pause();
     window.__customMusic=new Audio(lv.musicData);
     window.__customMusic.loop=true;window.__customMusic.volume=0.4;
     window.__customMusic.play().catch(()=>{});
     if(window.__game&&window.__game.audioManager)window.__game.audioManager.stopBackground();
   }catch(e){}
 }
}

function applyCustomGrid(lv){
 const g=window.__game;if(!g||!lv.grid)return;
 const rows=g.rows||5, cols=g.cols||9;
 const grid=lv.grid;

 try{
   document.querySelectorAll('.mower').forEach(function(m){m.remove();});
   if(g.mowers)g.mowers=[];
 }catch(e){}

 for(let r=0;r<rows;r++){
   for(let c=0;c<cols;c++){
     const cellData=grid[r]&&grid[r][c];
     if(!cellData)continue;
     const cell=document.querySelector('.cell[data-row="'+r+'"][data-col="'+c+'"]');
     if(!cell)continue;

     if(cellData.tile==='grass2'){cell.style.backgroundImage="url('trava2.webp')";}
     if(cellData.tile==='grass1'&&lv.grassData){cell.style.backgroundImage="url('"+lv.grassData+"')";}

     if(cellData.obj==='pot'){
       const img=document.createElement('img');
       img.src='горшок.png';
       img.style.cssText='position:absolute;width:60%;height:60%;object-fit:contain;pointer-events:none;z-index:4;';
       img.onerror=function(){this.remove();};
       cell.appendChild(img);
     }
     if(cellData.obj==='mower'){
       const rowEl=document.querySelector('.row[data-row="'+r+'"]');
       if(rowEl){
         const mower=document.createElement('img');
         mower.src='frisk.webp';
         mower.className='mower';
         mower.style.left='-15px';
         mower.onerror=function(){this.remove();};
         rowEl.appendChild(mower);
         g.mowers.push({row:r,element:mower,active:false,used:false,x:-15});
       }
     }
   }
 }
}

function ensureUI(){
 if(document.getElementById('locationsOverlay'))return;
 const style=document.createElement('style');
 style.textContent=`
 #locationsOverlay{position:absolute;inset:0;z-index:4800;background:#ffffff;display:none;flex-direction:column;color:#0d1528;font-family:Arial,sans-serif}
 #locationsOverlay.open{display:flex}
 .loc-header{position:relative;z-index:10;display:flex;align-items:center;padding:10px 16px;background:#ffffff;border-bottom:3px solid #0d1528}
 .loc-back-btn{background:transparent;border:none;padding:0;cursor:pointer;display:block}
 .loc-back-btn img{height:40px;width:auto;display:block}
 .loc-coins{display:flex;align-items:center;gap:6px;color:#0d1528;font-weight:900;font-size:18px;margin-left:20px}
 .loc-coins img{width:24px;height:24px;object-fit:contain}
 .loc-body{position:relative;z-index:2;flex:1;padding:16px;overflow:hidden}
 .loc-bank{position:absolute;top:16px;left:16px;bottom:16px;right:540px;padding:16px;overflow-y:auto}
 .loc-grid{display:grid;grid-template-columns:repeat(2,1fr);grid-template-rows:repeat(2,1fr);gap:24px;width:100%;height:100%;justify-items:center;align-items:center}
 .loc-slot{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;background:transparent;border:none;cursor:pointer;width:100%;max-width:320px;height:100%;max-height:400px}
 .loc-slot:nth-child(1){transform:rotate(-2.5deg)}
 .loc-slot:nth-child(2){transform:rotate(1.5deg)}
 .loc-slot:nth-child(3){transform:rotate(2.8deg)}
 .loc-slot:nth-child(4){transform:rotate(-1.2deg)}
 .loc-slot:nth-child(5){transform:rotate(1.2deg)}
 .loc-slot:hover{filter:brightness(1.06)}
 .loc-slot.locked{filter:grayscale(0.8);opacity:0.75}
 .loc-slot-img{width:100%;height:100%;max-height:280px;aspect-ratio:3/4;object-fit:contain;display:block;pointer-events:none}
 .loc-slot-tag{height:26px;display:flex;justify-content:center;align-items:center;gap:4px;font-size:15px;font-weight:900;color:#21150b;text-shadow:0 1px #fff;flex-shrink:0;background:#eee4c3;border:2px solid #301a0c;border-radius:6px;margin-top:4px;padding:0 12px}
 .loc-zheka-col{position:absolute;right:0;bottom:0;z-index:3;width:600px;height:720px;max-width:50vw;max-height:90vh;display:flex;flex-direction:column;align-items:flex-end;justify-content:flex-end;pointer-events:auto}
 .loc-speech{position:relative;background:#ffffff;color:#2a2e3d;border:4px solid #66c4ce;border-radius:16px;padding:20px 24px;font-family:Arial,sans-serif;font-weight:600;font-size:17px;line-height:1.4;text-align:left;margin-bottom:20px;margin-right:20px;max-width:90%;box-shadow:0 4px 12px rgba(0,0,0,0.15)}
 .loc-speech::after{content:"";position:absolute;bottom:-14px;right:40px;border-width:14px 14px 0;border-style:solid;border-color:#66c4ce transparent transparent transparent}
 .loc-speech::before{content:"";position:absolute;bottom:-9px;right:44px;border-width:10px 10px 0;border-style:solid;border-color:#ffffff transparent transparent transparent;z-index:1}
 .loc-zheka{width:100%;height:100%;max-width:100%;max-height:100%;cursor:pointer;object-fit:contain;object-position:bottom right;image-rendering:pixelated}
 .level-grid{display:grid;grid-template-columns:repeat(5,76px);gap:14px;justify-content:center;align-content:center;height:100%}
 .level-btn{height:70px;width:70px;border:3px solid #44365f;border-radius:13px;font-size:24px;font-weight:bold;cursor:pointer;background:#7a58bd;color:white}
 .level-btn.done{background:#42a65c}
 .level-btn.locked{background:#999;color:#555;cursor:pointer}
 .loc-endless-wrap{display:flex;justify-content:center;align-items:center;padding:16px 0}
 .loc-endless-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;background:transparent;border:none;cursor:pointer;padding:0;transition:transform 0.15s}
 .loc-endless-btn:hover{transform:scale(1.05)}
 .loc-endless-btn img{width:120px;height:120px;object-fit:contain;display:block;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.4))}
 .loc-endless-btn span{margin-top:6px;font-size:14px;font-weight:900;color:#21150b;text-shadow:0 1px #fff;background:#eee4c3;border:2px solid #301a0c;border-radius:6px;padding:2px 10px}
 @media(max-width:650px){
   .loc-bank{right:16px;bottom:280px}
   .loc-grid{grid-template-columns:repeat(2,1fr);gap:12px}
   .loc-zheka-col{width:100%;height:260px;max-width:100%;max-height:40vh}
   .loc-speech{font-size:13px;padding:12px 16px;margin-bottom:10px;margin-right:10px}
   .loc-slot-img{max-height:140px}
   .level-grid{grid-template-columns:repeat(5,52px);gap:8px}
   .level-btn{height:52px;width:52px;font-size:18px}
   .loc-endless-btn img{width:90px;height:90px}
 }
 #hawaiiOverlay{position:absolute;inset:0;pointer-events:none;z-index:4;background:linear-gradient(135deg,rgba(164,69,190,.34),rgba(255,215,70,.30));mix-blend-mode:multiply}
 `;
 document.head.appendChild(style);
 const el=document.createElement('div');el.id='locationsOverlay';
 el.innerHTML=`
   <div class="loc-header">
     <button class="loc-back-btn" id="locationsBack"><img src="exit.png" alt="Выход"></button>
     <div class="loc-coins"><img src="gifmoney.png" alt=""><span id="locationsCoins">0</span></div>
   </div>
   <div class="loc-body">
     <div class="loc-bank" id="locationsBank"></div>
     <div class="loc-zheka-col">
       <div class="loc-speech"><div id="locationsSpeechText">Выбери локацию</div></div>
       <img class="loc-zheka" id="locationsZheka" src="10317.gif" alt="Жека">
     </div>
   </div>
 `;
 document.getElementById('gameContainer').appendChild(el);
 document.getElementById('locationsBack').onclick=()=>{
   const mode=document.getElementById('locationsOverlay').dataset.mode;
   if(mode==='levels')showLocations();else close();
 };
}
function say(t){const sp=document.getElementById('locationsSpeechText');if(sp)sp.textContent=t;}
function randomFraza(){const arr=window.SHEKA_FRAZY||['ХЕЕЙ, Я ЖЕКА!'];return arr[Math.floor(Math.random()*arr.length)];}
function updateCoins(){const el=document.getElementById('locationsCoins');if(el&&window.Account)el.textContent=window.Account.coins;}
function makeRedIcon(src,cb){const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);const data=g.getImageData(0,0,c.width,c.height);for(let i=0;i<data.data.length;i+=4){const r=data.data[i],gr=data.data[i+1],b=data.data[i+2];const lum=0.299*r+0.587*gr+0.114*b;data.data[i]=Math.min(255,lum*1.2+60);data.data[i+1]=Math.max(0,lum*0.35);data.data[i+2]=Math.max(0,lum*0.35);}g.putImageData(data,0,0);cb(c.toDataURL('image/png'));};img.onerror=()=>cb(src);img.src=src;}

function addEndlessButton(bank){
 if(!areTwoLocationsDone())return;
 const wrap=document.createElement('div');wrap.className='loc-endless-wrap';
 const btn=document.createElement('button');btn.className='loc-endless-btn';btn.id='locationsEndlessBtn';
 btn.innerHTML='<img alt="Бесконечный режим"><span>Бесконечный режим</span>';
 const img=btn.querySelector('img');makeRedIcon('tutorial.gif',url=>img.src=url);
 btn.addEventListener('click',()=>{
   const d=data();if(!d)return;
   const allPlants=['peashooter','sunflower','ushlepok','egg','mina'];
   const hasAll=d.purchasedPlants&&allPlants.every(p=>d.purchasedPlants.includes(p));
   if(!hasAll){showEndlessConfirm();return;}
   close();if(window.Endless&&window.Endless.start)window.Endless.start();
 });
 wrap.appendChild(btn);bank.appendChild(wrap);
}
function showEndlessConfirm(){
 let confirm=document.getElementById('endlessConfirm');
 if(!confirm){
   confirm=document.createElement('div');confirm.id='endlessConfirm';
   confirm.innerHTML='<div class="endless-dialog"><p>Вы точно хотите пойти в бесконечный режим без всех растений?</p><div class="endless-dialog-btns"><button id="endlessYes">Да</button><button id="endlessNo">Нет</button></div></div>';
   const style=document.createElement('style');
   style.textContent='#endlessConfirm{position:absolute;inset:0;z-index:6000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.75)}#endlessConfirm.open{display:flex}.endless-dialog{background:#fff;border:4px solid #000;border-radius:12px;padding:24px;max-width:90%;text-align:center;font-family:Arial,sans-serif}.endless-dialog p{font-size:18px;font-weight:700;color:#111;margin-bottom:20px}.endless-dialog-btns{display:flex;gap:16px;justify-content:center}.endless-dialog-btns button{padding:10px 28px;font-size:16px;font-weight:900;border:3px solid #000;border-radius:8px;cursor:pointer}#endlessYes{background:#8cd44a}#endlessNo{background:#d40000;color:#fff}';
   document.head.appendChild(style);document.getElementById('gameContainer').appendChild(confirm);
   document.getElementById('endlessYes').addEventListener('click',()=>{confirm.classList.remove('open');close();if(window.Endless&&window.Endless.start)window.Endless.start();});
   document.getElementById('endlessNo').addEventListener('click',()=>confirm.classList.remove('open'));
 }
 confirm.classList.add('open');
}

function open(){
 ensureUI();showLocations();maybeShowEchpochmak();
 if(window.__checkEchpochmak)window.__checkEchpochmak();
 setTimeout(()=>{ensureCustomImportButton();renderCustomLevels();},200);
}
function showLocations(){
 ensureUI();const el=document.getElementById('locationsOverlay');el.classList.add('open');el.dataset.mode='locations';
 const bank=document.getElementById('locationsBank');bank.innerHTML='';
 const grid=document.createElement('div');grid.className='loc-grid';
 LOCATIONS.forEach(loc=>{
   const unlocked=isLocationUnlocked(loc.id),done=progress(loc.id).levelsDone;
   const slot=document.createElement('div');slot.className='loc-slot'+(unlocked?'':' locked');
   let html='<img class="loc-slot-img" src="'+loc.icon+'" alt="">';
   if(unlocked)html+='<div class="loc-slot-tag">'+loc.name+' '+done+'/'+loc.levels+'</div>';
   else html+='<div class="loc-slot-tag">Пройдено '+done+'/'+loc.levels+'</div>';
   slot.innerHTML=html;
   slot.onclick=()=>{
     if(!unlocked){const g=window.__game;if(g&&g.audioManager)g.audioManager.playSound('pause');say('ЭТА ЛОКАЦИЯ ЗАКРЫТА! ПРОЙДИ ПРЕДЫДУЩУЮ.');return;}
     say(loc.name.toUpperCase()+': ВЫБЕРИ УРОВЕНЬ');showLevels(loc.id);
   };
   grid.appendChild(slot);
 });
 bank.appendChild(grid);addEndlessButton(bank);
 const zheka=document.getElementById('locationsZheka');
 if(zheka&&!zheka.dataset.bound){zheka.dataset.bound='1';zheka.addEventListener('click',()=>say(randomFraza()));}
 updateCoins();
 setTimeout(()=>{ensureCustomImportButton();renderCustomLevels();},100);
}
function showLevels(id){
 const loc=LOCATIONS.find(x=>x.id===id);if(!loc)return;
 const el=document.getElementById('locationsOverlay');el.dataset.mode='levels';
 const bank=document.getElementById('locationsBank');bank.innerHTML='';
 const grid=document.createElement('div');grid.className='level-grid';
 const doneCount=progress(id).levelsDone;
 for(let n=1;n<=loc.levels;n++){
   const done=doneCount>=n,unlocked=isLevelUnlocked(id,n);
   const btn=document.createElement('button');btn.className='level-btn'+(done?' done':unlocked?'':' locked');btn.textContent=n;
   btn.onclick=()=>{
     if(loc.locked){openHawaiiOverlay();return;}
     if(!unlocked){const g=window.__game;if(g&&g.audioManager)g.audioManager.playSound('pause');say('ЭТОТ УРОВЕНЬ ЗАКРЫТ! ПРОЙДИ ПРЕДЫДУЩИЙ.');return;}
     current={locId:id,levelNum:n};close();
     const menu=document.getElementById('menuOverlay');if(menu)menu.classList.add('hidden');
     const g=window.__game;if(g){g.startGame();if(g.audioManager.musicEnabled)g.audioManager.playBackground();}
   };
   grid.appendChild(btn);
 }
 bank.appendChild(grid);say(loc.name.toUpperCase());updateCoins();
}
function close(){
 const el=document.getElementById('locationsOverlay');if(!el)return;
 el.classList.remove('open');el.dataset.mode='locations';
 const menu=document.getElementById('menuOverlay');
 if(menu){menu.classList.remove('hidden');menu.style.display='';menu.style.pointerEvents='';menu.style.visibility='';menu.style.opacity='';}
 if(window.__isTutorialShop){window.__isTutorialShop=false;}
 const bank=document.getElementById('locationsBank');if(bank)bank.innerHTML='';
}
function onLevelComplete(id,n){markLevelDone(id,n);}
function applyLocationVisual(id){
 const old=document.getElementById('hawaiiOverlay');if(old)old.remove();
 const lawn=document.querySelector('.lawn-container');if(!lawn)return;
 if(id==='loc2'){const ov=document.createElement('div');ov.id='hawaiiOverlay';lawn.appendChild(ov);startHawaiiDayCycle();}
 else stopHawaiiDayCycle();
}
function patchStartGame(){
 if(!window.Game||!window.Game.prototype)return;
 if(window.Game.prototype.__locPatched)return;
 window.Game.prototype.__locPatched=true;
 const origStart=window.Game.prototype.startGame;if(typeof origStart!=='function')return;
 window.Game.prototype.startGame=function(){
   const campaign=window.Locations&&window.Locations.getCurrentLevel&&window.Locations.getCurrentLevel();
   if(campaign){
     const loc=LOCATIONS.find(x=>x.id===campaign.locId);
     if(loc&&loc.locked){openHawaiiOverlay();return;}
   }
   return origStart.apply(this,arguments);
 };
}
window.Locations={open,showMenu:showLocations,isLocationUnlocked,isLevelUnlocked,markLevelDone,getZoneZombies,getCurrentLevel,onLevelComplete,applyLocationVisual,maybeShowEchpochmak,areTwoLocationsDone,openHawaiiOverlay,closeHawaiiOverlay,startHawaiiDayCycle,stopHawaiiDayCycle,locations:LOCATIONS};
window.addEventListener('load',()=>{
 ensureUI();const start=document.getElementById('startBtn');if(start)start.alt='Локации';
 setTimeout(patchStartGame,300);setTimeout(patchStartGame,1000);
 setTimeout(patchHawaiiGameplay,300);setTimeout(patchHawaiiGameplay,1000);setTimeout(patchHawaiiGameplay,2500);
 setTimeout(()=>{ensureCustomImportButton();renderCustomLevels();},1500);
});
})();
