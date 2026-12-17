(function () {
'use strict';
const Game = window.Game, IMAGES = window.IMAGES;
const TYPES = {
  giga: { hp:3000, speed:0.33, bite:1000, scale:1.4, walk:IMAGES.giga, eat:IMAGES.giga_attack, coin:0.35 },
  micro: { hp:60, speed:0.69, bite:15, scale:0.5, walk:IMAGES.micro, eat:IMAGES.micro_eat, coin:0.08 },
  kamikaze: { hp:500, speed:0.27, bite:50, scale:1, walk:IMAGES.kamikaze, eat:IMAGES.kamikaze, coin:0.10 }
};

function customZombieCfg(type) {
  const list = window.__customZombiesConfig;
  if (!Array.isArray(list)) return null;
  return list.find(z => z && (z.name === type || z.id === type)) || null;
}

function chooseType(game) {
  if (game && game.locationId === 'endless' && window.__endlessForcedType) {
    return window.__endlessForcedType;
  }
  if (game && game.locationId === 'custom') {
    const spawnTypes = window.__customSpawnTypes;
    if (Array.isArray(spawnTypes) && spawnTypes.length > 0) {
      return spawnTypes[Math.floor(Math.random() * spawnTypes.length)];
    }
    if (Array.isArray(spawnTypes) && spawnTypes.length === 0) {
      return null;
    }
    const lv = window.__customLevel;
    if (lv && Array.isArray(lv.mapZombieTypes) && lv.mapZombieTypes.length > 0) {
      return lv.mapZombieTypes[Math.floor(Math.random() * lv.mapZombieTypes.length)];
    }
    return 'normal';
  }
  const available = (window.Locations && game.locationId) ? window.Locations.getZoneZombies(game.locationId) : ['normal', 'cone'];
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
  const row = Number.isInteger(forcedRow) ? forcedRow : Math.floor(Math.random() * this.rows);
  const type = chooseType(this);
  if (!type) return;

  const cfg = TYPES[type];
  const isCone = type === 'cone';

  let custom = null;
  if (this.locationId === 'custom') {
    custom = customZombieCfg(type);
  }

  const img = document.createElement('img');
  let spriteSrc = cfg ? cfg.walk : (isCone ? IMAGES.cone_zombie : IMAGES.zombie);
  if (custom && custom.sprite) spriteSrc = custom.sprite;
  img.src = spriteSrc;
  img.className = 'zombie zombie-' + type;

  let baseW = 110 * (cfg ? cfg.scale : 1);
  let baseH = 140 * (cfg ? cfg.scale : 1);
  if (custom) {
    if (custom.sizeX) baseW = custom.sizeX;
    if (custom.sizeY) baseH = custom.sizeY;
  }
  img.style.width = baseW + 'px';
  img.style.height = baseH + 'px';

  const rowEl = document.querySelector(`.row[data-row="${row}"]`);
  if (!rowEl) return;
  const startX = this.cols * this.cellWidth + this.cellWidth * 2;
  img.style.left = startX + 'px';
  img.style.top = (this.cellHeight / 2 - (custom ? (custom.sizeY || 140) : (cfg ? 70 * cfg.scale : 70))) + 'px';
  rowEl.appendChild(img);

  let hp;
  if (custom && custom.hp) hp = custom.hp;
  else hp = cfg ? cfg.hp : (isCone ? window.CONE_HP : window.ZOMBIE_HP);

  let speed;
  if (custom && custom.speed) speed = custom.speed;
  else speed = cfg ? cfg.speed : 0.67;

  let bite;
  if (custom && custom.damage) bite = custom.damage;
  else if (cfg) bite = cfg.bite;
  else bite = (isCone ? 25 : 25);

  let isKamikaze = (type === 'kamikaze');
  if (custom && custom.kamikaze) isKamikaze = true;

  const obj = {
    id: Date.now() + Math.random(),
    row,
    x: startX,
    hp,
    maxHp: hp,
    hasCone: isCone,
    type,
    config: cfg || null,
    customConfig: custom || null,
    element: img,
    alive: true,
    speed,
    bite,
    isKamikaze,
    eating: false,
    damageInterval: null,
    eatingPlantCol: -1,
    hasEntered: false
  };
  this.zombies.push(obj);
  this.moveZombie(obj);
};

Game.prototype.onConeDestroyed = function (z) {
  z.hasCone = false;
  if (z.customConfig && z.customConfig.sprite) {
    z.element.src = z.eating ? (z.customConfig.eatSprite || z.customConfig.sprite) : z.customConfig.sprite;
  } else {
    z.element.src = z.eating ? IMAGES.zombie_eat : IMAGES.zombie;
  }
};

Game.prototype.moveZombie = function (z) {
  if (!z.alive || !this.gameRunning) return;
  const timer = setInterval(() => {
    if (!z.alive || !this.gameRunning) { clearInterval(timer); return; }
    if (!z.hasEntered && z.x <= (this.cols - 1) * this.cellWidth + this.cellWidth) {
      z.hasEntered = true;
      if (!this.firstZombieEntered) {
        this.firstZombieEntered = true;
        this.audioManager.playSound('zombie');
      }
    }
    let plantCol = -1;
    for (let c = 0; c < this.cols; c++) {
      if (!this.plants[z.row][c]) continue;
      const left = c * this.cellWidth, width = this.cellWidth;
      const hitW = z.customConfig ? (z.customConfig.sizeX || 110) : (110 * (z.config ? z.config.scale : 1));
      if (z.x + hitW > left && z.x < left + width) { plantCol = c; break; }
    }
    if (plantCol >= 0) {
      if (!z.eating) {
        z.eating = true;
        z.eatingPlantCol = plantCol;
        if (z.customConfig && z.customConfig.eatSprite) {
          z.element.src = z.customConfig.eatSprite;
        } else if (z.customConfig && z.customConfig.sprite) {
          z.element.src = z.customConfig.sprite;
        } else {
          z.element.src = z.config ? z.config.eat : (z.hasCone ? IMAGES.cone_zombie_eat : IMAGES.zombie_eat);
        }
        if (z.isKamikaze) {
          this.kamikazeExplode(z);
          return;
        }
        this.startEating(z, plantCol);
      }
    } else {
      if (z.eating) {
        z.eating = false;
        z.eatingPlantCol = -1;
        clearInterval(z.damageInterval);
        if (z.customConfig && z.customConfig.sprite) {
          z.element.src = z.customConfig.sprite;
        } else {
          z.element.src = z.config ? z.config.walk : (z.hasCone ? IMAGES.cone_zombie : IMAGES.zombie);
        }
      }
      z.x -= z.speed;
      z.element.style.left = z.x + 'px';
    }
    if (z.x < 0) {
      const mower = this.mowers.find(m => m.row === z.row && !m.used);
      if (mower) this.activateMower(z.row);
      else if (z.x < -this.cellWidth * 2) { this.gameOver(); clearInterval(timer); }
    }
  }, 50);
  this.intervals.push(timer);
};

Game.prototype.startEating = function (z, col) {
  if (z.damageInterval) clearInterval(z.damageInterval);
  z.damageInterval = setInterval(() => {
    if (!z.alive || !this.gameRunning) { clearInterval(z.damageInterval); return; }
    const plant = this.plants[z.row][col];
    if (!plant) {
      z.eating = false;
      z.eatingPlantCol = -1;
      clearInterval(z.damageInterval);
      if (z.customConfig && z.customConfig.sprite) z.element.src = z.customConfig.sprite;
      else z.element.src = z.config ? z.config.walk : (z.hasCone ? IMAGES.cone_zombie : IMAGES.zombie);
      return;
    }
    this.audioManager.playChomp();
    let dmg;
    if (z.customConfig && z.customConfig.damage) dmg = z.customConfig.damage;
    else if (z.config) dmg = z.config.bite;
    else dmg = (plant.type === 'egg' ? 50 : 25);
    plant.hp -= dmg;
    if (plant.type === 'egg') {
      this.updateEggPhase(plant, z.row, col);
      this.spawnParticle(z.row, col);
    } else {
      this.flashElement(plant.element, 'flash-white', 300);
    }
    if (plant.type === 'mina' && plant.armed) {
      this.explodeMina(z.row, col, plant);
      return;
    }
    if (plant.hp <= 0) {
      plant.element.remove();
      this.plants[z.row][col] = null;
      const cell = document.querySelector(`.cell[data-row="${z.row}"][data-col="${col}"]`);
      if (cell) cell.classList.remove('occupied');
      z.eating = false;
      z.eatingPlantCol = -1;
      clearInterval(z.damageInterval);
      if (z.customConfig && z.customConfig.sprite) z.element.src = z.customConfig.sprite;
      else z.element.src = z.config ? z.config.walk : IMAGES.zombie;
    }
  }, 1000);
  this.intervals.push(z.damageInterval);
};

Game.prototype.kamikazeExplode = function (z) {
  if (!z.alive || z.exploded) return;
  z.exploded = true;
  if (z.damageInterval) clearInterval(z.damageInterval);

  const cc = z.customConfig || {};
  const radiusCells = cc.explodeRadius ? Math.max(1, Math.round(cc.explodeRadius / (this.cellWidth || 80))) : 1;
  const explodeDamage = cc.explodeDamage || 999999;
  const explodeCount = cc.explodeCount || 1;

  const row = z.row;
  const col = Math.max(0, Math.min(this.cols - 1, Math.floor(z.x / this.cellWidth)));

  for (let i = 0; i < explodeCount; i++) {
    setTimeout(() => {
      const explosion = document.createElement('img');
      explosion.src = IMAGES.explosion;
      explosion.className = 'explosion';
      explosion.style.position = 'absolute';
      explosion.style.width = (this.cellWidth * 2) + 'px';
      explosion.style.height = (this.cellHeight * 2) + 'px';
      explosion.style.left = (col * this.cellWidth - this.cellWidth / 2) + 'px';
      explosion.style.top = '0';
      explosion.style.zIndex = '30';
      const rowEl = document.querySelector(`.row[data-row="${row}"]`);
      if (rowEl) rowEl.appendChild(explosion);
      this.audioManager.playSound('boom');

      this.zombies.slice().forEach(other => {
        if (other !== z && other.alive && Math.abs(other.row - row) <= radiusCells &&
          Math.abs(other.x - z.x) <= this.cellWidth * (radiusCells + 0.5)) {
          this.damageZombie(other, explodeDamage);
        }
      });
      for (let r = Math.max(0, row - radiusCells); r <= Math.min(this.rows - 1, row + radiusCells); r++) {
        for (let c = Math.max(0, col - radiusCells); c <= Math.min(this.cols - 1, col + radiusCells); c++) {
          const plant = this.plants[r][c];
          if (!plant) continue;
          if (plant.element) plant.element.remove();
          this.plants[r][c] = null;
          const cell = document.querySelector(`.cell[data-row="${r}"][data-col="${c}"]`);
          if (cell) cell.classList.remove('occupied');
        }
      }
      setTimeout(() => explosion.remove(), 900);
    }, i * 300);
  }

  z.alive = false;
  if (z.damageInterval) clearInterval(z.damageInterval);
  if (z.config && Math.random() < z.config.coin && window.Account) window.Account.addCoins(1 + Math.floor(Math.random() * 3));
  if (window.Tickets) window.Tickets.onZombieKilled(z.row, z.x);
  z.element.remove();
  const idx = this.zombies.indexOf(z);
  if (idx >= 0) this.zombies.splice(idx, 1);
  this.killedZombies++;
  this.updateProgressBar();
};

Game.prototype.damageZombie = function (z, amount) {
  if (!z.alive) return;
  if (z.hasCone && !z.customConfig) {
    z.hp -= amount;
    if (z.hp <= window.ZOMBIE_HP) {
      z.hasCone = false;
      z.hp = window.ZOMBIE_HP;
      this.onConeDestroyed(z);
    }
  } else {
    z.hp -= amount;
  }
  if (z.hp <= 0) {
    if (z.isKamikaze) {
      const cc = z.customConfig || {};
      if (cc.explodeOnDeath !== false) {
        this.kamikazeExplode(z);
        return;
      }
    }
    z.alive = false;
    if (z.damageInterval) clearInterval(z.damageInterval);
    z.element.remove();
    const idx = this.zombies.indexOf(z);
    if (idx >= 0) this.zombies.splice(idx, 1);
    if (window.Tickets) window.Tickets.onZombieKilled(z.row, z.x);
    if (z.config && Math.random() < z.config.coin && window.Account) {
      window.Account.addCoins(1 + Math.floor(Math.random() * 3));
    }
    this.killedZombies++;
    this.updateProgressBar();
  }
};

Game.prototype.activateMower = function (row) {
  const mower = this.mowers.find(m => m.row === row);
  if (!mower || mower.active || mower.used) return;
  mower.active = true;
  mower.used = true;
  let x = -15;
  const timer = setInterval(() => {
    if (!this.gameRunning) { clearInterval(timer); return; }
    x += 10;
    mower.element.style.left = x + 'px';
    this.zombies.slice().forEach(z => {
      if (z.row === row && z.alive && z.x <= x + 40 && z.x >= x - 80) this.damageZombie(z, 999999);
    });
    if (x > 1300) { clearInterval(timer); mower.element.remove(); }
  }, 50);
  this.intervals.push(timer);
};
})();
