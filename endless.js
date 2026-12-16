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
let killsOverlay = null;
let timeOverlay = null;
let endlessInterval = null;
let endlessSpawnTimer = null;
let lastKilled = 0;

function ensureEndlessOverlays(){
    const gc = document.getElementById('gameContainer');
    if(!fogOverlay){
        const fog = document.createElement('div'); fog.id = 'endlessFog';
        fog.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2000;opacity:0;transition:opacity 2s;background:linear-gradient(180deg, rgba(160,160,160,0.75) 0%, rgba(120,120,120,0.55) 50%, rgba(90,90,90,0.75) 100%)';
        gc.appendChild(fog);
        fogOverlay = fog;
    }
    if(!dayOverlay){
        const day = document.createElement('div'); day.id = 'endlessDay';
        day.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1999;opacity:0;transition:opacity 3s;background:#000';
        gc.appendChild(day);
        dayOverlay = day;
    }
    if(!killsOverlay){
        const kills = document.createElement('div'); kills.id = 'endlessKills';
        kills.style.cssText = 'position:absolute;bottom:14px;right:18px;z-index:2600;pointer-events:none;color:#fff;font:bold 26px Arial,sans-serif;text-shadow:0 0 8px #000,0 2px 4px #000;background:rgba(0,0,0,0.45);padding:6px 14px;border-radius:10px;border:2px solid rgba(255,255,255,0.35)';
        kills.textContent = '💀 0';
        gc.appendChild(kills);
        killsOverlay = kills;
    }
    if(!timeOverlay){
        const time = document.createElement('div'); time.id = 'endlessTime';
        time.style.cssText = 'position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:2600;pointer-events:none;color:#fff;font:bold 28px Arial,sans-serif;text-shadow:0 0 8px #000,0 2px 4px #000;background:rgba(0,0,0,0.45);padding:6px 16px;border-radius:10px;border:2px solid rgba(255,255,255,0.35)';
        time.textContent = '⏱ 00:00';
        gc.appendChild(time);
        timeOverlay = time;
    }
}

function formatTime(sec){
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function hideEndlessHud(){
    if(killsOverlay) killsOverlay.style.display = 'none';
    if(timeOverlay) timeOverlay.style.display = 'none';
    if(fogOverlay) fogOverlay.style.opacity = 0;
    if(dayOverlay) dayOverlay.style.opacity = 0;
}

function showEndlessHud(){
    if(killsOverlay) killsOverlay.style.display = 'block';
    if(timeOverlay) timeOverlay.style.display = 'block';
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
    lastKilled = 0;

    ensureEndlessOverlays();
    showEndlessHud();
    if(killsOverlay) killsOverlay.textContent = '💀 0';
    if(timeOverlay) timeOverlay.textContent = '⏱ 00:00';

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

    if(g.dom && g.dom.progressContainer) g.dom.progressContainer.style.display = 'none';

    endlessInterval = setInterval(endlessTick, 1000);
    endlessSpawnTimer = setInterval(endlessSpawn, 1000);
}

function stopEndless(){
    endlessActive = false;
    if(endlessInterval){ clearInterval(endlessInterval); endlessInterval = null; }
    if(endlessSpawnTimer){ clearInterval(endlessSpawnTimer); endlessSpawnTimer = null; }
    hideEndlessHud();
    const gc = document.getElementById('gameContainer');
    if(gc){
        const c = gc.querySelector('#gameOverScreen');
        if(c) c.style.zIndex = '';
    }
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

    if(timeOverlay) timeOverlay.textContent = '⏱ ' + formatTime(endlessTime);

    const g = window.__game;
    if(g){
        const k = g.killedZombies || 0;
        if(k !== lastKilled){
            lastKilled = k;
            if(killsOverlay) killsOverlay.textContent = '💀 ' + k;
        }
        if(g.dom && g.dom.progressContainer) g.dom.progressContainer.style.display = 'none';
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

function patchGameOver(){
    if(!window.Game || !window.Game.prototype) return;
    if(window.Game.prototype.__endlessPatched) return;
    window.Game.prototype.__endlessPatched = true;
    const origGameOver = window.Game.prototype.gameOver;
    if(typeof origGameOver === 'function'){
        window.Game.prototype.gameOver = function(){
            if(this.locationId === 'endless'){
                endlessActive = false;
                if(endlessInterval){ clearInterval(endlessInterval); endlessInterval = null; }
                if(endlessSpawnTimer){ clearInterval(endlessSpawnTimer); endlessSpawnTimer = null; }
                hideEndlessHud();
                this.gameRunning = false;
                this.stopAllTimers();
                if(this.audioManager){ this.audioManager.stopBackground(); this.audioManager.playSound('gameover'); }
                if(this.dom.lawnContainer) this.dom.lawnContainer.style.display = 'none';
                if(this.dom.topBar) this.dom.topBar.style.display = 'none';
                if(this.dom.toolsPanel) this.dom.toolsPanel.style.display = 'none';
                const go = this.dom.gameOverScreen;
                if(go) go.classList.remove('hidden');
                this._gameOverTimeout = setTimeout(() => {
                    if(go && !go.classList.contains('hidden')){
                        go.classList.add('hidden');
                        this.returnToMenu();
                    }
                }, 4000);
                return;
            }
            return origGameOver.apply(this, arguments);
        };
    }
    const origReturn = window.Game.prototype.returnToMenu;
    if(typeof origReturn === 'function'){
        window.Game.prototype.returnToMenu = function(){
            if(endlessActive || this.locationId === 'endless'){
                stopEndless();
            }
            const res = origReturn.apply(this, arguments);
            if(killsOverlay) killsOverlay.style.display = 'none';
            if(timeOverlay) timeOverlay.style.display = 'none';
            return res;
        };
    }
}

window.Endless = {
    start: startEndless,
    stop: stopEndless,
    isActive: () => endlessActive
};

window.addEventListener('load', () => {
    setTimeout(patchGameOver, 200);
    setTimeout(patchGameOver, 800);
});
})();
