
(function () {
    'use strict';

    let currentStep = 0;
    let isInShop = false;
    let tutorialFinished = false;
    let playerName = "ИГРОК";
    let echpochmakTutorialActive = false;

    window.addEventListener('load', () => {
        let tries = 0;
        const tryInit = () => {
            tries++;
            const game = window.__game;
            const loadingEl = document.getElementById('loadingScreen');
            const loadingHidden = loadingEl && loadingEl.classList.contains('hidden');
            const menuEl = document.getElementById('menuOverlay');
            const menuShown = menuEl && !menuEl.classList.contains('hidden');

            if (window.Account && window.Account.data && game && (loadingHidden || menuShown)) {
                initTutorial();
                return;
            }
            if (tries > 300) {
                initTutorial();
                return;
            }
            setTimeout(tryInit, 200);
        };
        tryInit();
    });

    function initTutorial() {
        if (!window.Account || !window.Account.data) return;

        const pendingEchpochmak = localStorage.getItem('pendingEchpochmakTutorial');
        if (pendingEchpochmak === '1' && !window.Account.data.purchasedPlants.includes('echpochmak')) {
            localStorage.removeItem('pendingEchpochmakTutorial');
            finishTutorial(true);
            const tryStartEchpochmak = () => {
                const menuEl = document.getElementById('menuOverlay');
                const menuShown = menuEl && !menuEl.classList.contains('hidden');
                if (menuShown) {
                    startEchpochmakTutorial();
                    return;
                }
                setTimeout(tryStartEchpochmak, 200);
            };
            setTimeout(tryStartEchpochmak, 500);
            return;
        }

        const purchased = window.Account.data.purchasedPlants || [];
        if (purchased.includes('peashooter')) {
            finishTutorial(true);
            return;
        }
        if (tutorialFinished) return;

        playerName = window.Account.nick || "ИГРОК";
        const startBtn = document.getElementById('startBtn');
        const shopBtn = document.getElementById('shopBtn');

        if (startBtn) startBtn.style.display = 'none';
        if (shopBtn) shopBtn.style.display = 'none';

        const tut = document.getElementById('tutorialOverlay');
        if (tut) tut.classList.add('open');

        currentStep = 1;
        updateTutText(getStepText(currentStep));
        const nextBtn = document.getElementById('tutorialSpeechNext');
        if (nextBtn) {
            nextBtn.style.display = 'block';
            nextBtn.onclick = () => {
                currentStep++;
                updateTutText(getStepText(currentStep));

                if (currentStep === 3) {
                    if (shopBtn) shopBtn.style.display = 'block';
                    nextBtn.style.display = 'none';
                    const closeBtn = document.getElementById('tutorialSpeechClose');
                    if (closeBtn) closeBtn.style.display = 'flex';
                }
            };
        }

        const closeBtn = document.getElementById('tutorialSpeechClose');
        if (closeBtn) {
            closeBtn.onclick = () => {
                finishTutorial(true);
            };
        }

        if (shopBtn) {
            shopBtn.addEventListener('click', (e) => {
                if (tutorialFinished) return;
                e.stopImmediatePropagation();
                if (tut) tut.classList.remove('open');
                if (shopBtn) shopBtn.style.display = 'none';
                isInShop = true;
                window.__isTutorialShop = true;

                setTimeout(() => {
                    if (window.Shop) window.Shop.open();
                    updateShopText("ПРИВЕТ, Я ТЕБЕ ДАМ ГОРОХОСТРЕЛА, БЕСПЛАТНО НЕ БОЙСЯ. КУПИ ЕГО И МОЖЕШЬ ВЫЙТИ ИЗ МАГАЗИНА");
                    const backBtn = document.getElementById('shopBackBtn');
                    if (backBtn) backBtn.style.display = 'block';
                }, 100);
            }, true);
        }

        if (startBtn) {
            startBtn.addEventListener('click', () => {
                if (!tutorialFinished && currentStep === 5) {
                    tutorialFinished = true;
                    if (tut) tut.classList.remove('open');

                    setTimeout(() => {
                        if (tut) tut.classList.add('open');
                        updateTutText("У ТЕБЯ ЕСТЬ ГОРОХОСТРЕЛ ЗА 100 СОЛНЦЕ, ПОСАДИ ЕГО НА ЛЮБУЮ КЛЕТКУ");
                        const nextB = document.getElementById('tutorialSpeechNext');
                        if (nextB) nextB.style.display = 'none';
                        const closeB = document.getElementById('tutorialSpeechClose');
                        if (closeB) closeB.style.display = 'flex';

                        setTimeout(() => {
                            if (tut) tut.classList.remove('open');
                        }, 8000);
                    }, 500);
                }
            }, true);
        }
    }

    function getStepText(step) {
        if (step === 1) return "ХАЙЙ, ПРИВЕТ НОВЫЙ ИГРОК";
        if (step === 2) return "СЛЕВА В ВЕРХНЕМ УГЛУ ТВОЙ ПРОФИЛЬ, МОЖЕШЬ ИЗМЕНИТЬ ИМЯ ИЛИ АВАТАРКУ";
        if (step === 3) return playerName.toUpperCase() + ", ИНТЕРЕСНО, НУ ТЕПЕРЬ ПОЙДЕМ В МАГАЗИН, ВОТ ТУТ ПОЯВИЛАСЬ КНОПКА";
        if (step === 4) return "ПРИВЕТ, Я ТЕБЕ ДАМ ГОРОХОСТРЕЛА, БЕСПЛАТНО НЕ БОЙСЯ. КУПИ ЕГО И МОЖЕШЬ ВЫЙТИ ИЗ МАГАЗИНА";
        if (step === 5) return "ПОЯВИЛАСЬ КНОПКА СТАРТА, НАЖМИ НА НЕЕ ЧТО БЫ ПРИЙТИ НА ПОЛЕ";
        if (step === 6) return "У ТЕБЯ ЕСТЬ ГОРОХОСТРЕЛ ЗА 100 СОЛНЦЕ, ПОСАДИ ЕГО НА ЛЮБУЮ КЛЕТКУ";
        return "";
    }

    function updateTutText(text) {
        const sp = document.getElementById('tutorialSpeechText');
        if (sp) sp.textContent = text;
    }

    function updateShopText(text) {
        const sp = document.getElementById('shopSpeechText');
        if (sp) sp.textContent = text;
    }

    function finishTutorial(skip) {
        const tut = document.getElementById('tutorialOverlay');
        if (tut) tut.classList.remove('open');
        tutorialFinished = true;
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
    }

    function refreshButtons() {
        const startBtn = document.getElementById('startBtn');
        const shopBtn = document.getElementById('shopBtn');
        const shop2Btn = document.getElementById('shop2Btn');
        const purchased = window.Account && window.Account.data && window.Account.data.purchasedPlants;
        const hasPeashooter = purchased && purchased.includes('peashooter');
        const tutEl = document.getElementById('tutorialOverlay');
        const tutActive = tutEl && tutEl.classList.contains('open');
        if (tutorialFinished || (hasPeashooter && !tutActive)) {
            if (startBtn) startBtn.style.display = 'block';
            if (shopBtn) shopBtn.style.display = 'block';
            const wins = (window.Account && window.Account.data && window.Account.data.totalWins) || 0;
            const hasEchpochmak = purchased && purchased.includes('echpochmak');
            if (shop2Btn && (wins >= 3 || hasEchpochmak)) {
                shop2Btn.style.display = 'block';
            }
        }
    }

    function startEchpochmakTutorial() {
        if (echpochmakTutorialActive) return;
        if (!window.Account || !window.Account.data) return;
        if (window.Account.data.purchasedPlants.includes('echpochmak')) return;
        echpochmakTutorialActive = true;
        window.__isEchpochmakTutorial = true;

        const tut = document.getElementById('tutorialOverlay');
        const textEl = document.getElementById('tutorialSpeechText');
        const nextBtn = document.getElementById('tutorialSpeechNext');
        const closeBtn = document.getElementById('tutorialSpeechClose');
        const shop2Btn = document.getElementById('shop2Btn');

        if (tut) tut.classList.add('open');
        if (textEl) textEl.textContent = 'Привет. Я эчпочмак. Зайди в мой магазин, там тебя ждёт подарок.';
        if (nextBtn) {
            nextBtn.style.display = 'block';
            nextBtn.onclick = () => {
                if (tut) tut.classList.remove('open');
                if (shop2Btn) shop2Btn.style.display = 'block';
                nextBtn.style.display = 'none';
                if (closeBtn) closeBtn.style.display = 'flex';
            };
        }
        if (closeBtn) {
            closeBtn.onclick = () => {
                if (tut) tut.classList.remove('open');
                if (shop2Btn) shop2Btn.style.display = 'block';
            };
        }

        if (shop2Btn) {
            shop2Btn.addEventListener('click', () => {
                window.__isEchpochmakTutorial = true;
                setTimeout(() => {
                    if (window.Shop2) window.Shop2.open();
                    const sp = document.getElementById('shop2SpeechText');
                    if (sp) sp.textContent = 'Держи подарок. Это растение эчпочмак. Бесплатно.';
                }, 100);
            }, true);
        }
    }

    window.Tutorial = { refreshButtons };
    window.TutorialEchpochmak = { start: startEchpochmakTutorial };
})();
