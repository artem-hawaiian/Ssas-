
(function () {
'use strict';
const Game = window.Game, IMAGES = window.IMAGES;
const TYPES = {
  giga: { hp:3000, speed:0.33, bite:1000, scale:1.4, walk:IMAGES.giga, eat:IMAGES.giga_attack, coin:0.35 },
  micro: { hp:60, speed:0.69, bite:15, scale:0.5, walk:IMAGES.micro, eat:IMAGES.micro_eat, coin:0.08 },
  kamikaze: { hp:500, speed:0.27, bite:50, scale:1, walk:IMAGES.kamikaze, eat:IMAGES.kamikaze, coin:0.10 }
};
function chooseType(game) {
  const available = (window.Locations && game.locationId) ? window.Locations.getZoneZombies(game.locationId) : ['normal','cone'];
  const roll = Math.random();
  if (roll < 0.05) return available.includes('giga') ? 'giga' : 'normal';
  if (roll < 0.25) return available.includes('micro') ? 'micro' : 'normal';
  if (roll < 0.37) return available.includes('kamikaze') ? 'kamikaze' : 'normal';
  if (roll < 0.65) return available.includes('cone') ? 'cone' : 'normal';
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
      else if(z.x < -this.cellWidth) { this.gameOver(); clearInterval(timer); }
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
      Math.abs(other.x-z.x)<=this.cellWidth*1
    ){
      other.hp=0; other.alive=false; other.element.remove();
      this.zombies.splice(this.zombies.indexOf(other),1);
    }
  });
  for(let r=Math.max(0,row-1);r<=Math.min(this.rows-1,row+1);r++){
    for(let c=Math.max(0,col-1);c<=Math.min(this.cols-1,col+1);c++){
      const p=this.plants[r][c];
      if(p){ p.hp-=500; if(p.hp<=0){p.element.remove();this.plants[r][c]=null;
        const cell=document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
        if(cell)cell.classList.remove('occupied');} }
    }
  }
  setTimeout(()=>explosion.remove(),600);
  z.alive=false; z.element.remove();
  this.zombies.splice(this.zombies.indexOf(z),1);
};
})();
