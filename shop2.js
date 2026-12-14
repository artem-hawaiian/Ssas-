(function () {
    'use strict';

    const ECHPOCHMAK_FRAZY = [
        'Чё тыкаешь? Сигарета упадёт.',
        'Я курю не только табак))',
        'Эх, раньше торговля шла лучше, люди покупали, а не просто смотрели',
        'Иногда нужно знать когда остановится… ',
        'За столь долгое время я понял одну истину: счастье не в деньгах, а в их количестве ',
        'Помню я потушил сигарету об бомжа, так я и познакомился с Лёхой NO.13',
        'Сигареты это вредно? Не переживай, там растения…',
        'БУЭЭ… извини',
        'Эта сила в трёх углах, с мягкой корочкой в руках…',
        'Они убили кенни!',
        'Сволочи!',
        'Зачем нужен психолог если можно прости 30км под рэп?',
        'Жизненный опыт из книг не подцепишь',
        'Айоу, чё-кого?',
        'Лишь утратив всё до конца, мы обретаем свободу…',
        'Вабба-лабба-даб-даб!',
        '42',
        'Почему ты такой серьёзный?',
        'Осталось 28 дней, 6 часов, 42 минуты и 12 секунд… О чём это я? Забей.'
    ];

    const ECHPOCHMAK_BUY_FRAZY = [
        'Бери не пожалеешь. Или пожалеешь. Но деньги я тебе в любом случае не верну.',
        'Это улучшение стоит своих денег. Наверное.',
        'О, это хорошая штука. Проверено мной. Ну почти.'
    ];

    const UPGRADE_ITEMS = [
        { id: 'damage', name: 'Урон +', img: 'damage up.png', price: 300, max: 3, target: 'plant' },
        { id: 'health', name: 'Здоровье +', img: 'heath up.png', price: 300, max: 3, target: 'plant' },
        { id: 'cooldown', name: 'КД семян -', img: 'cooldown up.png', price: 400, max: 3, target: 'global' },
        { id: 'chew', name: 'Жевание -', img: 'amamam up.png', price: 400, max: 3, target: 'ushlepok' },
        { id: 'boom', name: 'Взрыв +', img: 'boom up.png', price: 500, max: 3, target: 'mina' }
    ];

    const TOOL_ITEMS = [
        { id: 'shovel', name: 'Лопата', img: 'лопата.png', price: 500, once: true },
        { id: 'brick', name: 'Кирпич', img: 'кирпич.png', price: 200, once: false }
    ];

    const DAMAGE_PLANTS = ['peashooter', 'ushlepok', 'mina'];

    let shop2Audio = null;
    let selectedPlantForUpgrade = null;

    function say(text) {
        const sp = document.getElementById('shop2SpeechText');
        if (sp) sp.textContent = text;
    }

    function randomFraza() {
        return ECHPOCHMAK_FRAZY[Math.floor(Math.random() * ECHPOCHMAK_FRAZY.length)];
    }

    function randomBuyFraza() {
        return ECHPOCHMAK_BUY_FRAZY[Math.floor(Math.random() * ECHPOCHMAK_BUY_FRAZY.length)];
    }

    function openShop2() {
        const page = document.getElementById('shop2Page');
        if (!page) return;
        if (page.classList.contains('open')) return;

        const menu = document.getElementById('menuOverlay');
        if (menu) {
            menu.classList.add('hidden');
            menu.style.display = 'none';
        }

        page.classList.add('open');
        renderShelf2();
        updateCoins2();

        if (window.__game && window.__game.audioManager && window.__game.audioManager.musicEnabled) {
            try {
                shop2Audio = new Audio('3shop.mp3');
                shop2Audio.loop = true;
                shop2Audio.volume = 0.4;
                shop2Audio.play().catch(() => {});
            } catch (e) {}
        }

        if (!window.__isEchpochmakTutorial) {
            say('Привет. Я эчпочмак. Тут улучшения и предметы.');
        }

        const backBtn = document.getElementById('shop2BackBtn');
        if (backBtn) {
            backBtn.style.display = 'block';
            backBtn.onclick = function (e) {
                e.preventDefault();
                e.stopPropagation();
                closeShop2();
            };
        }

        const zheka = document.getElementById('shop2Echpochmak');
        if (zheka && !zheka.dataset.bound) {
            zheka.dataset.bound = '1';
            zheka.addEventListener('click', () => say(randomFraza()));
        }
    }

    function closeShop2() {
        const page = document.getElementById('shop2Page');
        if (!page) return;
        page.classList.remove('open');
        if (shop2Audio) { shop2Audio.pause(); shop2Audio = null; }

        const menu = document.getElementById('menuOverlay');
        if (menu) {
            menu.classList.remove('hidden');
            menu.style.display = '';
        }
        window.__isEchpochmakTutorial = false;

        if (window.__game && window.__game.audioManager) {
            try { window.__game.audioManager.playMenuMusic(); } catch (e) {}
        }
    }

    function updateCoins2() {
        const el = document.getElementById('shop2Coins');
        if (el && window.Account) el.textContent = window.Account.coins;
    }

    function getUpgrades2() {
        if (!window.Account || !window.Account.data) return null;
        if (!window.Account.data.upgrades) {
            window.Account.data.upgrades = {
                damage: {},
                health: {},
                cooldown: 0,
                chew: 0,
                boom: 0
            };
        }
        return window.Account.data.upgrades;
    }

    function getTools2() {
        if (!window.Account || !window.Account.data) return null;
        if (!window.Account.data.purchasedTools) {
            window.Account.data.purchasedTools = [];
        }
        return window.Account.data.purchasedTools;
    }

    function getUpgradeCount(item, up) {
        if (item.target === 'plant') {
            if (!selectedPlantForUpgrade) return 0;
            return up[item.id][selectedPlantForUpgrade] || 0;
        }
        if (item.target === 'ushlepok') return up.chew || 0;
        if (item.target === 'mina') return up.boom || 0;
        return up[item.id] || 0;
    }

    function isUpgradeAvailable(item, acc, up) {
        if (item.target === 'plant') {
            if (!selectedPlantForUpgrade) return false;
            if (item.id === 'damage' && !DAMAGE_PLANTS.includes(selectedPlantForUpgrade)) return false;
            return true;
        }
        if (item.target === 'ushlepok') return acc.data.purchasedPlants.includes('ushlepok');
        if (item.target === 'mina') return acc.data.purchasedPlants.includes('mina');
        return true;
    }

    function buyUpgrade(item) {
        const acc = window.Account;
        const up = getUpgrades2();
        if (!acc || !up || !acc.data) return;

        if (!isUpgradeAvailable(item, acc, up)) {
            say('Сначала купи нужное растение.');
            return;
        }

        if (item.target === 'plant') {
            if (!selectedPlantForUpgrade) {
                say('Выбери растение, на которое купить улучшение.');
                return;
            }
            const type = selectedPlantForUpgrade;
            if (!up[item.id][type]) up[item.id][type] = 0;
            if (up[item.id][type] >= item.max) {
                say('На это растение больше нельзя.');
                return;
            }
            if (acc.coins < item.price) {
                say('Мало монет.');
                return;
            }
            if (acc.spendCoins(item.price)) {
                up[item.id][type]++;
                acc.emit();
                updateCoins2();
                say(randomBuyFraza());
                if (window.__game && window.__game.audioManager) window.__game.audioManager.playSound('buy');
                renderShelf2();
            }
            return;
        }

        const cur = getUpgradeCount(item, up);
        if (cur >= item.max) {
            say('Максимум куплено.');
            return;
        }
        if (acc.coins < item.price) {
            say('Мало монет.');
            return;
        }
        if (acc.spendCoins(item.price)) {
            if (item.target === 'ushlepok') up.chew = (up.chew || 0) + 1;
            else if (item.target === 'mina') up.boom = (up.boom || 0) + 1;
            else up[item.id] = (up[item.id] || 0) + 1;
            acc.emit();
            updateCoins2();
            say(randomBuyFraza());
            if (window.__game && window.__game.audioManager) window.__game.audioManager.playSound('buy');
            renderShelf2();
        }
    }

    function buyTool(item) {
        const acc = window.Account;
        const tools = getTools2();
        if (!acc || !tools || !acc.data) return;

        if (item.once && tools.includes(item.id)) {
            say('Это уже куплено.');
            return;
        }
        if (acc.coins < item.price) {
            say('Мало монет.');
            return;
        }
        if (acc.spendCoins(item.price)) {
            tools.push(item.id);
            acc.emit();
            updateCoins2();
            say(randomBuyFraza());
            if (window.__game && window.__game.audioManager) window.__game.audioManager.playSound('buy');
            if (window.__game) window.__game.renderToolsPanel();
            renderShelf2();
        }
    }

    function renderShelf2() {
        const shelf = document.getElementById('shop2Bank');
        if (!shelf || !window.Account || !window.Account.data) return;
        const acc = window.Account;
        const up = getUpgrades2();
        const tools = getTools2();

        shelf.innerHTML = '';
        const grid = document.createElement('div');
        grid.className = 'shop-grid';

        if (!acc.data.purchasedPlants.includes('echpochmak')) {
            const echpochmakSlot = document.createElement('div');
            echpochmakSlot.className = 'shop-slot';
            echpochmakSlot.innerHTML = `
                <img class="shop-slot-img" src="э.png" alt="Эчпочмак">
                <div class="shop-slot-tag"><span>ПОДАРОК</span></div>
                <button class="shop-detail-buy">ЗАБРАТЬ</button>
            `;
            echpochmakSlot.addEventListener('click', () => {
                acc.data.purchasedPlants.push('echpochmak');
                acc.emit();
                say('Держи подарок. Это растение эчпочмак.');
                if (window.__game && window.__game.audioManager) window.__game.audioManager.playSound('buy');
                renderShelf2();
            });
            grid.appendChild(echpochmakSlot);
        }

        const plantTypes = ['peashooter', 'sunflower', 'ushlepok', 'egg', 'mina'];
        const purchasedPlants = acc.data.purchasedPlants.filter(t => plantTypes.includes(t));

        if (selectedPlantForUpgrade && !purchasedPlants.includes(selectedPlantForUpgrade)) {
            selectedPlantForUpgrade = null;
        }

        const selector = document.createElement('div');
        selector.className = 'shop2-plant-selector';
        selector.innerHTML = '<div class="shop2-selector-label">Растение для улучшений:</div>';
        purchasedPlants.forEach(t => {
            const btn = document.createElement('button');
            btn.className = 'shop2-plant-btn' + (selectedPlantForUpgrade === t ? ' selected' : '');
            const names = { peashooter: 'Горох', sunflower: 'Подсолнух', ushlepok: 'Ушлепок', egg: 'Яйцо', mina: 'Мина' };
            btn.textContent = names[t] || t;
            btn.addEventListener('click', () => {
                selectedPlantForUpgrade = t;
                renderShelf2();
            });
            selector.appendChild(btn);
        });
        shelf.appendChild(selector);

        UPGRADE_ITEMS.forEach(item => {
            const available = isUpgradeAvailable(item, acc, up);
            const boughtCount = getUpgradeCount(item, up);
            const maxCount = item.max;
            const isMax = boughtCount >= maxCount;
            const poor = acc.coins < item.price;

            let label = 'КУПИТЬ';
            if (!available) {
                if (item.id === 'damage' && selectedPlantForUpgrade && !DAMAGE_PLANTS.includes(selectedPlantForUpgrade)) {
                    label = 'НЕТ СМЫСЛА';
                } else {
                    label = 'НЕТ РАСТЕНИЯ';
                }
            }
            else if (isMax) label = 'МАКС';
            else if (poor) label = 'МАЛО МОНЕТ';

            const slot = document.createElement('div');
            slot.className = 'shop-slot' + (!available ? ' cant' : '');
            slot.innerHTML = `
                <img class="shop-slot-img" src="${item.img}" alt="${item.name}">
                <div class="shop-slot-tag"><img src="gifmoney.png" alt=""><span>${item.price}</span></div>
                <div class="shop-slot-count">${boughtCount}/${maxCount}</div>
                <button class="shop-detail-buy" ${!available || isMax || poor ? 'disabled' : ''}>${label}</button>
            `;
            slot.addEventListener('click', () => buyUpgrade(item));
            slot.querySelector('.shop-detail-buy').addEventListener('click', (e) => {
                e.stopPropagation();
                buyUpgrade(item);
            });
            grid.appendChild(slot);
        });

        TOOL_ITEMS.forEach(item => {
            const bought = item.once && tools.includes(item.id);
            const poor = acc.coins < item.price;
            const slot = document.createElement('div');
            slot.className = 'shop-slot' + (bought ? ' bought' : '');
            let label = 'КУПИТЬ';
            if (bought) label = 'КУПЛЕНО';
            else if (poor) label = 'МАЛО МОНЕТ';
            slot.innerHTML = `
                <img class="shop-slot-img" src="${item.img}" alt="${item.name}">
                ${bought ? '<div class="shop-slot-sold">ПРОДАНО</div>' : ''}
                <div class="shop-slot-tag"><img src="gifmoney.png" alt=""><span>${item.price}</span></div>
                <button class="shop-detail-buy" ${bought || poor ? 'disabled' : ''}>${label}</button>
            `;
            slot.addEventListener('click', () => buyTool(item));
            slot.querySelector('.shop-detail-buy').addEventListener('click', (e) => {
                e.stopPropagation();
                buyTool(item);
            });
            grid.appendChild(slot);
        });

        shelf.appendChild(grid);
    }

    window.Shop2 = { open: openShop2, close: closeShop2, UPGRADE_ITEMS, TOOL_ITEMS };
})();
