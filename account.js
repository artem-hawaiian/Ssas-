(function () {
    'use strict';

    const STORAGE_KEY = 'pvm_account_v1';
    const DEFAULT_NICK = 'аноним';
    const NICK_MAX = 20;

    const DEFAULT_AVATARS = [
        'avatar/9036.png',
        'avatar/avatar1.png',
        'avatar/avatar2.png',
        'avatar/avatar3.png',
        'avatar/avatar4.png',
        'avatar/avatar5.png'
    ];

    function loadAccount() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        const randomAvatar = DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)];
        const acc = {
            nick: DEFAULT_NICK,
            avatar: randomAvatar,
            coins: 0,
            round: 1,
            progress: { zombiesKilled: 0, gamesPlayed: 0, bestWave: 0 },
            purchasedPlants: [],
            equippedPlant: null
        };
        saveAccount(acc);
        return acc;
    }

    function saveAccount(acc) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(acc)); } catch (e) {}
    }

    function convertToPng(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    const size = 128;
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    const side = Math.min(img.width, img.height);
                    const sx = (img.width - side) / 2;
                    const sy = (img.height - side) / 2;
                    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
                    resolve(canvas.toDataURL('image/png'));
                };
                img.onerror = reject;
                img.src = reader.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    const Account = {
        data: null,
        listeners: [],

        init() {
            this.data = loadAccount();
            if (typeof this.data.nick !== 'string') this.data.nick = DEFAULT_NICK;
            if (this.data.nick.length > NICK_MAX) this.data.nick = this.data.nick.slice(0, NICK_MAX);
            if (!this.data.avatar) this.data.avatar = DEFAULT_AVATARS[0];
            if (typeof this.data.coins !== 'number') this.data.coins = 0;
            if (typeof this.data.round !== 'number') this.data.round = 1;
            if (!this.data.progress) this.data.progress = { zombiesKilled: 0, gamesPlayed: 0, bestWave: 0 };
            if (!Array.isArray(this.data.purchasedPlants)) this.data.purchasedPlants = [];
            saveAccount(this.data);
            this.render();

            const resetBtn = document.getElementById('resetProgressBtn');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    if (confirm('Сбросить весь прогресс?')) {
                        localStorage.removeItem(STORAGE_KEY);
                        location.reload();
                    }
                });
            }
        },

        onChange(fn) { this.listeners.push(fn); },
        emit() {
            saveAccount(this.data);
            this.render();
            this.listeners.forEach(fn => { try { fn(this.data); } catch (e) {} });
        },

        get nick() { return this.data.nick; },
        get avatar() { return this.data.avatar; },
        get coins() { return this.data.coins; },

        setNick(nick) {
            nick = (nick || '').trim();
            if (!nick) nick = DEFAULT_NICK;
            if (nick.length > NICK_MAX) nick = nick.slice(0, NICK_MAX);
            this.data.nick = nick;
            this.emit();
        },

        async setAvatarFromFile(file) {
            if (!file) return false;
            if (!file.type.startsWith('image/')) return false;
            try {
                const png = await convertToPng(file);
                this.data.avatar = png;
                this.emit();
                return true;
            } catch (e) {
                return false;
            }
        },

        addCoins(n) {
            this.data.coins = Math.max(0, this.data.coins + n);
            this.emit();
        },

        spendCoins(n) {
            if (this.data.coins < n) return false;
            this.data.coins -= n;
            this.emit();
            return true;
        },

        addKill() {
            this.data.progress.zombiesKilled++;
            this.emit();
        },

        render() {
            let box = document.getElementById('accountWidget');
            if (!box) {
                box = document.createElement('div');
                box.id = 'accountWidget';
                box.className = 'account-widget';
                box.innerHTML = `
                    <div class="account-avatar-wrap">
                        <img id="accountAvatar" class="account-avatar" alt="">
                        <label class="account-avatar-edit" title="Сменить аватарку">✎
                            <input type="file" id="accountAvatarInput" accept="image/*" style="display:none">
                        </label>
                    </div>
                    <div class="account-nick" id="accountNick" title="Изменить ник"></div>
                    <div class="account-coins" title="Тикетгиф">
                        <img src="gifmoney.png" alt="">
                        <span id="accountCoins">0</span>
                    </div>
                `;
                const menu = document.getElementById('menuOverlay');
                if (menu) menu.appendChild(box);
                else document.body.appendChild(box);

                box.querySelector('#accountNick').addEventListener('click', () => {
                    const cur = this.data.nick;
                    const val = prompt('Введи ник (до 20 символов):', cur);
                    if (val !== null) this.setNick(val);
                });
                box.querySelector('#accountAvatarInput').addEventListener('change', async (e) => {
                    const f = e.target.files && e.target.files[0];
                    if (f) await this.setAvatarFromFile(f);
                    e.target.value = '';
                });
            }
            const av = document.getElementById('accountAvatar');
            const nk = document.getElementById('accountNick');
            const cn = document.getElementById('accountCoins');
            if (av) av.src = this.data.avatar;
            if (nk) nk.textContent = this.data.nick;
            if (cn) cn.textContent = this.data.coins;
        }
    };

    window.Account = Account;
    document.addEventListener('DOMContentLoaded', () => Account.init());
})();
