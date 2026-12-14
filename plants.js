(function () {
    'use strict';

    const Game = window.Game;
    const IMAGES = window.IMAGES;
    const MINA_ARM_TIME = window.MINA_ARM_TIME;
    const MINA_DAMAGE = window.MINA_DAMAGE;
    const MINA_HP = window.MINA_HP;
    const MINA_DAMAGE_SECOND = window.MINA_DAMAGE_SECOND;
    const MINA_SECOND_HIT_DELAY = window.MINA_SECOND_HIT_DELAY;
    const EGG_KRUMI_CHANCE = window.EGG_KRUMI_CHANCE;
    const USHLEPOK_CHEW_TIME = window.USHLEPOK_CHEW_TIME;
    const USHLEPOK_BITE_TIME = window.USHLEPOK_BITE_TIME;
    const USHLEPOK_SHOOT_DELAY = window.USHLEPOK_SHOOT_DELAY;
    const USHLEPOK_SHOOT_DAMAGE = window.USHLEPOK_SHOOT_DAMAGE;
    const USHLEPOK_RANGE_CELLS = window.USHLEPOK_RANGE_CELLS;

    function getUpgrades() {
        if (window.Account && window.Account.data && window.Account.data.upgrades) {
            return window.Account.data.upgrades;
        }
        return { damage: {}, health: {}, cooldown: 0, chew: 0, boom: 0 };
    }

    function getDamageBonus(type) {
        const up = getUpgrades();
        const cards = (up.damage && up.damage[type]) ? up.damage[type] : 0;
        return cards * 10;
    }

    function getHealthBonus(type) {
        const up = getUpgrades();
        const cards = (up.health && up.health[type]) ? up.health[type] : 0;
        if (type === 'egg') return cards * 200;
        return cards * 25;
    }

    function getChewReduction() {
        const up = getUpgrades();
        return Math.min(0.6, (up.chew || 0) * 0.15);
    }

    function getBoomLevel() {
        const up = getUpgrades();
        return up.boom || 0;
    }

    Game.prototype.plantOnCell = function (row, col, type) {
        const cell = this.dom.lawn.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        const plant = document.createElement('img');
        let imgSrc;
        let plantData;

        const dmgBonus = getDamageBonus(type);
        const hpBonus = getHealthBonus(type);

        if (type === 'sunflower') {
            imgSrc = IMAGES.sunflower;
            plantData = { type: 'sunflower', element: plant, lastShot: 0, lastSun: Date.now(), hp: 100 + hpBonus, maxHp: 100 + hpBonus, firstSunDelay: 5000 + Math.random() * 2000, firstSunDone: false, isShooting: false, row, col, dmgBonus };
        } else if (type === 'peashooter') {
            imgSrc = IMAGES.peashooter;
            plant.onerror = function () { this.src = IMAGES.peashooter_fallback; };
            plantData = { type: 'peashooter', element: plant, lastShot: 0, lastSun: Date.now(), hp: 100 + hpBonus, maxHp: 100 + hpBonus, firstSunDelay: 0, firstSunDone: true, isShooting: false, row, col, originalSrc: imgSrc, dmgBonus };
        } else if (type === 'egg') {
            const isKrumi = Math.random() < EGG_KRUMI_CHANCE;
            imgSrc = isKrumi ? IMAGES.krumi1 : IMAGES.egg;
            plantData = { type: 'egg', element: plant, lastShot: 0, lastSun: Date.now(), hp: 4000 + hpBonus, maxHp: 4000 + hpBonus, firstSunDelay: 0, firstSunDone: true, isShooting: false, phase: 1, row, col, isKrumi, dmgBonus };
        } else if (type === 'ushlepok') {
            imgSrc = IMAGES.ushlepok_idle;
            plantData = {
                type: 'ushlepok', element: plant, hp: 300 + hpBonus, maxHp: 300 + hpBonus, row, col,
                state: 'idle', chewEndTime: 0, originalSrc: imgSrc, dmgBonus
            };
        } else if (type === 'mina') {
            imgSrc = IMAGES.mina_sleep;
            plantData = {
                type: 'mina', element: plant, hp: MINA_HP + hpBonus, maxHp: MINA_HP + hpBonus, row, col,
                armed: false, armTime: Date.now() + MINA_ARM_TIME, exploded: false, dmgBonus
            };
        }

        plant.src = imgSrc;
        plant.className = 'plant' + (type === 'ushlepok' ? ' ushlepok' : '') + (type === 'mina' ? ' mina mina-sleep' : '');
        cell.appendChild(plant);
        cell.classList.add('occupied');
        this.plants[row][col] = plantData;
    };

    Game.prototype.updateEggPhase = function (plantData, row, col) {
        if (plantData.type !== 'egg') return;
        const ratio = plantData.hp / plantData.maxHp;
        let newPhase;
        if (plantData.hp <= 0) newPhase = 4;
        else if (ratio > 0.66) newPhase = 1;
        else if (ratio > 0.33) newPhase = 2;
        else newPhase = 3;

        if (newPhase !== plantData.phase) {
            plantData.phase = newPhase;
            const el = plantData.element;
            if (plantData.isKrumi) {
                if (newPhase === 1) { el.src = IMAGES.krumi1; el.classList.remove('egg-black'); }
                else if (newPhase === 2) { el.src = IMAGES.krumi2; el.classList.remove('egg-black'); }
                else if (newPhase === 3) { el.src = IMAGES.krumi3; el.classList.add('egg-black'); }
                else if (newPhase === 4) { el.src = IMAGES.krumi4; el.classList.add('egg-black'); }
            } else {
                el.classList.remove('egg-black');
                if (newPhase === 1) { el.src = IMAGES.egg; el.classList.remove('phase-2', 'phase-3'); }
                else if (newPhase === 2) { el.src = IMAGES.egg_cracked; el.classList.add('phase-2'); el.classList.remove('phase-3'); }
                else if (newPhase === 3) { el.src = IMAGES.egg_broken; el.classList.remove('phase-2'); el.classList.add('phase-3'); }
                else if (newPhase === 4) { el.src = IMAGES.egg_dead; el.classList.remove('phase-2', 'phase-3'); }
            }
        }
    };

    Game.prototype.spawnParticle = function (row, col) {
        const cell = this.dom.lawn.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        if (!cell) return;
        const particle = document.createElement('img');
        particle.src = IMAGES.particle;
        particle.className = 'particle';
        const offsetX = (Math.random() - 0.5) * 30;
        const offsetY = (Math.random() - 0.5) * 30;
        particle.style.left = `calc(50% + ${offsetX}px)`;
        particle.style.top = `calc(50% + ${offsetY}px)`;
        particle.style.setProperty('--tx', (Math.random() - 0.5) * 80 + 'px');
        particle.style.setProperty('--ty', (Math.random() - 0.5) * 80 - 30 + 'px');
        cell.appendChild(particle);
        setTimeout(() => { if (particle.parentNode) particle.remove(); }, 800);
    };

    Game.prototype.spawnSunFromPlant = function (row, col) {
        if (!this.gameRunning) return;
        const plantData = this.plants[row][col];
        if (!plantData || plantData.type !== 'sunflower') return;
        plantData.element.classList.add('sun-flash');
        setTimeout(() => {
            if (!this.gameRunning || !plantData.element.parentNode) return;
            const sun = document.createElement('img');
            sun.src = IMAGES.sun;
            sun.className = 'sun';
            const plantRect = plantData.element.getBoundingClientRect();
            const rowElement = document.querySelector(`.row[data-row="${row}"]`);
            const rowRect = rowElement.getBoundingClientRect();
            const sunX = plantRect.left - rowRect.left + plantRect.width / 2 - 30;
            const sunY = plantRect.top - rowRect.top + plantRect.height / 2 - 30;
            sun.style.left = `${sunX}px`;
            sun.style.top = `${sunY}px`;
            sun.style.cursor = 'pointer';
            sun.addEventListener('click', (e) => { e.stopPropagation(); this.collectSun(sun); });
            rowElement.appendChild(sun);
            this.suns.push(sun);
            setTimeout(() => {
                if (sun.parentNode) {
                    sun.classList.add('sun-fade-out');
                    setTimeout(() => { if (sun.parentNode) sun.remove(); }, 500);
                }
            }, 2000);
        }, 1500);
        setTimeout(() => { if (plantData.element) plantData.element.classList.remove('sun-flash'); }, 1500);
    };

    Game.prototype.shootProjectile = function (row, col) {
        if (!this.gameRunning) return;
        const plantData = this.plants[row][col];
        if (!plantData) return;
        const originalSrc = plantData.originalSrc || IMAGES.peashooter;
        plantData.element.src = IMAGES.peashooter_shoot;
        plantData.element.onerror = function () { this.src = IMAGES.peashooter_fallback; };
        setTimeout(() => {
            if (plantData.element.parentNode) {
                plantData.element.src = originalSrc;
                plantData.element.onerror = function () { this.src = IMAGES.peashooter_fallback; };
            }
        }, 1030);

        setTimeout(() => {
            if (!this.gameRunning) return;
            const projectile = document.createElement('img');
            projectile.src = IMAGES.projectile;
            projectile.className = 'projectile';
            const centerX = col * this.cellWidth + this.cellWidth / 2 + 10;
            const centerY = this.cellHeight / 2;
            projectile.style.left = `${centerX}px`;
            projectile.style.top = `${centerY - 14}px`;
            const rowElement = document.querySelector(`.row[data-row="${row}"]`);
            rowElement.appendChild(projectile);
            const projectileObj = { row, x: centerX, element: projectile, active: true, damage: 20 + (plantData.dmgBonus || 0) };
            this.projectiles.push(projectileObj);

            const interval = setInterval(() => {
                if (!projectileObj.active || !this.gameRunning) { clearInterval(interval); return; }
                projectileObj.x += 8;
                projectileObj.element.style.left = `${projectileObj.x}px`;
                this.zombies.forEach(zombie => {
                    if (zombie.row === row && zombie.alive && Math.abs(projectileObj.x - zombie.x) < 30) {
                        projectileObj.active = false;
                        projectileObj.element.remove();
                        this.audioManager.playSound('hit');
                        this.flashElement(zombie.element, 'flash-white', 300);
                        this.damageZombie(zombie, projectileObj.damage);
                    }
                });
                if (projectileObj.x > 1300) {
                    projectileObj.active = false;
                    projectileObj.element.remove();
                    clearInterval(interval);
                }
            }, 30);
            this.intervals.push(interval);
        }, 500);
    };

    Game.prototype.ushlepokShoot = function (row, col) {
        if (!this.gameRunning) return;
        const plantData = this.plants[row][col];
        if (!plantData || plantData.type !== 'ushlepok') return;
        plantData.element.src = IMAGES.ushlepok_shoot;
        setTimeout(() => {
            if (plantData.element.parentNode && plantData.state === 'shoot') {
                plantData.element.src = IMAGES.ushlepok_idle;
            }
        }, 1500);

        setTimeout(() => {
            if (!this.gameRunning) return;
            const projectile = document.createElement('img');
            projectile.src = IMAGES.projectile;
            projectile.className = 'projectile';
            const centerX = col * this.cellWidth + this.cellWidth / 2 + 10;
            const centerY = this.cellHeight / 2;
            projectile.style.left = `${centerX}px`;
            projectile.style.top = `${centerY - 14}px`;
            const rowElement = document.querySelector(`.row[data-row="${row}"]`);
            rowElement.appendChild(projectile);
            const projectileObj = { row, x: centerX, element: projectile, active: true, damage: USHLEPOK_SHOOT_DAMAGE + (plantData.dmgBonus || 0) };
            this.projectiles.push(projectileObj);

            const interval = setInterval(() => {
                if (!projectileObj.active || !this.gameRunning) { clearInterval(interval); return; }
                projectileObj.x += 8;
                projectileObj.element.style.left = `${projectileObj.x}px`;
                this.zombies.forEach(zombie => {
                    if (zombie.row === row && zombie.alive && Math.abs(projectileObj.x - zombie.x) < 30) {
                        projectileObj.active = false;
                        projectileObj.element.remove();
                        this.audioManager.playSound('hit');
                        this.flashElement(zombie.element, 'flash-white', 300);
                        this.damageZombie(zombie, projectileObj.damage);
                    }
                });
                if (projectileObj.x > 1300) {
                    projectileObj.active = false;
                    projectileObj.element.remove();
                    clearInterval(interval);
                }
            }, 30);
            this.intervals.push(interval);
        }, USHLEPOK_SHOOT_DELAY);
    };

    Game.prototype.checkUshlepoks = function () {
        const now = Date.now();
        const chewReduction = getChewReduction();
        const chewTime = USHLEPOK_CHEW_TIME * (1 - chewReduction);
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const plant = this.plants[r][c];
                if (!plant || plant.type !== 'ushlepok') continue;

                if (plant.state === 'idle') {
                    for (const zombie of this.zombies) {
                        if (!zombie.alive || zombie.row !== r) continue;
                        const plantX = c * this.cellWidth;
                        const zombieX = zombie.x;
                        const dist = zombieX - plantX;
                        if (dist >= 0 && dist <= USHLEPOK_RANGE_CELLS * this.cellWidth) {
                            plant.state = 'bite';
                            plant.element.src = IMAGES.ushlepok_bite;
                            const capturedZombie = zombie;
                            setTimeout(() => {
                                if (this.plants[r][c] !== plant) return;
                                if (capturedZombie.alive) {
                                    capturedZombie.alive = false;
                                    if (capturedZombie.damageInterval) clearInterval(capturedZombie.damageInterval);
                                    if (capturedZombie.element.parentNode) capturedZombie.element.remove();
                                    const idx = this.zombies.indexOf(capturedZombie);
                                    if (idx > -1) this.zombies.splice(idx, 1);
                                    if (window.Tickets) window.Tickets.onZombieKilled(capturedZombie.row, capturedZombie.x);
                                    this.killedZombies++;
                                    this.updateProgressBar();
                                }
                                plant.state = 'chew';
                                plant.element.src = IMAGES.ushlepok_chew;
                                plant.chewEndTime = Date.now() + chewTime;
                            }, USHLEPOK_BITE_TIME);
                            break;
                        }
                    }
                } else if (plant.state === 'chew') {
                    if (now >= plant.chewEndTime) {
                        plant.state = 'shoot';
                        this.ushlepokShoot(r, c);
                        setTimeout(() => {
                            if (this.plants[r][c] === plant && plant.state === 'shoot') {
                                plant.state = 'idle';
                                plant.element.src = IMAGES.ushlepok_idle;
                            }
                        }, 1500);
                    }
                }
            }
        }
    };

    Game.prototype.checkPeashooters = function () {
        const now = Date.now();
        for (let r = 0; r < this.rows; r++) {
            const hasZombie = this.zombies.some(z => z.row === r && z.alive && z.hasEntered);
            if (hasZombie) {
                for (let c = 0; c < this.cols; c++) {
                    if (this.plants[r][c] && this.plants[r][c].type === 'peashooter') {
                        if (now - this.plants[r][c].lastShot >= 1500) {
                            this.plants[r][c].lastShot = now;
                            this.shootProjectile(r, c);
                        }
                    }
                }
            }
        }
    };

    Game.prototype.checkSunflowers = function () {
        const now = Date.now();
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const plant = this.plants[r][c];
                if (plant && plant.type === 'sunflower') {
                    if (!plant.firstSunDone) {
                        if (now - plant.lastSun >= plant.firstSunDelay) {
                            plant.firstSunDone = true;
                            plant.lastSun = now;
                            this.spawnSunFromPlant(r, c);
                        }
                    } else if (now - plant.lastSun >= 24000) {
                        plant.lastSun = now;
                        this.spawnSunFromPlant(r, c);
                    }
                }
            }
        }
    };

    Game.prototype.explodeMina = function (row, col, mina) {
        if (mina.exploded) return;
        mina.exploded = true;

        const cell = this.dom.lawn.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        const explosion = document.createElement('img');
        explosion.src = IMAGES.explosion;
        explosion.className = 'explosion';
        if (cell) {
            explosion.style.left = '50%';
            explosion.style.top = '50%';
            cell.appendChild(explosion);
            setTimeout(() => { if (explosion.parentNode) explosion.remove(); }, 800);
        }

        this.audioManager.playSound('boom');

        const boomLevel = getBoomLevel();

        let offsets;
        if (boomLevel >= 2) {
            offsets = [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
        } else if (boomLevel >= 1) {
            offsets = [[0,0],[-1,0],[1,0],[0,-1],[0,1]];
        } else {
            offsets = [[0,0]];
        }

        const hitZombies = () => {
            this.zombies.slice().forEach(zombie => {
                if (!zombie.alive) return;
                const zombieCol = Math.floor(zombie.x / this.cellWidth);
                const rowDiff = zombie.row - row;
                for (const [dr, dc] of offsets) {
                    if (rowDiff === dr && zombieCol === col + dc) {
                        this.damageZombie(zombie, 99999);
                        break;
                    }
                }
            });
        };

        hitZombies();

        if (mina.element && mina.element.parentNode) mina.element.remove();
        this.plants[row][col] = null;
        if (cell) cell.classList.remove('occupied');
    };

    Game.prototype.checkMinas = function () {
        const now = Date.now();
        const boomLevel = getBoomLevel();
        const armReduction = boomLevel >= 3 ? 0.5 : 1;
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const mina = this.plants[r][c];
                if (!mina || mina.type !== 'mina' || mina.exploded) continue;

                if (!mina.armed) {
                    const armTime = mina.armStartTime || (mina.armTime - MINA_ARM_TIME * armReduction);
                    if (!mina.armStartTime) mina.armStartTime = armTime;
                    if (now >= mina.armStartTime + MINA_ARM_TIME * armReduction) {
                        mina.armed = true;
                        mina.element.src = IMAGES.mina_armed;
                        mina.element.classList.remove('mina-sleep');
                        mina.element.classList.add('mina-armed');
                    }
                    continue;
                }

                for (const zombie of this.zombies) {
                    if (!zombie.alive || zombie.row !== r) continue;
                    const zombieCol = Math.floor(zombie.x / this.cellWidth);
                    if (zombieCol === c) {
                        this.explodeMina(r, c, mina);
                        break;
                    }
                }
            }
        }
    };
})();
