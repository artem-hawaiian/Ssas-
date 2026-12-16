(function(){
'use strict';

const ALL_PLANTS = ['peashooter','sunflower','ushlepok','egg','mina'];

let endlessActive = false;
let endlessTime = 0;
let endlessWave = 0;
let dayPhase = 0;
let dayTimer = 0;
let fogActive = false;
let fogTimer = 0;
let fogCooldown = 20;
let fogOverlay = null;
let dayOverlay = null;
let endlessInterval = null;
let endlessSpawnTimer = null;

function hasAllPlants(){
    const d = window.Account && window.Account.data;
    if(!d || !d.purchasedPlants) return false;
    return ALL_PLANTS.every(p => d.purchasedPlants.includes(p));
}

function areTwoLocationsDone(){
    const d = window.Account && window.Account.data;
    if(!d || !d.locations) return false;
    const loc1 = d.locations['loc1'];
    const loc2 = d.locations['loc2'];
    const l1 = window.Locations && window.Locations.locations.find(x=>x.id==='loc1');
    const l2 = window.Locations && window.Locations.locations.find(x=>x.id==='loc2');
    if(!l1 || !l2) return false;
    return (loc1 && loc1.levelsDone >= l1.levels) && (loc2 && loc2.levelsDone >= l2.levels);
}

function makeRedIcon(src, cb){
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        const data = g.getImageData(0, 0, c.width, c.height);
        for(let i = 0; i < data.data.length; i += 4){
            const r = data.data[i], gr = data.data[i+1], b = data.data[i+2];
            const lum = 0.299*r + 0.587*gr + 0.114*b;
            const nr = Math.min(255, lum * 1.2 + 60);
            const ng = Math.max(0, lum * 0.35);
            const nb = Math.max(0, lum * 0.35);
            data.data[i] = nr;
            data.data[i+1] = ng;
            data.data[i+2] = nb;
        }
        g.putImageData(data, 0, 0);
        cb(c.toDataURL('image/png'));
    };
    img.onerror = () => cb(src);
    img.src = src;
}

function ensureEndlessButton(){
    if(document.getElementById('endlessBtn')) return;
    const menuContent = document.querySelector('.menu-content');
    if(!menuContent) return;

    const style = document.createElement('style');
    style.textContent = `
    #endlessBtn{width:220px;max-width:70vw;cursor:pointer;margin-top:10px;display:none;position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:4600;}
    #endlessConfirm{position:absolute;inset:0;z-index:6000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.75)}
    #endlessConfirm.open{display:flex}
    .endless-dialog{background:#fff;border:4px solid #000;border-radius:12px;padding:24px;max-width:90%;text-align:center;font-family:Arial,sans-serif}
    .endless-dialog p{font-size:18px;font-weight:700;color:#111;margin-bottom:20px}
    .endless-dialog-btns{display:flex;gap:16px;justify-content:center}
    .endless-dialog-btns button{padding:10px 28px;font-size:16px;font-weight:900;border:3px solid #000;border-radius:8px;cursor:pointer}
    #endlessYes{background:#8cd44a}
    #endlessNo{background:#d40000;color:#fff}
    #endlessFog{position:absolute;inset:0;pointer-events:none;z-index:2000;opacity:0;transition:opacity 2s;background:linear-gradient(180deg, rgba(160,160,160,0.75) 0%, rgba(120,120,120,0.55) 50%, rgba(90,90,90,0.75) 100%)}
    #endlessDay{position:absolute;inset:0;pointer-events:none;z-index:1999;opacity:0;transition:opacity 3s;background:#000}
    `;
    document.head.appendChild(style);

    const btn = document.createElement('img');
    btn.id = 'endlessBtn';
    btn.className = 'shop-btn';
    btn.alt = 'Бесконечный режим';
    makeRedIcon('tutorial.gif', url => { btn.src = url; });
    btn.addEventListener('click', onEndlessClick);
    document.getElementById('menuOverlay').appendChild(btn);

    const confirm = document.createElement('div');
    confirm.id = 'endlessConfirm';
    confirm.innerHTML = `
      <div class="endless-dialog">
        <p>Вы точно хотите пойти в бесконечный режим без всех растений?</p>
        <div class="endless-dialog-btns">
          <button id="endlessYes">Да</button>
          <button id="endlessNo">Нет</button>
        </div>
      </div>
    `;
    document.getElementById('gameContainer').appendChild(confirm);

    const fog = document.createElement('div'); fog.id = 'endlessFog';
    document.getElementById('gameContainer').appendChild(fog);
    fogOverlay = fog;

    const day = document.createElement('div'); day.id = 'endlessDay';
    document.getElementById('gameContainer').appendChild(day);
    dayOverlay = day;

    document.getElementById('endlessYes').addEventListener('click', () => {
        confirm.classList.remove('open');
        startEndless();
    });
    document.getElementById('endlessNo').addEventListener('click', () => {
        confirm.classList.remove('open');
    });
}

function updateEndlessButton(){
    ensureEndlessButton();
    const btn = document.getElementById('endlessBtn');
    if(!btn) return;
    btn.style.display = areTwoLocationsDone() ? 'block' : 'none';
}

function onEndlessClick(){
    if(!hasAllPlants()){
        const confirm = document.getElementById('endlessConfirm');
        if(confirm) confirm.classList.add('open');
        return;
    }
    startEndless();
}

function startEndless(){
    if(endlessActive) return;
    endlessActive = true;
    endlessTime = 0;
    endlessWave = 0;
    dayPhase = 0;
    dayTimer = 0;
    fogActive = false;
    fogTimer = 0;
    fogCooldown = 20;

    const menu = document.getElementById('menuOverlay');
    if(menu) menu.classList.add('hidden');
    const locOverlay = document.getElementById('locationsOverlay');
    if(locOverlay) locOverlay.classList.remove('open');

    const g = window.__game;
    if(!g) return;
    g.locationId = 'endless';
    g.levelNum = 1;
    g.startGame();
    if(g.audioManager && g.audioManager.musicEnabled) g.audioManager.playBackground();

    endlessInterval = setInterval(endlessTick, 1000);
    endlessSpawnTimer = setInterval(endlessSpawn, 1000);
}

function endlessTick(){
    if(!endlessActive) return;
    endlessTime += 1;
    const wave = Math.floor(endlessTime / 15);
    if(wave !== endlessWave){
        endlessWave = wave;
    }

    if(fogActive){
        fogTimer -= 1;
        if(fogTimer <= 0){
            fogActive = false;
            if(fogOverlay) fogOverlay.style.opacity = 0;
            fogCooldown = 20 + Math.random() * 20;
        }
    } else {
        fogCooldown -= 1;
        if(fogCooldown <= 0){
            fogActive = true;
            fogTimer = 10 + Math.random() * 5;
            if(fogOverlay) fogOverlay.style.opacity = 1;
        }
    }

    dayTimer += 1;
    if(dayTimer >= 30){
        dayTimer = 0;
        dayPhase = (dayPhase + 1) % 2;
        if(dayOverlay){
            dayOverlay.style.opacity = dayPhase === 1 ? 0.55 : 0;
        }
    }
}

function getEndlessZombieType(){
    const t = endlessTime;
    if(t < 15) return 'normal';
    if(t < 30) return Math.random() < 0.5 ? 'cone' : 'normal';
    if(t < 45) return Math.random() < 0.33 ? 'micro' : (Math.random() < 0.5 ? 'cone' : 'normal');
    if(t < 60) return Math.random() < 0.25 ? 'kamikaze' : (Math.random() < 0.5 ? 'micro' : 'normal');
    return Math.random() < 0.15 ? 'giga' : (Math.random() < 0.4 ? 'kamikaze' : 'normal');
}

function endlessSpawn(){
    if(!endlessActive) return;
    const g = window.__game;
    if(!g || !g.gameRunning) return;
    const baseDelay = Math.max(1500, 5000 - endlessWave * 400);
    if(Math.random() * 1000 < 1000 / (baseDelay / 1000)) {
        spawnEndlessZombie();
    }
    if(endlessWave > 3 && Math.random() < 0.3) spawnEndlessZombie();
}

function spawnEndlessZombie(){
    const g = window.__game;
    if(!g) return;
    const row = Math.floor(Math.random() * g.rows);
    const type = getEndlessZombieType();
    window.__endlessForcedType = type;
    g.spawnZombie(row);
    window.__endlessForcedType = null;
}

window.Endless = {
    start: startEndless,
    updateButton: updateEndlessButton,
    isActive: () => endlessActive
};

window.addEventListener('load', () => {
    setTimeout(updateEndlessButton, 800);
    setTimeout(updateEndlessButton, 2000);
    if(window.Account && typeof window.Account.on === 'function'){
        window.Account.on(() => updateEndlessButton());
    }
});
})();
