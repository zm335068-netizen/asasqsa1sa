const db = require('./db');

const DEMORGAN_DIMENSION = 2;

const PRISON_SPAWN = new mp.Vector3(1667.87, 2535.17, 45.56);
const RELEASE_SPAWN = new mp.Vector3(1846.44, 2585.71, 45.67);

const BOUNDS = {
    minX: 1620.13,
    maxX: 1785.43,
    minY: 2614.36,
    maxY: 2646.25
};

const active = new Map();
let tableReady = null;
let checking = false;

function ensureTable() {
    if (!tableReady) {
        tableReady = db.query(`
            CREATE TABLE IF NOT EXISTS player_demorgan (
                account_id INT PRIMARY KEY,
                release_at BIGINT NOT NULL,
                admin_name VARCHAR(64) NOT NULL,
                reason VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    }
    return tableReady;
}

function announce(message) {
    mp.players.forEach(player => {
        player.outputChatBox(message);
    });
}

function findOnlineByAccount(accountId) {
    let found = null;

    mp.players.forEach(player => {
        if (Number(player.accountId) === Number(accountId)) {
            found = player;
        }
    });

    return found;
}

function isInsideArea(position) {
    return position &&
        position.x >= BOUNDS.minX &&
        position.x <= BOUNDS.maxX &&
        position.y >= BOUNDS.minY &&
        position.y <= BOUNDS.maxY;
}

function moveToPrison(player, forceSpawn = false) {
    player.dimension = DEMORGAN_DIMENSION;

    if (forceSpawn && typeof player.spawn === 'function') {
        player.spawn(PRISON_SPAWN);
    } else {
        player.position = PRISON_SPAWN;
    }

    player.dimension = DEMORGAN_DIMENSION;
    player.setVariable('inDemorgan', true);
}

function moveFromPrison(player) {
    player.dimension = 0;
    player.position = RELEASE_SPAWN;
    player.setVariable('inDemorgan', false);
}

function checkAdminPermission(admin, target) {
    if (!admin || Number(admin.adminLevel || 0) < 2) {
        if (admin) admin.outputChatBox('!{#ef4444}Для этого действия нужен 2 уровень администрации.');
        return false;
    }

    if (!target || target === admin) {
        admin.outputChatBox('!{#ef4444}Нельзя применить это действие к себе или неизвестному игроку.');
        return false;
    }

    if (Number(target.adminLevel || 0) >= Number(admin.adminLevel || 0)) {
        admin.outputChatBox('!{#ef4444}Нельзя наказать администратора равного или более высокого уровня.');
        return false;
    }

    if (!target.accountId) {
        admin.outputChatBox('!{#ef4444}У игрока не найден аккаунт.');
        return false;
    }

    return true;
}

async function detain(admin, target, minutes, reason) {
    await ensureTable();

    if (!checkAdminPermission(admin, target)) return false;

    minutes = Math.floor(Number(minutes));
    reason = String(reason || '').trim().slice(0, 255);

    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10080) {
        admin.outputChatBox('!{#ef4444}Укажи срок от 1 до 10080 минут.');
        return false;
    }

    if (!reason) {
        admin.outputChatBox('!{#ef4444}Укажи причину заключения.');
        return false;
    }

    const releaseAt = Date.now() + minutes * 60000;

    await db.query(`
        INSERT INTO player_demorgan (account_id, release_at, admin_name, reason)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            release_at = VALUES(release_at),
            admin_name = VALUES(admin_name),
            reason = VALUES(reason),
            created_at = CURRENT_TIMESTAMP
    `, [target.accountId, releaseAt, admin.name, reason]);

    active.set(Number(target.accountId), releaseAt);
    moveToPrison(target);

    target.outputChatBox(
        `!{#ef4444}Вы отправлены в деморган на ${minutes} мин. Причина: ${reason}`
    );

    announce(
        `!{#e58a32}[DEМORGAN] ${admin.name} отправил ${target.name} в деморган на ${minutes} мин. Причина: ${reason}`
    );

    admin.outputChatBox(`!{#10b981}Игрок ${target.name} отправлен в деморган.`);
    return true;
}

async function release(admin, target, reason) {
    await ensureTable();

    if (admin && !checkAdminPermission(admin, target)) return false;

    if (!target || !target.accountId) {
        if (admin) admin.outputChatBox('!{#ef4444}Игрок не найден.');
        return false;
    }

    reason = String(reason || '').trim().slice(0, 255);

    if (admin && !reason) {
        admin.outputChatBox('!{#ef4444}Укажи причину освобождения.');
        return false;
    }

    const accountId = Number(target.accountId);
    const [rows] = await db.query(
        'SELECT account_id FROM player_demorgan WHERE account_id = ? LIMIT 1',
        [accountId]
    );

    if (!rows.length) {
        active.delete(accountId);
        if (admin) admin.outputChatBox('!{#ef4444}Игрок не находится в деморгане.');
        return false;
    }

    await db.query(
        'DELETE FROM player_demorgan WHERE account_id = ?',
        [accountId]
    );

    active.delete(accountId);
    moveFromPrison(target);

    target.outputChatBox(
        `!{#10b981}Вы освобождены из деморгана. Причина: ${reason || 'Срок заключения истёк'}`
    );

    if (admin) {
        announce(
            `!{#10b981}[DEМORGAN] ${admin.name} освободил ${target.name}. Причина: ${reason}`
        );
        admin.outputChatBox(`!{#10b981}Игрок ${target.name} освобождён.`);
    } else {
        announce(
            `!{#10b981}[DEМORGAN] ${target.name} автоматически освобождён по окончании срока.`
        );
    }

    return true;
}

async function applyOnLogin(player, accountId) {
    await ensureTable();

    const [rows] = await db.query(
        'SELECT release_at FROM player_demorgan WHERE account_id = ? LIMIT 1',
        [accountId]
    );

    if (!rows.length) {
        active.delete(Number(accountId));
        player.setVariable('inDemorgan', false);
        return false;
    }

    const releaseAt = Number(rows[0].release_at);

    if (!Number.isFinite(releaseAt) || releaseAt <= Date.now()) {
        await db.query(
            'DELETE FROM player_demorgan WHERE account_id = ?',
            [accountId]
        );
        active.delete(Number(accountId));
        player.setVariable('inDemorgan', false);
        return false;
    }

    active.set(Number(accountId), releaseAt);
    moveToPrison(player, true);

    const minutesLeft = Math.ceil((releaseAt - Date.now()) / 60000);
    player.outputChatBox(
        `!{#ef4444}Вы продолжаете отбывать наказание. Осталось минут: ${minutesLeft}.`
    );

    return true;
}

async function checkActivePlayers() {
    if (checking) return;
    checking = true;

    try {
        const now = Date.now();

        for (const [accountId, releaseAt] of active.entries()) {
            const player = findOnlineByAccount(accountId);

            if (releaseAt <= now) {
                if (player) {
                    await release(null, player, 'Срок заключения истёк');
                } else {
                    await db.query(
                        'DELETE FROM player_demorgan WHERE account_id = ?',
                        [accountId]
                    );
                    active.delete(accountId);
                }
                continue;
            }

            if (!player) continue;

            const position = player.position;
            if (
                Number(player.dimension) !== DEMORGAN_DIMENSION ||
                !isInsideArea(position)
            ) {
                moveToPrison(player);
            }
        }
    } catch (error) {
        console.error('[DEMORGAN] Ошибка проверки заключённых:', error);
    } finally {
        checking = false;
    }
}

ensureTable().catch(error => {
    console.error('[DEMORGAN] Ошибка создания таблицы:', error);
});

setInterval(checkActivePlayers, 1000);

mp.events.addCommand('dm', async (admin, fullText) => {
    if (!admin || Number(admin.adminLevel || 0) < 2) {
        if (admin) admin.outputChatBox('!{#ef4444}Недостаточно прав. Требуется 2 уровень администрации.');
        return;
    }

    const args = String(fullText || '').trim().split(/\s+/);
    const targetId = Number(args[0]);
    const minutes = Number(args[1]);
    const reason = args.slice(2).join(' ');

    if (!Number.isInteger(targetId) || !Number.isInteger(minutes) || !reason) {
        admin.outputChatBox('!{#f59e0b}Использование: /dm ID минуты причина');
        return;
    }

    const target = mp.players.at(targetId);

    if (!target || !mp.players.exists(target)) {
        admin.outputChatBox('!{#ef4444}Игрок не найден.');
        return;
    }

    try {
        await detain(admin, target, minutes, reason);
    } catch (error) {
        console.error('[DEMORGAN] Ошибка команды /dm:', error);
        admin.outputChatBox('!{#ef4444}Не удалось отправить игрока в деморган.');
    }
});

module.exports = {
    detain,
    release,
    applyOnLogin
};
