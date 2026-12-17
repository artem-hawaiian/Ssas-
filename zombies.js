(function () {
'use strict';
const Game = window.Game, IMAGES = window.IMAGES;
const TYPES = {
  giga: { hp:3000, speed:0.33, bite:1000, scale:1.4, walk:IMAGES.giga, eat:IMAGES.giga_attack, coin:0.35 },
  micro: { hp:60, speed:0.69, bite:15, scale:0.5, walk:IMAGES.micro, eat:IMAGES.micro_eat, coin:0.08 },
  kamikaze: { hp:500, speed:0.27, bite:50, scale:1, walk:IMAGES.kamikaze, eat:IMAGES.kamikaze, coin:0.10 }
};
function chooseType(game) {
  if(game && game.locationId === 'endless' && window.__endlessForcedType) {
    return window.__endlessForcedType;
  }
  if(game && game.locationId === 'custom'){
    if(window.__customGridZombies && window.__customGridZombies.length){
      const z = window.__customGridZombies.shift();
      if(z && z.type) return z.type;
    }
    const lv = window.__customLevel;
    if(lv && lv.settings && lv.settings.zombieCounts){
      const c = lv.settings.zombieCounts;
      const pool = [];
      for(const k of Object.keys(c)){
        for(let i=0;i<(c[k]||0);i++) pool.push(k);
      }
      if(pool.length) return pool[Math.floor(Math.random()*pool.length)];
    }
    return 'normal';
  }
  const available = (window.Locations && game.locationId) ? window.Locations.getZoneZombies(game.locationId) : ['normal','cone'];
  const isHawaii = game && game.locationId === 'loc2';
  const level = game && game.levelNum ? game.levelNum : 1;
  const gigaAllowed = available.includes('giga') && (!isHawaii || level >= 3);

  if (gigaAllowed) {
    if (isHawaii) return 'giga';
    if (Math.random() < 0.05) return 'giga';
  }
  const r2 = Math.random();
  if (r2 < 0.25) return available.includes('micro') ? 'micro' : 'normal';
  if (r2 < 0.45) return available.includes('kamikaze') ? 'kamikaze' : 'normal';
  if (r2 < 0.70) return available.includes('cone') ? 'cone' : 'normal';
  return 'normal';
}
Game.prototype.spawnZombie = function (forcedRow) {
  if (!this.gameRunning) return;
  const row = Number.isInteger(forcedRow) ? forcedRow : Math.floor(Math.random()*this.rows);
  const type = chooseType(this), cfg = TYPES[type];
  const isCone = type === 'cone';
  const img = document.createElement('img');
  img.src = cfg ? cfg.walk : (isCone ? IMAGES.cone_zombie : IMAGES.zombie);
  img.className = 'zombie zombie-' + type;
  img.style.width = (110 * (cfg ? cfg.scale : 1)) + 'px';
  img.style.height = (140 * (cfg ? cfg.scale : 1)) + 'px';
  const rowEl = document.querySelector(`.row[data-row="${row}"]`);
  if (!rowEl) return;
  const startX = this.cols*this.cellWidth + this.cellWidth*2;
  img.style.left = startX+'px';
  img.style.top = (this.cellHeight/2 - (cfg ? 70*cfg.scale : 70))+'px';
  rowEl.appendChild(img);
  const hp = cfg ? cfg.hp : (isCone ? window.CONE_HP : window.ZOMBIE_HP);
  const obj = { id:Date.now()+Math.random(), row, x:startX, hp, maxHp:hp,
    hasCone:isCone, type, config:cfg || null, element:img, alive:true,
    speed:cfg ? cfg.speed : 0.67, eating:false, damageInterval:null,
    eatingPlantCol:-1, hasEntered:false };
  this.zombies.push(obj); this.moveZombie(obj);
};
Game.prototype.onConeDestroyed = function(z) {
  z.hasCone=false; z.element.src=z.eating ? IMAGES.zombie_eat : IMAGES.zombie;
};
Game.prototype.moveZombie = function(z) {
  if (!z.alive || !this.gameRunning) return;
  const timer=setInterval(()=>{
    if (!z.alive || !this.gameRunning) { clearInterval(timer); return; }
    if (!z.hasEntered && z.x <= (this.cols-1)*this.cellWidth+this.cellWidth) {
      z.hasEntered=true;
      if (!this.firstZombieEntered) { this.firstZombieEntered=true; this.audioManager.playSound('zombie'); }
    }
    let plantCol=-1;
    for(let c=0;c<this.cols;c++) {
      if(!this.plants[z.row][c]) continue;
      const left=c*this.cellWidth, width=this.cellWidth;
      const hitW=110*(z.config?z.config.scale:1);
      if(z.x+hitW>left && z.x<left+width) { plantCol=c; break; }
    }
    if(plantCol>=0) {
      if(!z.eating) {
        z.eating=true; z.eatingPlantCol=plantCol;
        z.element.src=z.config ? z.config.eat : (z.hasCone?IMAGES.cone_zombie_eat:IMAGES.zombie_eat);
        if(z.type==='kamikaze') { this.kamikazeExplode(z); return; }
        this.startEating(z,plantCol);
      }
    } else {
      if(z.eating) { z.eating=false; z.eatingPlantCol=-1; clearInterval(z.damageInterval);
        z.element.src=z.config?z.config.walk:(z.hasCone?IMAGES.cone_zombie:IMAGES.zombie); }
      z.x-=z.speed; z.element.style.left=z.x+'px';
    }
    if(z.x<0) {
      const mower=this.mowers.find(m=>m.row===z.row&&!m.used);
      if(mower) this.activateMower(z.row);
      else if(z.x < -this.cellWidth * 2) { this.gameOver(); clearInterval(timer); }
    }
  },50);
  this.intervals.push(timer);
};
Game.prototype.startEating = function(z,col) {
  if(z.damageInterval) clearInterval(z.damageInterval);
  z.damageInterval=setInterval(()=>{
    if(!z.alive||!this.gameRunning){clearInterval(z.damageInterval);return;}
    const plant=this.plants[z.row][col];
    if(!plant){z.eating=false;z.eatingPlantCol=-1;clearInterval(z.damageInterval);z.element.src=z.config?z.config.walk:IMAGES.zombie;return;}
    this.audioManager.playChomp();
    plant.hp-=(z.config?z.config.bite:(plant.type==='egg'?50:25));
    if(plant.type==='egg'){this.updateEggPhase(plant,z.row,col);this.spawnParticle(z.row,col);}
    else this.flashElement(plant.element,'flash-white',300);
    if(plant.type==='mina'&&plant.armed){this.explodeMina(z.row,col,plant);return;}
    if(plant.hp<=0){
      plant.element.remove();this.plants[z.row][col]=null;
      const cell=document.querySelector(`.cell[data-row="${z.row}"][data-col="${col}"]`);
      if(cell)cell.classList.remove('occupied');
      z.eating=false;z.eatingPlantCol=-1;clearInterval(z.damageInterval);
      z.element.src=z.config?z.config.walk:IMAGES.zombie;
    }
  },1000);
  this.intervals.push(z.damageInterval);
};
Game.prototype.kamikazeExplode = function(z) {
  if(!z.alive || z.exploded) return;
  z.exploded=true;
  if(z.damageInterval) clearInterval(z.damageInterval);
  const row=z.row, col=Math.max(0,Math.min(this.cols-1,Math.floor(z.x/this.cellWidth)));
  const explosion=document.createElement('img');
  explosion.src=IMAGES.explosion; explosion.className='explosion';
  explosion.style.position='absolute'; explosion.style.width=(this.cellWidth*2)+'px';
  explosion.style.height=(this.cellHeight*2)+'px'; explosion.style.left=(col*this.cellWidth-this.cellWidth/2)+'px';
  explosion.style.top='0'; explosion.style.zIndex='30';
  const rowEl=document.querySelector(`.row[data-row="${row}"]`);
  if(rowEl)rowEl.appendChild(explosion);
  this.audioManager.playSound('boom');
  this.zombies.slice().forEach(other=>{
    if(other!==z && other.alive && Math.abs(other.row-row)<=1 &&
      Math.abs(other.x-z.x)<=this.cellWidth*1.5) this.damageZombie(other,999999);
  });
  for(let r=Math.max(0,row-1);r<=Math.min(this.rows-1,row+1);r++){
    for(let c=Math.max(0,col-1);c<=Math.min(this.cols-1,col+1);c++){
      const plant=this.plants[r][c]; if(!plant)continue;
      if(plant.element)plant.element.remove(); this.plants[r][c]=null;
      const cell=document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
      if(cell)cell.classList.remove('occupied');
    }
  }
  z.alive=false; if(z.damageInterval)clearInterval(z.damageInterval);
  if(z.config && Math.random()<z.config.coin && window.Account) window.Account.addCoins(1+Math.floor(Math.random()*3));
  if(z.config && window.Tickets) window.Tickets.onZombieKilled(z.row,z.x);
  z.element.remove(); const idx=this.zombies.indexOf(z);if(idx>=0)this.zombies.splice(idx,1);
  setTimeout(()=>explosion.remove(),900);
  this.killedZombies++; this.updateProgressBar();
};
Game.prototype.damageZombie = function(z,amount) {
  if(!z.alive)return;
  if(z.hasCone) {
    z.hp-=amount;
    if(z.hp<=window.ZOMBIE_HP){z.hasCone=false;z.hp=window.ZOMBIE_HP;this.onConeDestroyed(z);}
  } else z.hp-=amount;
  if(z.hp<=0) {
    if(z.type==='kamikaze'){this.kamikazeExplode(z);return;}
    z.alive=false;if(z.damageInterval)clearInterval(z.damageInterval);
    z.element.remove();const idx=this.zombies.indexOf(z);if(idx>=0)this.zombies.splice(idx,1);
    if(window.Tickets)window.Tickets.onZombieKilled(z.row,z.x);
    if(z.config && Math.random()<z.config.coin && window.Account){
      window.Account.addCoins(1+Math.floor(Math.random()*3));
    }
    this.killedZombies++;this.updateProgressBar();
  }
};
Game.prototype.activateMower = function(row) {
  const mower=this.mowers.find(m=>m.row===row);if(!mower||mower.active||mower.used)return;
  mower.active=true;mower.used=true;let x=-15;
  const timer=setInterval(()=>{
    if(!this.gameRunning){clearInterval(timer);return;}
    x+=10;mower.element.style.left=x+'px';
    this.zombies.slice().forEach(z=>{if(z.row===row&&z.alive&&z.x <= x + 40 && z.x >= x - 80)this.damageZombie(z,999999);});
    if(x>1300){clearInterval(timer);mower.element.remove();}
  },50);this.intervals.push(timer);
};
})();
