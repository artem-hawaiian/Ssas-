(function () {
    'use strict';

    const Game = window.Game;
    const IMAGES = window.IMAGES;
    const CONE_HP = window.CONE_HP;
    const ZOMBIE_HP = window.ZOMBIE_HP;

    Game.prototype.spawnZombie = function () {
        if (!this.gameRunning) return;

        const row = Math.floor(Math.random() * this.rows);
        const isCone = Math.random() < 0.35;
        const zombie = document.createElement('img');
        zombie.src = isCone ? IMAGES.cone_zombie : IMAGES.zombie;
        zombie.className = 'zombie';
        const rowElement = document.querySelector(`.row[data-row="${row}"]`);
        const logicalRowWidth = this.cols * this.cellWidth;

        const startX = logicalRowWidth + (this.cellWidth * 2);
        zombie.style.left = `${startX}px`;
        zombie.style.top = `${this.cellHeight / 2 - 70}px`;
        rowElement.appendChild(zombie);

        const zombieObj = {
            id: Date.now() + Math.random(),
            row,
            x: startX,
            hp: isCone ? CONE_HP : ZOMBIE_HP,
            maxHp: isCone ? CONE_HP : ZOMBIE_HP,
            hasCone: isCone,
            element: zombie,
            alive: true,
            speed: 0.67,
            eating: false,
            damageInterval: null,
            eatingPlantCol: -1,
            hasEntered: false
        };
        this.zombies.push(zombieObj);
        this.moveZombie(zombieObj);
    };

    Game.prototype.onConeDestroyed = function (zombie) {
        zombie.hasCone = false;
        const baseSrc = zombie.eating ? IMAGES.zombie_eat : IMAGES.zombie;
        zombie.element.src = baseSrc;
    };

    Game.prototype.moveZombie = function (zombie) {
        if (!zombie.alive || !this.gameRunning) return;
        const interval = setInterval(() => {
            if (!zombie.alive || !this.gameRunning) { clearInterval(interval); return; }

            if (!zombie.hasEntered) {
                const rightCol = this.cols - 1;
                const enterX = rightCol * this.cellWidth;
                if (zombie.x <= enterX + this.cellWidth) {
                    zombie.hasEntered = true;
                    if (!this.firstZombieEntered) {
                        this.firstZombieEntered = true;
                        this.audioManager.playSound('zombie');
                    }
                }
            }

            let hasPlant = false;
            for (let c = 0; c < this.cols; c++) {
                if (this.plants[zombie.row][c]) {
                    const plantX = c * this.cellWidth;
                    const zombieHitbox = { left: zombie.x, right: zombie.x + 110, top: 20, bottom: 120 };
                    if (zombieHitbox.right > plantX && zombieHitbox.left < plantX + this.cellWidth) {
                        hasPlant = true;
                        if (!zombie.eating) {
                            zombie.eating = true;
                            zombie.eatingPlantCol = c;
                            if (zombie.hasCone) {
                                zombie.element.src = IMAGES.cone_zombie_eat;
                            } else {
                                zombie.element.src = IMAGES.zombie_eat;
                            }
                            this.startEating(zombie, c);
                        }
                        break;
                    }
                }
            }

            if (!hasPlant) {
                if (zombie.eating) {
                    zombie.eating = false;
                    zombie.eatingPlantCol = -1;
                    if (zombie.damageInterval) clearInterval(zombie.damageInterval);
                    zombie.element.src = zombie.hasCone ? IMAGES.cone_zombie : IMAGES.zombie;
                }
                zombie.x -= zombie.speed;
                zombie.element.style.left = `${zombie.x}px`;
            }

            if (zombie.x < 0) {
                const mower = this.mowers.find(m => m.row === zombie.row && !m.used);
                if (mower) {
                    this.activateMower(zombie.row);
                } else if (zombie.x < -this.cellWidth) {
                    this.gameOver();
                    clearInterval(interval);
                    return;
                }
            }
        }, 50);
        this.intervals.push(interval);
    };

    Game.prototype.startEating = function (zombie, plantCol) {
        if (zombie.damageInterval) clearInterval(zombie.damageInterval);
        zombie.damageInterval = setInterval(() => {
            if (!zombie.alive || !this.gameRunning) { clearInterval(zombie.damageInterval); return; }
            const plant = this.plants[zombie.row][plantCol];
            if (plant) {
                this.audioManager.playChomp();
                let damage = 25;
                if (plant.type === 'egg') damage = 50;
                if (plant.type === 'mina') damage = 25;
                plant.hp -= damage;
                if (plant.type === 'egg') {
                    this.updateEggPhase(plant, zombie.row, plantCol);
                    this.spawnParticle(zombie.row, plantCol);
                } else {
                    this.flashElement(plant.element, 'flash-white', 300);
                }
                if (plant.type === 'mina' && plant.armed) {
                    this.explodeMina(zombie.row, plantCol, plant);
                    zombie.eating = false;
                    zombie.eatingPlantCol = -1;
                    clearInterval(zombie.damageInterval);
                    zombie.element.src = zombie.hasCone ? IMAGES.cone_zombie : IMAGES.zombie;
                    return;
                }
                if (plant.hp <= 0) {
                    if (plant.type === 'egg') {
                        this.updateEggPhase(plant, zombie.row, plantCol);
                        setTimeout(() => {
                            if (plant.element.parentNode) plant.element.remove();
                            this.plants[zombie.row][plantCol] = null;
                            const cell = document.querySelector(`.cell[data-row="${zombie.row}"][data-col="${plantCol}"]`);
                            if (cell) cell.classList.remove('occupied');
                        }, 500);
                    } else {
                        plant.element.remove();
                        this.plants[zombie.row][plantCol] = null;
                        const cell = document.querySelector(`.cell[data-row="${zombie.row}"][data-col="${plantCol}"]`);
                        if (cell) cell.classList.remove('occupied');
                    }
                    zombie.eating = false;
                    zombie.eatingPlantCol = -1;
                    clearInterval(zombie.damageInterval);
                    zombie.element.src = zombie.hasCone ? IMAGES.cone_zombie : IMAGES.zombie;
                }
            } else {
                zombie.eating = false;
                zombie.eatingPlantCol = -1;
                clearInterval(zombie.damageInterval);
                zombie.element.src = zombie.hasCone ? IMAGES.cone_zombie : IMAGES.zombie;
            }
        }, 1000);
        this.intervals.push(zombie.damageInterval);
    };

    Game.prototype.damageZombie = function (zombie, amount) {
        if (!zombie.alive) return;
        if (zombie.hasCone) {
            zombie.hp -= amount;
            if (zombie.hp <= ZOMBIE_HP) {
                zombie.hasCone = false;
                zombie.hp = ZOMBIE_HP;
                this.onConeDestroyed(zombie);
            }
        } else {
            zombie.hp -= amount;
        }
        if (zombie.hp <= 0) {
            zombie.alive = false;
            if (zombie.damageInterval) clearInterval(zombie.damageInterval);
            zombie.element.remove();
            const idx = this.zombies.indexOf(zombie);
            if (idx > -1) this.zombies.splice(idx, 1);

            if (window.Tickets) window.Tickets.onZombieKilled(zombie.row, zombie.x);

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
        const interval = setInterval(() => {
            if (!this.gameRunning) { clearInterval(interval); return; }
            x += 10;
            mower.element.style.left = `${x}px`;
            this.zombies.forEach(zombie => {
                if (zombie.row === row && zombie.alive) {
                    if (Math.abs(x - zombie.x) < 40) {
                        this.flashElement(zombie.element, 'flash-white', 300);
                        this.damageZombie(zombie, 200);
                    }
                }
            });
            if (x > 1300) {
                clearInterval(interval);
                mower.element.remove();
            }
        }, 50);
        this.intervals.push(interval);
    };
})();
