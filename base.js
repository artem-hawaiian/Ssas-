(function () {
    'use strict';

    const ZOMBIE_WALK_URL = 'kvasake walk.gif';
    const ZOMBIE_EAT_URL = 'kvasake 67.gif';
    const CONE_ZOMBIE_WALK_URL = 'konys idet.gif';
    const CONE_ZOMBIE_EAT_URL = 'kvasake konys eat.gif';

    const IMAGES = {
        sunflower: '9870.gif',
        peashooter: 'goroxidle.gif',
        peashooter_fallback: 'https://fortport.ru',
        peashooter_shoot: 'gorox boom.gif',
        zombie: ZOMBIE_WALK_URL,
        zombie_eat: ZOMBIE_EAT_URL,
        giga: '11289.gif',
        giga_attack: '11286 (1).gif',
        micro: '11285.gif',
        micro_eat: '11288.gif',
        kamikaze: '11284.gif',
        cone_zombie: CONE_ZOMBIE_WALK_URL,
        cone_zombie_eat: CONE_ZOMBIE_EAT_URL,
        projectile: 'yshlepak gun.webp',
        mower: 'frisk.webp',
        sun: 'https://cdn-icons-png.flaticon.com/512/2720/2720081.png',
        grass1: 'trava.webp',
        grass2: 'trava2.webp',
        egg: 'egg.webp',
        egg_cracked: 'egg2.webp',
        egg_broken: 'egg3.webp',
        egg_dead: 'egg4.webp',
        particle: 'egg damage.webp',
        ushlepok_idle: 'amamam.gif',
        ushlepok_bite: 'улепок кусает.gif',
        ushlepok_chew: 'ушлепок ест.gif',
        ushlepok_shoot: 'vis.gif',
        krumi1: 'круми1.png',
        krumi2: 'круми2.png',
        krumi3: 'круми3.png',
        krumi4: 'круми4.png',
        mina_sleep: 'mina sleep.webp',
        mina_armed: 'mina.webp',
        explosion: 'boom123.gif',
        loil: 'loil.png',
        zondre_head: 'loil.png',
        shovel: 'лопата.png',
        brick: 'кирпич.png',
        echpochmak: 'эчпочмак.gif',
        echpochmak_slot: 'э.png'
    };

    const AUDIO_FILES = {
        background: 'plants_vs_zombies_04 - Grasswalk.mp3',
        sunPickup: 'plants-vs-zombies-sun-pickup.mp3',
        seedPacket: 'plants-vs-zombies-seed-packet-sound.mp3',
        planting: 'plants-vs-zombies-planting-sound.mp3',
        hit: 'plants-vs-zombies-hit.mp3',
        chomp: 'chomp.mp3',
        chomp2: 'chomp2.mp3',
        boom: 'boom.mp3',
        gameover: 'gameover.mp3',
        win: 'win.mp3',
        pause: 'pause.mp3',
        buy: 'buy.mp3',
        zombie: 'zombie.mp3',
        money: 'money.mp3',
        coin: 'coin.mp3',
        click: 'click.mp3'
    };

    const PLANT_COOLDOWNS = {
        sunflower: 7500,
        peashooter: 7500,
        egg: 30000,
        ushlepok: 7500,
        mina: 30000
    };
    const CONE_HP = 380;
    const ZOMBIE_HP = 200;
    const USHLEPOK_CHEW_TIME = 40000;
    const USHLEPOK_BITE_TIME = 1000;
    const USHLEPOK_SHOOT_DELAY = 1250;
    const USHLEPOK_SHOOT_DAMAGE = 45;
    const USHLEPOK_RANGE_CELLS = 2;
    const EGG_KRUMI_CHANCE = 0.03;
    const MINA_ARM_TIME = 15000;
    const MINA_DAMAGE = 600;
    const MINA_DAMAGE_SECOND = 600;
    const MINA_SECOND_HIT_DELAY = 500;
    const MINA_HP = 300;
    const ALL_PLANT_TYPES = ['sunflower', 'peashooter', 'egg', 'ushlepok', 'mina'];
    const TOTAL_ZOMBIES = 10;

    class AudioManager {
        constructor() {
            this.sounds = {};
            this.backgroundMusic = null;
            this.menuMusic = null;
            this.musicEnabled = true;
            this.soundsEnabled = true;
            this.initAudio();
        }
        initAudio() {
            for (const [key, file] of Object.entries(AUDIO_FILES)) {
                const audio = new Audio(file);
                audio.preload = 'auto';
                this.sounds[key] = audio;
            }
            this.backgroundMusic = this.sounds.background;
            this.backgroundMusic.loop = true;
            this.backgroundMusic.volume = 0.3;
            this.menuMusic = new Audio('menu.mp3');
            this.menuMusic.loop = true;
            this.menuMusic.volume = 0.3;
        }
        toggleMusic() {
            this.musicEnabled = !this.musicEnabled;
            if (!this.musicEnabled) {
                this.menuMusic.pause();
                this.backgroundMusic.pause();
            } else {
                const menuOverlay = document.getElementById('menuOverlay');
                const inMenu = menuOverlay && !menuOverlay.classList.contains('hidden');
                const shopOpen = document.getElementById('shopPage') && document.getElementById('shopPage').classList.contains('open');
                const shop2Open = document.getElementById('shop2Page') && document.getElementById('shop2Page').classList.contains('open');
                const pauseMenu = document.getElementById('pauseMenu');
                const isPaused = pauseMenu && pauseMenu.classList.contains('open');
                if (shopOpen || shop2Open || isPaused) return this.musicEnabled;
                if (inMenu) this.playMenuMusic();
                else this.playBackground();
            }
            return this.musicEnabled;
        }
        toggleSound() {
            this.soundsEnabled = !this.soundsEnabled;
            return this.soundsEnabled;
        }
        playMenuMusic() {
            if (!this.musicEnabled) return;
            this.backgroundMusic.pause();
            if (this.menuMusic.paused) {
                this.menuMusic.currentTime = 0;
                this.menuMusic.play().catch(() => {});
            }
        }
        stopMenuMusic() {
            this.menuMusic.pause();
            this.menuMusic.currentTime = 0;
        }
        playBackground() {
            if (!this.musicEnabled) return;
            this.menuMusic.pause();
            if (this.backgroundMusic.paused) {
                this.backgroundMusic.currentTime = 0;
                this.backgroundMusic.play().catch(() => {});
            }
        }
        stopBackground() {
            this.backgroundMusic.pause();
            this.backgroundMusic.currentTime = 0;
        }
        playSound(soundKey) {
            if (!this.soundsEnabled) return;
            const sound = this.sounds[soundKey];
            if (sound) {
                sound.currentTime = 0;
                if (soundKey === 'zombie') sound.volume = 1.0;
                sound.play().catch(() => {});
            }
        }
        playChomp() {
            if (!this.soundsEnabled) return;
            const sounds = [this.sounds.chomp, this.sounds.chomp2];
            const randomSound = sounds[Math.floor(Math.random() * sounds.length)];
            if (randomSound) {
                randomSound.currentTime = 0;
                randomSound.play().catch(() => {});
            }
        }
    }

    class Game {
        constructor() {
            this.sunCount = 150;
            this.selectedPlant = null;
            this.selectedTool = null;
            this.gameRunning = false;
            this.isPaused = false;
            this.rows = 5;
            this.cols = 9;
            this.plants = [];
            this.zombies = [];
            this.projectiles = [];
            this.mowers = [];
            this.suns = [];
            this.intervals = [];
            this.timeouts = [];
            this.audioManager = new AudioManager();
            this.cellWidth = 0;
            this.cellHeight = 0;
            this.gameContainer = document.getElementById('gameContainer');
            this.plantCooldowns = { sunflower: 0, peashooter: 0, egg: 0, ushlepok: 0, mina: 0 };
            this._scale = 1;
            this._zoom = 1;
            this.totalZombies = TOTAL_ZOMBIES;
            this.spawnedZombies = 0;
            this.killedZombies = 0;
            this.firstZombieEntered = false;
            this.roundWon = false;
            this.spawnTimeout = null;
            this._gameOverTimeout = null;
            this.toolCooldowns = { shovel: 0, brick: 0 };
            this.currentRound = 1;
            this.mainWaveZombies = TOTAL_ZOMBIES;
            this.bonusWaveZombies = 0;
            this.bonusWaveSpawned = false;

            this.dom = {
                ghostPlant: document.getElementById('ghostPlant'),
                lawn: document.getElementById('lawn'),
                sunCount: document.getElementById('sunCount'),
                loadingScreen: document.getElementById('loadingScreen'),
                loadingProgress: document.getElementById('loadingProgress'),
                loadingBarFill: document.getElementById('loadingBarFill'),
                loadingZombie: document.getElementById('loadingZombie'),
                loadingFile: document.getElementById('loadingFile'),
                splashScreen: document.getElementById('splashScreen'),
                menuOverlay: document.getElementById('menuOverlay'),
                startBtn: document.getElementById('startBtn'),
                pauseBtn: document.getElementById('pauseBtn'),
                pauseMenu: document.getElementById('pauseMenu'),
                resumeBtn: document.getElementById('resumeBtn'),
                musicToggleBtn: document.getElementById('musicToggleBtn'),
                musicToggleImg: document.getElementById('musicToggleImg'),
                soundToggleBtn: document.getElementById('soundToggleBtn'),
                soundToggleImg: document.getElementById('soundToggleImg'),
                resetProgressBtnPause: document.getElementById('resetProgressBtnPause'),
                progressContainer: document.getElementById('progressContainer'),
                progressBar: document.getElementById('progressBar'),
                progressHead: document.getElementById('progressHead'),
                seedBank: document.getElementById('seedBank'),
                zoomIn: document.getElementById('zoomIn'),
                zoomOut: document.getElementById('zoomOut'),
                gameOverScreen: document.getElementById('gameOverScreen'),
                lawnContainer: document.querySelector('.lawn-container'),
                topBar: document.querySelector('.top-bar'),
                toolsPanel: document.getElementById('toolsPanel')
            };

            this.adjustScale();
            window.addEventListener('resize', () => this.adjustScale(), { passive: true });
            this.init();
            this.preloadAssets();
        }

        adjustScale() {
            const visualW = (window.visualViewport && window.visualViewport.width) || document.documentElement.clientWidth || window.innerWidth;
            const visualH = (window.visualViewport && window.visualViewport.height) || document.documentElement.clientHeight || window.innerHeight;
            const scale = Math.min(visualW / 1280, visualH / 800) * this._zoom;
            this.gameContainer.style.setProperty('--game-scale', scale);
            this._scale = scale;
            this.recalcCellSize();
        }

        recalcCellSize() {
            const firstCell = this.dom.lawn.querySelector('.cell');
            if (firstCell) {
                const rect = firstCell.getBoundingClientRect();
                this.cellWidth = rect.width / (this._scale || 1);
                this.cellHeight = rect.height / (this._scale || 1);
            }
        }

        preloadAssets() {
            const urls = [
                ...Object.values(IMAGES).filter(u => !u.startsWith('http')),
                ...Object.values(AUDIO_FILES),
                'menu.mp3', 'yes.png', 'no.png', 'ддщ.webp', 'играть.png', 'фон1.png', 'three.png',
                'sunbank.webp', 'goroxbank.webp', 'egg.webp', 'ushlepokbank.webp', 'mina.webp',
                'mina sleep.webp', 'boom123.gif', 'boom.mp3', 'hype.webm', 'gifmoney.png',
                'shop1 button.png', '10317.gif', 'shop2.mp3', 'gameover.mp3', 'screen.png',
                'г.png', 'п.png', 'у.png', 'я.png', 'м.png', 'loil.png', 'exit.png',
                'пауза.png', 'фонменю.png', 'нетнет.png', 'дада.png', 'сброс.png',
                'э.png', 'эчпочмак.gif', 'damage up.png', 'heath up.png', 'cooldown up.png',
                'amamam up.png', 'boom up.png', 'лопата.png', 'кирпич.png', 'shop2 button.png', '3shop.mp3'
            ];
            const unique = [...new Set(urls)];
            const total = unique.length;
            const progressEl = this.dom.loadingProgress;
            const barFill = this.dom.loadingBarFill;
            const barZombie = this.dom.loadingZombie;
            const fileEl = this.dom.loadingFile;
            const perFile = unique.map(url => ({ url, pct: 0, done: false }));
            let completed = false;
            const computeOverall = () => {
                const sum = perFile.reduce((acc, f) => acc + (f.done ? 100 : f.pct), 0);
                return total ? sum / total : 100;
            };
            const render = (currentName, currentPct) => {
                const overall = computeOverall();
                const doneCount = perFile.filter(f => f.done).length;
                progressEl.textContent = `${doneCount} / ${total}  (${overall.toFixed(0)}%)`;
                barFill.style.width = overall + '%';
                barZombie.style.left = overall + '%';
                if (currentName) fileEl.textContent = `${currentName} — ${Math.min(100, currentPct).toFixed(0)}%`;
            };
            render();
            const finish = () => {
                if (completed) return;
                completed = true;
                perFile.forEach(f => { f.done = true; f.pct = 100; });
                render('Готово', 100);
                setTimeout(() => {
                    this.dom.loadingScreen.classList.add('hidden');
                    this.setupSplashAndMenu();
                }, 1200);
            };
            if (total === 0) { finish(); return; }
            const checkDone = () => { if (perFile.every(f => f.done)) finish(); };
            perFile.forEach(entry => {
                const url = entry.url;
                const isAudio = /.(mp3|wav|ogg)$/i.test(url);
                const isVideo = /.(webm|mp4)$/i.test(url);
                let el;
                const onProgress = (loaded, totalBytes) => {
                    if (entry.done) return;
                    entry.pct = totalBytes > 0 ? Math.min(99, (loaded / totalBytes) * 100) : Math.min(99, entry.pct + 1);
                    render(url, entry.pct);
                };
                const onLoad = () => {
                    if (entry.done) return;
                    entry.done = true; entry.pct = 100;
                    render(url, 100); checkDone();
                };
                const onError = () => {
                    if (entry.done) return;
                    entry.done = true; entry.pct = 100;
                    render(url, 100); checkDone();
                };
                if (isAudio) {
                    el = new Audio();
                    el.addEventListener('progress', () => {
                        if (el.buffered.length && el.duration) onProgress(el.buffered.end(el.buffered.length - 1), el.duration);
                    });
                    el.addEventListener('canplaythrough', onLoad, { once: true });
                    el.addEventListener('error', onError, { once: true });
                    el.addEventListener('stalled', onError, { once: true });
                    el.src = url; el.load();
                } else if (isVideo) {
                    el = document.createElement('video');
                    el.addEventListener('progress', () => {
                        if (el.buffered.length && el.duration) onProgress(el.buffered.end(el.buffered.length - 1), el.duration);
                    });
                    el.addEventListener('loadeddata', onLoad, { once: true });
                    el.addEventListener('canplaythrough', onLoad, { once: true });
                    el.addEventListener('error', onError, { once: true });
                    el.src = url; el.load();
                } else {
                    el = new Image();
                    el.addEventListener('load', onLoad, { once: true });
                    el.addEventListener('error', onError, { once: true });
                    el.src = url;
                }
                setTimeout(() => { if (!entry.done) onError(); }, 30000);
            });
            setTimeout(() => { if (!completed) finish(); }, 35000);
        }

        setupPauseMenu() {
            const pBtn = this.dom.pauseBtn;
            const pMenu = this.dom.pauseMenu;
            if (!pBtn || !pMenu) return;
            pBtn.addEventListener('click', () => {
                if (this.isPaused) return;
                this.isPaused = true;
                this.audioManager.playSound('pause');
                pMenu.classList.add('open');
            });
            this.dom.resumeBtn.addEventListener('click', () => {
                pMenu.classList.remove('open');
                this.isPaused = false;
            });
            pMenu.addEventListener('click', (e) => {
                if (e.target === pMenu) {
                    pMenu.classList.remove('open');
                    this.isPaused = false;
                }
            });
            this.dom.musicToggleBtn.addEventListener('click', () => {
                const enabled = this.audioManager.toggleMusic();
                this.dom.musicToggleImg.src = enabled ? 'дада.png' : 'нетнет.png';
            });
            this.dom.soundToggleBtn.addEventListener('click', () => {
                const enabled = this.audioManager.toggleSound();
                this.dom.soundToggleImg.src = enabled ? 'дада.png' : 'нетнет.png';
            });
            this.dom.resetProgressBtnPause.addEventListener('click', () => {
                const confirmed = confirm('Точно сбросить прогресс?');
                if (confirmed) {
                    localStorage.clear();
                    location.reload();
                }
            });
        }

        setupZoom() {
            this.dom.zoomIn.addEventListener('click', () => {
                if (this._zoom < 1.5) {
                    this._zoom += 0.1;
                    this.adjustScale();
                }
            });
            this.dom.zoomOut.addEventListener('click', () => {
                if (this._zoom > 0.5) {
                    this._zoom -= 0.1;
                    this.adjustScale();
                }
            });
        }

        setupSplashAndMenu() {
            const splash = this.dom.splashScreen;
            const menu = this.dom.menuOverlay;
            const startBtn = this.dom.startBtn;
            splash.classList.remove('hidden');
            menu.classList.add('hidden');
            setTimeout(() => {
                splash.classList.add('hidden');
                menu.classList.remove('hidden');
                const startB = document.getElementById('startBtn');
                const shopB = document.getElementById('shopBtn');
                if (startB) startB.style.display = 'block';
                if (shopB) shopB.style.display = 'block';
                if (window.Tutorial && window.Tutorial.refreshButtons) {
                    try { window.Tutorial.refreshButtons(); } catch (e) {}
                }
                this.audioManager.playMenuMusic();
            }, 2000);
            startBtn.addEventListener('click', () => {
                this.audioManager.stopMenuMusic();
                menu.classList.add('hidden');
                if (window.Locations) window.Locations.open();
                else {
                    this.startGame();
                    if (this.audioManager.musicEnabled) this.audioManager.playBackground();
                }
            });
            const shopBtn = document.getElementById('shopBtn');
            if (shopBtn) {
                shopBtn.addEventListener('click', () => {
                    if (window.Shop) window.Shop.open();
                });
            }
            const shop2Btn = document.getElementById('shop2Btn');
            if (shop2Btn) {
                shop2Btn.addEventListener('click', () => {
                    if (window.Shop2) window.Shop2.open();
                });
            }
        }

        init() {
            this.createLawn();
            this.createMowers();
            this.bindEvents();
            this.updateSunDisplay();
            this.setupPauseMenu();
            this.setupZoom();
            this.renderSeedBank();
            this.renderToolsPanel();
            document.addEventListener('click', (e) => {
                const target = e.target.closest('button, .pause-menu-btn, .tutorial-speech-next, .tutorial-speech-close, .seed, .shop-slot, .sun, .pause-btn, .shop-btn, .start-btn, .tool-slot');
                if (target) {
                    this.audioManager.playSound('click');
                }
            }, { passive: true });
            if (this.dom.gameOverScreen) {
                this.dom.gameOverScreen.addEventListener('click', () => {
                    if (this.dom.gameOverScreen.classList.contains('hidden')) return;
                    this.dom.gameOverScreen.classList.add('hidden');
                    this.returnToMenu();
                });
            }
        }

        renderSeedBank() {
            const bank = this.dom.seedBank;
            if (!bank) return;
            bank.innerHTML = '';
            if (!window.Account || !window.Account.data) return;
            const purchased = window.Account.data.purchasedPlants || [];
            const plantTypes = ['peashooter', 'sunflower', 'ushlepok', 'egg', 'mina'];
            plantTypes.forEach(type => {
                if (!purchased.includes(type)) return;
                const seed = document.createElement('div');
                seed.className = 'seed';
                seed.id = 'seed' + type.charAt(0).toUpperCase() + type.slice(1);
                seed.dataset.plantType = type;
                let imgSrc = '';
                let cost = 0;
                if (type === 'peashooter') { imgSrc = 'goroxbank.webp'; cost = 100; }
                if (type === 'sunflower') { imgSrc = 'sunbank.webp'; cost = 50; }
                if (type === 'ushlepok') { imgSrc = 'ushlepokbank.webp'; cost = 150; }
                if (type === 'egg') { imgSrc = 'egg.webp'; cost = 50; }
                if (type === 'mina') { imgSrc = 'mina.webp'; cost = 25; }
                seed.innerHTML = `<div class="seed-image"><img src="${imgSrc}" alt="${type}"></div> <span class="cost">${cost}</span> <div class="seed-cooldown" id="cooldown${type.charAt(0).toUpperCase() + type.slice(1)}"></div>`;
                seed.addEventListener('click', () => this.togglePlantSelection(type));
                bank.appendChild(seed);
            });
            this.dom.seeds = {};
            this.dom.cooldowns = {};
            plantTypes.forEach(type => {
                const el = document.getElementById('seed' + type.charAt(0).toUpperCase() + type.slice(1));
                if (el) this.dom.seeds[type] = el;
                const cd = document.getElementById('cooldown' + type.charAt(0).toUpperCase() + type.slice(1));
                if (cd) this.dom.cooldowns[type] = cd;
            });
            this.updateSeedButtons();
        }

        renderToolsPanel() {
            const panel = this.dom.toolsPanel;
            if (!panel || !window.Account || !window.Account.data) return;
            panel.innerHTML = '';
            const acc = window.Account;
            const tools = acc.data.purchasedTools || [];
            if (tools.includes('shovel')) {
                const shovel = document.createElement('div');
                shovel.className = 'tool-slot';
                shovel.id = 'toolShovel';
                shovel.dataset.tool = 'shovel';
                shovel.innerHTML = `<img src="лопата.png" alt="Лопата"><div class="tool-cooldown" id="toolCooldownShovel"></div>`;
                shovel.addEventListener('click', () => this.toggleToolSelection('shovel'));
                panel.appendChild(shovel);
            }
            if (tools.includes('brick')) {
                const brick = document.createElement('div');
                brick.className = 'tool-slot';
                brick.id = 'toolBrick';
                brick.dataset.tool = 'brick';
                brick.innerHTML = `<img src="кирпич.png" alt="Кирпич"><div class="tool-cooldown" id="toolCooldownBrick"></div>`;
                brick.addEventListener('click', () => this.toggleToolSelection('brick'));
                panel.appendChild(brick);
            }
        }

        toggleToolSelection(tool) {
            if (!this.gameRunning || this.isPaused) return;
            if (this.isToolOnCooldown(tool)) return;
            if (this.selectedTool === tool) {
                this.selectedTool = null;
                this.dom.ghostPlant.style.display = 'none';
            } else {
                this.selectedTool = tool;
                this.selectedPlant = null;
                this.dom.ghostPlant.src = tool === 'shovel' ? 'лопата.png' : 'кирпич.png';
            }
            this.updateSeedButtons();
            this.updateToolButtons();
        }

        isToolOnCooldown(tool) {
            return Date.now() < this.toolCooldowns[tool];
        }

        updateToolButtons() {
            const shovel = document.getElementById('toolShovel');
            const brick = document.getElementById('toolBrick');
            if (shovel) shovel.classList.toggle('selected', this.selectedTool === 'shovel');
            if (brick) brick.classList.toggle('selected', this.selectedTool === 'brick');
        }

        updateToolCooldownVisuals() {
            const now = Date.now();
            const shovelCd = document.getElementById('toolCooldownShovel');
            const brickCd = document.getElementById('toolCooldownBrick');
            if (shovelCd) {
                const remaining = this.toolCooldowns.shovel - now;
                shovelCd.style.height = remaining > 0 ? ((remaining / 5000) * 100) + '%' : '0%';
            }
            if (brickCd) {
                const remaining = this.toolCooldowns.brick - now;
                brickCd.style.height = remaining > 0 ? ((remaining / 30000) * 100) + '%' : '0%';
            }
        }

        createLawn() {
            const lawn = this.dom.lawn;
            if (!lawn) return;
            lawn.innerHTML = '';
            const frag = document.createDocumentFragment();
            for (let r = 0; r < this.rows; r++) {
                this.plants[r] = [];
                const row = document.createElement('div');
                row.className = 'row';
                row.dataset.row = r;
                for (let c = 0; c < this.cols; c++) {
                    const cell = document.createElement('div');
                    cell.className = 'cell';
                    cell.dataset.row = r;
                    cell.dataset.col = c;
                    cell.style.backgroundImage = `url('${((r + c) % 2 === 0) ? IMAGES.grass1 : IMAGES.grass2}')`;
                    row.appendChild(cell);
                    this.plants[r][c] = null;
                }
                frag.appendChild(row);
            }
            lawn.appendChild(frag);
            requestAnimationFrame(() => this.recalcCellSize());
        }

        createMowers() {
            this.mowers = [];
            const rows = this.dom.lawn.querySelectorAll('.row');
            rows.forEach((row, index) => {
                const mower = document.createElement('img');
                mower.src = IMAGES.mower;
                mower.className = 'mower';
                mower.style.left = '-15px';
                row.appendChild(mower);
                this.mowers.push({ row: index, element: mower, active: false, used: false, x: -15 });
            });
        }

        bindEvents() {
            this.dom.lawn.addEventListener('click', (e) => {
                if (this.isPaused) return;
                const cell = e.target.closest('.cell');
                if (cell) {
                    if (this.selectedTool) this.onToolUse(cell);
                    else this.onCellClick(cell);
                }
            });
            const moveGhost = (clientX, clientY) => {
                if ((this.selectedPlant || this.selectedTool) && this.gameRunning && !this.isPaused) {
                    const scale = this._scale || 1;
                    this.dom.ghostPlant.style.display = 'block';
                    this.dom.ghostPlant.style.left = (clientX / scale) + 'px';
                    this.dom.ghostPlant.style.top = (clientY / scale) + 'px';
                } else {
                    this.dom.ghostPlant.style.display = 'none';
                }
            };
            document.addEventListener('mousemove', (e) => moveGhost(e.clientX, e.clientY), { passive: true });
            document.addEventListener('touchmove', (e) => {
                if (e.touches.length === 1) moveGhost(e.touches[0].clientX, e.touches[0].clientY);
            }, { passive: true });
            document.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1) moveGhost(e.touches[0].clientX, e.touches[0].clientY);
            }, { passive: true });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    this.selectedPlant = null;
                    this.selectedTool = null;
                    this.updateSeedButtons();
                    this.updateToolButtons();
                    this.dom.ghostPlant.style.display = 'none';
                }
            });
        }

        onToolUse(cell) {
            if (!this.selectedTool || !this.gameRunning || this.isPaused) return;
            const row = parseInt(cell.dataset.row, 10);
            const col = parseInt(cell.dataset.col, 10);
            if (this.selectedTool === 'shovel') {
                const plant = this.plants[row][col];
                if (!plant) return;
                plant.element.remove();
                this.plants[row][col] = null;
                cell.classList.remove('occupied');
                this.toolCooldowns.shovel = Date.now() + 5000;
                this.audioManager.playSound('planting');
                this.selectedTool = null;
                this.dom.ghostPlant.style.display = 'none';
                this.updateToolButtons();
            } else if (this.selectedTool === 'brick') {
                const zombie = this.zombies.find(z => {
                    if (!z.alive || z.row !== row) return false;
                    const zc = Math.floor((z.x + 50) / this.cellWidth);
                    return zc === col;
                });
                if (zombie) {
                    this.audioManager.playSound('hit');
                    this.flashElement(zombie.element, 'flash-white', 300);
                    if (zombie.hasCone) {
                        zombie.hasCone = false;
                        zombie.hp = ZOMBIE_HP;
                        this.onConeDestroyed(zombie);
                    } else {
                        this.damageZombie(zombie, 9999);
                    }
                } else {
                    const plant = this.plants[row][col];
                    if (plant) {
                        plant.element.remove();
                        this.plants[row][col] = null;
                        cell.classList.remove('occupied');
                    }
                }
                this.toolCooldowns.brick = Date.now() + 30000;
                this.audioManager.playSound('boom');
                this.selectedTool = null;
                this.dom.ghostPlant.style.display = 'none';
                this.updateToolButtons();
            }
        }

        getScale() { return this._scale || 1; }
        isOnCooldown(type) { return Date.now() < this.plantCooldowns[type]; }

        getPlantCost(type) {
            if (type === 'sunflower') return 50;
            if (type === 'peashooter') return 100;
            if (type === 'egg') return 50;
            if (type === 'ushlepok') return 150;
            if (type === 'mina') return 25;
            return 0;
        }

        getPlantImage(type) {
            if (type === 'sunflower') return IMAGES.sunflower;
            if (type === 'peashooter') return IMAGES.peashooter;
            if (type === 'egg') return IMAGES.egg;
            if (type === 'ushlepok') return IMAGES.ushlepok_idle;
            if (type === 'mina') return IMAGES.mina_sleep;
            return '';
        }

        togglePlantSelection(type) {
            if (!this.gameRunning || this.isPaused) return;
            const cost = this.getPlantCost(type);
            if (this.sunCount < cost) return;
            if (this.isOnCooldown(type)) return;
            if (this.selectedPlant === type) {
                this.selectedPlant = null;
                this.dom.ghostPlant.style.display = 'none';
            } else {
                this.selectedPlant = type;
                this.selectedTool = null;
                this.dom.ghostPlant.src = this.getPlantImage(type);
            }
            this.updateSeedButtons();
            this.updateToolButtons();
        }

        updateSeedButtons() {
            const seeds = this.dom.seeds || {};
            const sun = this.sunCount;
            Object.keys(seeds).forEach(type => {
                const seed = seeds[type];
                const cost = this.getPlantCost(type);
                seed.classList.toggle('selected', this.selectedPlant === type);
                seed.classList.toggle('disabled', sun < cost || this.isOnCooldown(type));
            });
        }

        updateCooldownVisuals() {
            const now = Date.now();
            const cooldowns = this.dom.cooldowns || {};
            const bonus = (window.Account && window.Account.data && window.Account.data.upgrades && window.Account.data.upgrades.cooldown) || 0;
            const reduction = Math.min(0.5, bonus * 0.05);
            for (const type of ALL_PLANT_TYPES) {
                const el = cooldowns[type];
                if (!el) continue;
                const total = PLANT_COOLDOWNS[type] * (1 - reduction);
                const remaining = this.plantCooldowns[type] - now;
                el.style.height = remaining > 0 ? ((remaining / total) * 100) + '%' : '0%';
            }
        }

        onCellClick(cell) {
            if (!this.gameRunning || !this.selectedPlant || this.isPaused) return;
            const row = parseInt(cell.dataset.row, 10);
            const col = parseInt(cell.dataset.col, 10);
            if (this.plants[row][col]) return;
            const cost = this.getPlantCost(this.selectedPlant);
            if (this.sunCount < cost) return;
            if (this.isOnCooldown(this.selectedPlant)) return;
            const plantedType = this.selectedPlant;
            this.sunCount -= cost;
            const bonus = (window.Account && window.Account.data && window.Account.data.upgrades && window.Account.data.upgrades.cooldown) || 0;
            const reduction = Math.min(0.5, bonus * 0.05);
            this.plantCooldowns[plantedType] = Date.now() + PLANT_COOLDOWNS[plantedType] * (1 - reduction);
            this.updateSunDisplay();
            this.audioManager.playSound('planting');
            this.plantOnCell(row, col, plantedType);
            this.selectedPlant = null;
            this.dom.ghostPlant.style.display = 'none';
            this.updateSeedButtons();
        }

        updateSunDisplay() {
            if (this.dom.sunCount) this.dom.sunCount.textContent = this.sunCount;
            this.updateSeedButtons();
        }

        flashElement(element, className, duration = 300) {
            if (!element) return;
            element.classList.add(className);
            setTimeout(() => element.classList.remove(className), duration);
        }

        spawnSun() {
            if (!this.gameRunning || this.isPaused) return;
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * (this.cols - 1));
            const sun = document.createElement('img');
            sun.src = IMAGES.sun;
            sun.className = 'sun';
            const rowElement = document.querySelector(`.row[data-row="${row}"]`);
            if (!rowElement) return;
            const sunX = col * this.cellWidth + this.cellWidth / 2 - 20;
            sun.style.left = `${sunX}px`;
            sun.style.top = '-50px';
            sun.style.cursor = 'pointer';
            sun.addEventListener('click', (e) => { e.stopPropagation(); this.collectSun(sun); });
            rowElement.appendChild(sun);
            this.suns.push(sun);
            let y = -50;
            const fallInterval = setInterval(() => {
                if (!this.gameRunning || this.isPaused) { clearInterval(fallInterval); return; }
                y += 3;
                sun.style.top = `${y}px`;
                if (y >= row * this.cellHeight + this.cellHeight / 2 - 20) {
                    clearInterval(fallInterval);
                    setTimeout(() => {
                        if (sun.parentNode) {
                            sun.classList.add('sun-fade-out');
                            setTimeout(() => { if (sun.parentNode) sun.remove(); }, 500);
                        }
                    }, 10000);
                }
            }, 30);
            this.intervals.push(fallInterval);
        }

        collectSun(sunElement) {
            if (!this.gameRunning || !sunElement.parentNode || this.isPaused) return;
            this.sunCount += 25;
            this.updateSunDisplay();
            this.audioManager.playSound('sunPickup');
            sunElement.remove();
            const index = this.suns.indexOf(sunElement);
            if (index > -1) this.suns.splice(index, 1);
        }

        resetField() {
            if (this.spawnTimeout) { clearTimeout(this.spawnTimeout); this.spawnTimeout = null; }
            this.selectedPlant = null;
            this.selectedTool = null;
            if (this.dom.ghostPlant) this.dom.ghostPlant.style.display = 'none';
            this.sunCount = 150;
            this.updateSunDisplay();
            this.plantCooldowns = { sunflower: 0, peashooter: 0, egg: 0, ushlepok: 0, mina: 0 };
            this.toolCooldowns = { shovel: 0, brick: 0 };
            this.updateCooldownVisuals();
            this.zombies.forEach(z => { if (z.element) z.element.remove(); });
            this.zombies = [];
            this.projectiles.forEach(p => { if (p.element) p.element.remove(); });
            this.projectiles = [];
            this.suns.forEach(s => { if (s.parentNode) s.remove(); });
            this.suns = [];
            document.querySelectorAll('.sun, .projectile, .zombie, .explosion, .particle, .plant').forEach(el => el.remove());
            document.querySelectorAll('.cell.occupied').forEach(c => c.classList.remove('occupied'));
            try { this.createLawn(); } catch (e) {}
            try { this.createMowers(); } catch (e) {}
            try { this.renderSeedBank(); } catch (e) {}
            try { this.renderToolsPanel(); } catch (e) {}
        }

        stopAllTimers() {
            this.intervals.forEach(clearInterval);
            this.timeouts.forEach(clearTimeout);
            this.intervals = [];
            this.timeouts = [];
            if (this.spawnTimeout) { clearTimeout(this.spawnTimeout); this.spawnTimeout = null; }
            if (this._gameOverTimeout) { clearTimeout(this._gameOverTimeout); this._gameOverTimeout = null; }
        }

        gameOver() {
            if (!this.gameRunning) return;
            this.gameRunning = false;
            this.stopAllTimers();
            this.audioManager.stopBackground();
            this.audioManager.playSound('gameover');
            if (this.dom.lawnContainer) this.dom.lawnContainer.style.display = 'none';
            if (this.dom.topBar) this.dom.topBar.style.display = 'none';
            if (this.dom.toolsPanel) this.dom.toolsPanel.style.display = 'none';
            const go = this.dom.gameOverScreen;
            if (go) go.classList.remove('hidden');
            this._gameOverTimeout = setTimeout(() => {
                if (go && !go.classList.contains('hidden')) {
                    go.classList.add('hidden');
                    this.returnToMenu();
                }
            }, 4000);
        }

        returnToMenu() {
            const wasCampaign = !!this.locationId;
            this.gameRunning = false;
            this.isPaused = false;
            this.locationId = null;
            this.levelNum = null;
            this.stopAllTimers();
            if (this.dom.pauseMenu) this.dom.pauseMenu.classList.remove('open');
            if (this.dom.progressContainer) this.dom.progressContainer.style.display = 'none';
            const go = this.dom.gameOverScreen;
            if (go) go.classList.add('hidden');
            document.querySelectorAll('.zombie, .projectile, .sun, .explosion, .particle, .mower, .plant').forEach(el => el.remove());
            document.querySelectorAll('.cell.occupied').forEach(c => c.classList.remove('occupied'));
            const headEls = this.dom.gameContainer.querySelectorAll('img[data-win-head]');
            headEls.forEach(el => el.remove());
            try { this.resetField(); } catch (e) { console.error('resetField error', e); }
            if (this.dom.lawnContainer) this.dom.lawnContainer.style.display = 'none';
            if (this.dom.topBar) this.dom.topBar.style.display = 'none';
            if (this.dom.toolsPanel) this.dom.toolsPanel.style.display = 'none';
            if (this.dom.menuOverlay) this.dom.menuOverlay.classList.remove('hidden');

            const startBtn = document.getElementById('startBtn');
            const shopBtn = document.getElementById('shopBtn');
            const shop2Btn = document.getElementById('shop2Btn');
            if (startBtn) startBtn.style.display = 'block';
            if (shopBtn) shopBtn.style.display = 'block';
            const wins = (window.Account && window.Account.data && window.Account.data.totalWins) || 0;
            const hasEchpochmak = window.Account && window.Account.data && window.Account.data.purchasedPlants && window.Account.data.purchasedPlants.includes('echpochmak');
            if (shop2Btn && (wins >= 3 || hasEchpochmak)) {
                shop2Btn.style.display = 'block';
            }

            if (window.Tutorial && window.Tutorial.refreshButtons) {
                try { window.Tutorial.refreshButtons(); } catch (e) {}
            }
            if (wasCampaign && window.Locations) window.Locations.showMenu();
            this.audioManager.playMenuMusic();
        }

        winGame() {
            if (!this.gameRunning || this.roundWon) return;
            if (window.Locations && this.locationId) {
                this.gameRunning = false;
                this.roundWon = true;
                this.stopAllTimers();
                this.audioManager.stopBackground();
                this.audioManager.playSound('win');
                window.Locations.onLevelComplete(this.locationId, this.levelNum);
                setTimeout(() => this.returnToMenu(), 1200);
                return;
            }
            this.gameRunning = false;
            this.roundWon = true;
            this.stopAllTimers();
            this.audioManager.stopBackground();
            this.audioManager.playSound('win');
            if (window.Account && window.Account.data) {
                window.Account.data.round = (window.Account.data.round || 1) + 1;
                if (window.Account.data.round > window.Account.data.progress.bestWave) {
                    window.Account.data.progress.bestWave = window.Account.data.round;
                }
                window.Account.data.totalWins = (window.Account.data.totalWins || 0) + 1;
                window.Account.emit();
            }
            if (window.Account && window.Account.data && window.Account.data.totalWins >= 3) {
                const shop2Btn = document.getElementById('shop2Btn');
                if (shop2Btn) shop2Btn.style.display = 'block';
                if (window.TutorialEchpochmak) {
                    setTimeout(() => {
                        if (window.TutorialEchpochmak) window.TutorialEchpochmak.start();
                    }, 1500);
                }
            }
            setTimeout(() => {
                this.returnToMenu();
            }, 1500);
        }

        startGame() {
            if (this.dom.lawnContainer) this.dom.lawnContainer.style.display = '';
            if (this.dom.topBar) this.dom.topBar.style.display = '';
            if (this.dom.toolsPanel) this.dom.toolsPanel.style.display = 'flex';
            this.gameRunning = true;
            this.isPaused = false;
            this.roundWon = false;
            this.spawnedZombies = 0;
            this.killedZombies = 0;
            this.firstZombieEntered = false;
            this.toolCooldowns = { shovel: 0, brick: 0 };
            this.bonusWaveSpawned = false;
            this.recalcCellSize();
            const campaign = window.Locations && window.Locations.getCurrentLevel();
            this.locationId = campaign ? campaign.locId : null;
            this.levelNum = campaign ? campaign.levelNum : null;
            const currentRound = campaign ? campaign.levelNum :
                ((window.Account && window.Account.data && window.Account.data.round) ? window.Account.data.round : 1);
            this.currentRound = currentRound;
            if (window.Locations) window.Locations.applyLocationVisual(this.locationId);

            if (campaign) {
                this.mainWaveZombies = 8 + (currentRound - 1) * 4;
                this.bonusWaveZombies = 0;
                this.totalZombies = this.mainWaveZombies;
            } else if (currentRound >= 3) {
                this.mainWaveZombies = 10;
                this.bonusWaveZombies = 10;
                this.totalZombies = this.mainWaveZombies + this.bonusWaveZombies;
            } else {
                this.mainWaveZombies = TOTAL_ZOMBIES + (currentRound - 1) * 5;
                this.bonusWaveZombies = 0;
                this.totalZombies = this.mainWaveZombies;
            }

            if (this.dom.progressContainer) this.dom.progressContainer.style.display = 'block';
            this.updateProgressBar();

            const spawnNext = () => {
                if (!this.gameRunning) return;
                if (this.isPaused) {
                    this.spawnTimeout = setTimeout(spawnNext, 1000);
                    return;
                }
                if (this.spawnedZombies >= this.mainWaveZombies) return;
                this.spawnZombie();
                this.spawnedZombies++;
                const minDelay = Math.max(1500, 3000 - (currentRound - 1) * 250);
                const nextDelay = minDelay + Math.random() * 3500;
                this.spawnTimeout = setTimeout(spawnNext, nextDelay);
            };
            this.spawnTimeout = setTimeout(spawnNext, 20000);

            const sunInterval = setInterval(() => { if (this.gameRunning && !this.isPaused) this.spawnSun(); }, 5000);
            this.intervals.push(sunInterval);

            const gameLoop = setInterval(() => {
                if (!this.gameRunning || this.isPaused) return;
                this.checkPeashooters();
                this.checkSunflowers();
                this.checkUshlepoks();
                this.checkMinas();
                this.updateCooldownVisuals();
                this.updateToolCooldownVisuals();
            }, 100);
            this.intervals.push(gameLoop);
        }

        updateProgressBar() {
            if (!this.dom.progressBar || !this.dom.progressHead) return;
            let pct;
            if (this.currentRound >= 3 && this.bonusWaveZombies > 0) {
                if (this.killedZombies < this.mainWaveZombies) {
                    pct = (this.killedZombies / this.mainWaveZombies) * 80;
                } else {
                    const bonusKilled = this.killedZombies - this.mainWaveZombies;
                    pct = 80 + (bonusKilled / this.bonusWaveZombies) * 20;
                }
            } else {
                pct = (this.killedZombies / this.totalZombies) * 100;
            }
            pct = Math.min(100, pct);
            this.dom.progressBar.style.width = pct + '%';
            this.dom.progressHead.style.right = pct + '%';

            if (this.currentRound >= 3 && !this.bonusWaveSpawned && this.killedZombies >= this.mainWaveZombies) {
                this.bonusWaveSpawned = true;
                this.spawnBonusWave();
            }

            if (pct >= 100 && !this.roundWon && this.gameRunning) {
                this.winGame();
            }
        }

        spawnBonusWave() {
            const rows = this.rows;
            const totalBonus = this.bonusWaveZombies;
            const perRow = Math.floor(totalBonus / rows);
            const extra = totalBonus % rows;
            const rowPlan = [];
            for (let r = 0; r < rows; r++) {
                rowPlan.push(perRow + (r < extra ? 1 : 0));
            }

            const spawnOne = () => {
                if (!this.gameRunning) return;
                let rowToSpawn = -1;
                for (let r = 0; r < rows; r++) {
                    if (rowPlan[r] > 0) {
                        rowToSpawn = r;
                        rowPlan[r]--;
                        break;
                    }
                }
                if (rowToSpawn === -1) return;
                this.spawnZombieAtRow(rowToSpawn);
                this.spawnedZombies++;
                if (rowPlan.some(c => c > 0)) {
                    setTimeout(spawnOne, 800 + Math.random() * 1200);
                }
            };
            spawnOne();
        }

        spawnZombieAtRow(row) {
            if (typeof this.spawnZombie === 'function') this.spawnZombie(row);
        }
    }

    window.AudioManager = AudioManager;
    window.Game = Game;
    window.IMAGES = IMAGES;
    window.AUDIO_FILES = AUDIO_FILES;
    window.PLANT_COOLDOWNS = PLANT_COOLDOWNS;
    window.CONE_HP = CONE_HP;
    window.ZOMBIE_HP = ZOMBIE_HP;
    window.USHLEPOK_CHEW_TIME = USHLEPOK_CHEW_TIME;
    window.USHLEPOK_BITE_TIME = USHLEPOK_BITE_TIME;
    window.USHLEPOK_SHOOT_DELAY = USHLEPOK_SHOOT_DELAY;
    window.USHLEPOK_SHOOT_DAMAGE = USHLEPOK_SHOOT_DAMAGE;
    window.USHLEPOK_RANGE_CELLS = USHLEPOK_RANGE_CELLS;
    window.EGG_KRUMI_CHANCE = EGG_KRUMI_CHANCE;
    window.MINA_ARM_TIME = MINA_ARM_TIME;
    window.MINA_DAMAGE = MINA_DAMAGE;
    window.MINA_HP = MINA_HP;
    window.MINA_DAMAGE_SECOND = MINA_DAMAGE_SECOND;
    window.MINA_SECOND_HIT_DELAY = MINA_SECOND_HIT_DELAY;
    window.ALL_PLANT_TYPES = ALL_PLANT_TYPES;
    window.addEventListener('load', () => {
        window.__game = new window.Game();
        setTimeout(() => { if (window.__game) window.__game.adjustScale(); }, 100);
        window.addEventListener('orientationchange', () => {
            setTimeout(() => { if (window.__game) window.__game.adjustScale(); }, 300);
        });
    });

    (function(){
        'use strict';
        if(!window.Game || !window.Game.prototype) return;
        var proto = window.Game.prototype;

        var _origReturn = proto.returnToMenu;
        if(typeof _origReturn === 'function'){
            proto.returnToMenu = function(){
                var res;
                try {
                    res = _origReturn.apply(this, arguments);
                } catch(e) { console.error('returnToMenu error', e); }

                try {
                    var locOverlay = document.getElementById('locationsOverlay');
                    if(locOverlay) locOverlay.classList.remove('open');
                    var menu = document.getElementById('menuOverlay');
                    if(menu){
                        menu.classList.remove('hidden');
                        menu.style.display = '';
                        menu.style.pointerEvents = '';
                        menu.style.visibility = '';
                        menu.style.opacity = '';
                    }
                    var startBtn = document.getElementById('startBtn');
                    var shopBtn = document.getElementById('shopBtn');
                    var shop2Btn = document.getElementById('shop2Btn');
                    if(startBtn) startBtn.style.display = 'block';
                    if(shopBtn) shopBtn.style.display = 'block';
                    var wins = (window.Account && window.Account.data && window.Account.data.totalWins) || 0;
                    var hasEchpochmak = window.Account && window.Account.data && window.Account.data.purchasedPlants && window.Account.data.purchasedPlants.includes('echpochmak');
                    if(shop2Btn && (wins >= 3 || hasEchpochmak)) shop2Btn.style.display = 'block';
                    if(window.Tutorial && window.Tutorial.refreshButtons){
                        try { window.Tutorial.refreshButtons(); } catch(e) {}
                    }
                } catch(e) { console.error('menu restore error', e); }

                try {
                    if(this.plants){
                        for(var r=0;r<this.rows;r++){
                            if(!this.plants[r]) continue;
                            for(var c=0;c<this.cols;c++){
                                var p = this.plants[r][c];
                                if(p && p.element && p.element.parentNode){
                                    p.element.parentNode.removeChild(p.element);
                                }
                                this.plants[r][c] = null;
                            }
                        }
                    }
                    document.querySelectorAll('.cell.occupied').forEach(function(c){ c.classList.remove('occupied'); });
                    document.querySelectorAll('.plant').forEach(function(p){ p.remove(); });
                } catch(e) { console.error('clear plants error', e); }

                return res;
            };
        }

        var _origStart = proto.startGame;
        if(typeof _origStart === 'function'){
            proto.startGame = function(){
                try {
                    document.querySelectorAll('.plant').forEach(function(p){ p.remove(); });
                    document.querySelectorAll('.cell.occupied').forEach(function(c){ c.classList.remove('occupied'); });
                    if(this.plants){
                        for(var r=0;r<this.rows;r++){
                            if(!this.plants[r]) continue;
                            for(var c=0;c<this.cols;c++) this.plants[r][c] = null;
                        }
                    }
                } catch(e) { console.error('clear plants on start error', e); }
                return _origStart.apply(this, arguments);
            };
        }
    })();
})();
