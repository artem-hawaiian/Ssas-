(function () {
    'use strict';

    const DROP_TABLE = [
        { type: 'common',  chance: 0.30, tickets: 20, img: 'gifmoney.png' },
        { type: 'gold',    chance: 0.10, tickets: 50, img: 'gifmoney.png' },
        { type: 'diamond', chance: 0.08, tickets: 100, img: 'gifmoney.png' }
    ];

    function rollDrop() {
        const r = Math.random();
        let acc = 0;
        for (const d of DROP_TABLE) {
            acc += d.chance;
            if (r < acc) return d;
        }
        return null;
    }

    function onZombieKilled(row, zombieX) {
        if (window.Account) window.Account.addKill();

        const drop = rollDrop();
        if (!drop) return null;

        const game = window.__game;
        if (!game) return null;

        if (game.audioManager) {
            game.audioManager.playSound('money');
        }

        const ticketImg = document.createElement('img');
        ticketImg.src = drop.img;
        ticketImg.className = 'sun';
        ticketImg.style.width = '45px';
        ticketImg.style.height = '45px';
        ticketImg.style.position = 'absolute';
        ticketImg.style.zIndex = '15';
        ticketImg.style.cursor = 'pointer';

        const currentX = Math.max(20, zombieX);
        const currentY = (game.cellHeight / 2) - 22;

        ticketImg.style.left = `${currentX}px`;
        ticketImg.style.top = `${currentY}px`;

        const rowElement = document.querySelector(`.row[data-row="${row}"]`);
        if (rowElement) {
            rowElement.appendChild(ticketImg);
        } else {
            return null;
        }

        const blinkAnim = ticketImg.animate([
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0.35, transform: 'scale(0.92)' },
            { opacity: 1, transform: 'scale(1)' }
        ], {
            duration: 700,
            iterations: Infinity
        });

        let isCollected = false;

        ticketImg.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isCollected) return;
            isCollected = true;
            blinkAnim.cancel();

            if (window.Account) window.Account.addCoins(drop.tickets);
            if (game.audioManager) game.audioManager.playSound('coin');

            ticketImg.remove();
            if (window.Account) window.Account.emit();
        });

        setTimeout(() => {
            if (!isCollected && ticketImg.parentNode) {
                blinkAnim.cancel();
                ticketImg.classList.add('sun-fade-out');
                setTimeout(() => { if (ticketImg.parentNode) ticketImg.remove(); }, 500);
            }
        }, 10000);

        return drop;
    }

    window.Tickets = { onZombieKilled, rollDrop, DROP_TABLE };
})();
