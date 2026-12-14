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
                                this.roundWon = true;
                this.stopAllTimers();
                this.audioManager.stopBackground();
                this.audioManager.playSound('win');
                window.Locations.onLevelComplete(this.locationId, this.levelNum);
                setTimeout(() => this.returnToMenu(), 1200);
                return;
            }
            if (this.currentRound >= 3) {
                this.gameRunning = false;
                this.roundWon = true;
                this.stopAllTimers();
                this.audioManager.stopBackground();
                this.audioManager.playSound('win');
                if (window.Account && window.Account.data) {
                    window.Account.data.totalWins = (window.Account.data.totalWins || 0) + 1;
                    window.Account.emit();
                }
                setTimeout(() => {
                    this.returnToMenu();
                }, 2000);
                return;
            }
            this.roundWon = true;
            this.gameRunning = false;
            this.stopAllTimers();
            this.audioManager.stopBackground();
            this.audioManager.playSound('win');
            this.showRoundWinScreen();
        }

        startGame() {
            this.locationId = null;
            this.levelNum = null;
            const campaign = window.Locations && window.Locations.getCurrentLevel();
            this.locationId = campaign ? campaign.locId : null;
            this.levelNum = campaign ? campaign.levelNum : null;
            this.totalZombies = campaign ? 8 + (campaign.levelNum - 1) * 4 : TOTAL_ZOMBIES;
            this.roundWon = false;
            this.currentRound = 1;
            this.mainWaveZombies = this.totalZombies;
            this.bonusWaveZombies = 0;
            this.bonusWaveSpawned = false;
            this.gameRunning = true;
            this.isPaused = false;
            if (this.dom.menuOverlay) this.dom.menuOverlay.classList.add('hidden');
            if (this.dom.gameOverScreen) this.dom.gameOverScreen.classList.add('hidden');
            if (this.dom.lawnContainer) this.dom.lawnContainer.style.display = 'flex';
            if (this.dom.topBar) this.dom.topBar.style.display = 'flex';
            if (this.dom.toolsPanel) this.dom.toolsPanel.style.display = 'flex';
            if (this.dom.progressContainer) this.dom.progressContainer.style.display = 'block';
            if (this.dom.pauseMenu) this.dom.pauseMenu.classList.remove('open');
            if (window.Locations) window.Locations.applyLocationVisual(this.locationId);
            this.resetField();
            this.spawnedZombies = 0;
            this.killedZombies = 0;
            this.firstZombieEntered = false;
            this.roundWon = false;
            this.updateProgressBar();
            this.audioManager.stopMenuMusic();
            if (this.audioManager.musicEnabled) this.audioManager.playBackground();
            this.startSunSpawner();
            this.startZombieSpawner();
            this.startCooldownUpdater();
        }

        startSunSpawner() {
            const interval = setInterval(() => {
                if (this.gameRunning && !this.isPaused) this.spawnSun();
            }, 7000);
            this.intervals.push(interval);
        }

        startCooldownUpdater() {
            const interval = setInterval(() => {
                if (!this.gameRunning || this.isPaused) return;
                this.updateCooldownVisuals();
                this.updateToolCooldownVisuals();
            }, 100);
            this.intervals.push(interval);
        }

        startZombieSpawner() {
            if (!this.gameRunning || this.isPaused) return;
            if (this.spawnedZombies >= this.totalZombies) return;
            const delay = Math.max(1800, 6500 - this.spawnedZombies * 250);
            this.spawnTimeout = setTimeout(() => {
                if (!this.gameRunning || this.isPaused) return;
                const rowToSpawn = Math.floor(Math.random() * this.rows);
                this.spawnZombieAtRow(rowToSpawn);
                this.spawnedZombies++;
                this.startZombieSpawner();
            }, delay);
        }

        spawnZombieAtRow(row) {
            if (typeof this.spawnZombie === 'function') {
                this.spawnZombie(row);
            }
        }

        showRoundWinScreen() {
            const overlay = document.createElement('div');
            overlay.className = 'round-win-overlay';
            overlay.innerHTML = '<div class="round-win-title">УРОВЕНЬ ПРОЙДЕН!</div><div class="round-win-subtitle">Готовься к следующей волне</div>';
            this.dom.gameContainer.appendChild(overlay);
            const timer = setTimeout(() => {
                overlay.remove();
                this.currentRound++;
                this.roundWon = false;
                this.resetField();
                this.gameRunning = true;
                this.totalZombies = TOTAL_ZOMBIES;
                this.mainWaveZombies = TOTAL_ZOMBIES;
                this.spawnedZombies = 0;
                this.killedZombies = 0;
                this.startZombieSpawner();
                this.audioManager.playBackground();
            }, 2500);
            this.timeouts.push(timer);
        }

        updateProgressBar() {
            const bar = this.dom.progressBar;
            const head = this.dom.progressHead;
            if (!bar || !head) return;
            const total = Math.max(1, this.totalZombies);
            const percent = Math.min(100, (this.killedZombies / total) * 100);
            bar.style.width = percent + '%';
            head.style.left = percent + '%';
            if (this.killedZombies >= this.totalZombies && this.spawnedZombies >= this.totalZombies && this.zombies.length === 0) {
                this.winGame();
            }
        }
