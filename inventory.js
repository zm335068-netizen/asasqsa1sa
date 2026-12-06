const db = require('./db');

const MAX_WEIGHT = 30.0;
// WORLD_KEY_OBJECTS
const worldKeyObjects = new Map();
const KEY_OBJECT_MODEL = 'prop_keys_01';

function createWorldKeyObject(drop) {
    const id = Number(drop.id);
    if (!id || worldKeyObjects.has(id)) return;

    const object = mp.objects.new(
        mp.joaat(KEY_OBJECT_MODEL),
        new mp.Vector3(Number(drop.x), Number(drop.y), Number(drop.z) - 0.92)
    );
    object.dimension = Number(drop.dimension || 0);
    object.setVariable('worldDropId', id);
    worldKeyObjects.set(id, object);
}

function destroyWorldKeyObject(id) {
    const object = worldKeyObjects.get(Number(id));
    if (object) {
        try { object.destroy(); } catch (e) {}
        worldKeyObjects.delete(Number(id));
    }
}

async function restoreWorldKeyObjects() {
    try {
        const [drops] = await db.query(
            'SELECT id,item_key,x,y,z,dimension FROM world_dropped_items'
        );
        for (const drop of drops) {
            if (/^vehicle_key_\d+_[a-f0-9]+$/i.test(drop.item_key)) {
                createWorldKeyObject(drop);
            }
        }
        console.log(`[Inventory] Restored ${worldKeyObjects.size} dropped key objects.`);
    } catch (e) {
        console.error('[Inventory] restore dropped keys:', e.message);
    }
}

setTimeout(restoreWorldKeyObjects, 1500);

const ITEMS = {
    medkit: {
        name: 'Аптечка',
        icon: '🩹',
        weight: 0.8,
        color: '#10b981',
        desc: 'Медицинский набор первой помощи. Полностью восстанавливает здоровье до 100 HP.',
        use: (player) => {
            player.health = 100;
            player.outputChatBox('!{#10b981}[Инвентарь] Вы использовали аптечку (+100 HP).');
            return true;
        }
    },
    armour: {
        name: 'Лёгкий бронежилет',
        icon: '🦺',
        weight: 3.5,
        color: '#8b5cf6',
        desc: 'Элемент индивидуальной защиты. Восстанавливает запас брони до 100%.',
        use: (player) => {
            player.armour = 100;
            player.outputChatBox('!{#8b5cf6}[Инвентарь] Вы надели лёгкий бронежилет (+100 брони).');
            return true;
        }
    },
    burger: {
        name: 'Бургер',
        icon: '🍔',
        weight: 0.4,
        color: '#f59e0b',
        desc: 'Сытный бургер из закусочной. Восстанавливает +25 HP.',
        use: (player) => {
            player.health = Math.min(100, player.health + 25);
            player.outputChatBox('!{#10b981}[Инвентарь] Вы съели бургер (+25 HP).');
            return true;
        }
    },
    water: {
        name: 'Бутылка воды',
        icon: '💧',
        weight: 0.5,
        color: '#38bdf8',
        desc: 'Чистая питьевая вода. Утоляет жажду и восстанавливает +10 HP.',
        use: (player) => {
            player.health = Math.min(100, player.health + 10);
            player.outputChatBox('!{#38bdf8}[Инвентарь] Вы выпили воды.');
            return true;
        }
    },
    repairkit: {
        name: 'Ремкомплект',
        icon: '🔧',
        weight: 2.5,
        color: '#ef4444',
        desc: 'Набор инструментов для полевого ремонта. Чинит транспорт, в котором вы сидите.',
        use: (player) => {
            if (!player.vehicle) {
                player.outputChatBox('!{#ef4444}[Инвентарь] Нужно находиться внутри транспорта.');
                return false;
            }
            player.vehicle.repair();
            player.outputChatBox('!{#10b981}[Инвентарь] Транспорт успешно отремонтирован!');
            return true;
        }
    },
    // Shop24 items
    cola: {
        name: 'Coca-Cola',
        icon: '🥤',
        weight: 0.5,
        color: '#ef4444',
        desc: 'Охлаждающая газировка. Восстанавливает +15 HP.',
        use: (player) => {
            player.health = Math.min(100, player.health + 15);
            player.outputChatBox('!{#ef4444}[Инвентарь] Вы выпили Coca-Cola (+15 HP).');
            return true;
        }
    },
    sprite: {
        name: 'Sprite',
        icon: '🥤',
        weight: 0.5,
        color: '#84cc16',
        desc: 'Лимонно-лимонная газировка. Восстанавливает +15 HP.',
        use: (player) => {
            player.health = Math.min(100, player.health + 15);
            player.outputChatBox('!{#84cc16}[Инвентарь] Вы выпили Sprite (+15 HP).');
            return true;
        }
    },
    fanta: {
        name: 'Fanta',
        icon: '🥤',
        weight: 0.5,
        color: '#f97316',
        desc: 'Апельсиновая газировка. Восстанавливает +15 HP.',
        use: (player) => {
            player.health = Math.min(100, player.health + 15);
            player.outputChatBox('!{#f97316}[Инвентарь] Вы выпили Fanta (+15 HP).');
            return true;
        }
    },
    juice: {
        name: 'Сок',
        icon: '🧃',
        weight: 0.5,
        color: '#eab308',
        desc: 'Натуральный фруктовый сок. Восстанавливает +20 HP.',
        use: (player) => {
            player.health = Math.min(100, player.health + 20);
            player.outputChatBox('!{#eab308}[Инвентарь] Вы выпили сок (+20 HP).');
            return true;
        }
    },
    energy: {
        name: 'Энергетик',
        icon: '⚡',
        weight: 0.5,
        color: '#a855f7',
        desc: 'Энергетический напиток. Восстанавливает +30 HP и даёт бодрость.',
        use: (player) => {
            player.health = Math.min(100, player.health + 30);
            player.outputChatBox('!{#a855f7}[Инвентарь] Вы выпили энергетик (+30 HP).');
            return true;
        }
    },
    tea: {
        name: 'Чай',
        icon: '🍵',
        weight: 0.3,
        color: '#84cc16',
        desc: 'Горячий чай. Восстанавливает +10 HP.',
        use: (player) => {
            player.health = Math.min(100, player.health + 10);
            player.outputChatBox('!{#84cc16}[Инвентарь] Вы выпили чай (+10 HP).');
            return true;
        }
    },
    coffee: {
        name: 'Кофе',
        icon: '☕',
        weight: 0.3,
        color: '#92400e',
        desc: 'Натуральный кофе. Восстанавливает +15 HP.',
        use: (player) => {
            player.health = Math.min(100, player.health + 15);
            player.outputChatBox('!{#92400e}[Инвентарь] Вы выпили кофе (+15 HP).');
            return true;
        }
    }
};

async function syncInventory(player) {
    if (!player.accountId) return;

    const [rows] = await db.query(
        'SELECT item_key, amount FROM inventory WHERE account_id = ? AND amount > 0',
        [player.accountId]
    );

    const vehicleIds = [...new Set(rows
        .map(r => /^vehicle_key_(\d+)_([a-f0-9]+)$/i.exec(r.item_key))
        .filter(Boolean)
        .map(m => Number(m[1])))];

    const vehicleNames = {};
    if (vehicleIds.length) {
        const marks = vehicleIds.map(() => '?').join(',');
        const [cars] = await db.query(
            `SELECT id, name, plate FROM vehicles WHERE id IN (${marks})`,
            vehicleIds
        );
        cars.forEach(car => vehicleNames[car.id] = car);
    }

    let totalWeight = 0;
    const items = [];

    for (const r of rows) {
        const cfg = ITEMS[r.item_key];

        if (cfg) {
            const stackWeight = +(cfg.weight * r.amount).toFixed(2);
            totalWeight += stackWeight;
            items.push({
                key: r.item_key,
                name: cfg.name,
                icon: cfg.icon,
                weight: cfg.weight,
                stackWeight,
                color: cfg.color,
                desc: cfg.desc,
                amount: r.amount,
                serial: `RP-${String(player.accountId).padStart(4, '0')}-${r.item_key.slice(0, 3).toUpperCase()}`
            });
            continue;
        }

        const keyMatch = /^vehicle_key_(\d+)_([a-f0-9]+)$/i.exec(r.item_key);
        if (!keyMatch) continue;

        const car = vehicleNames[Number(keyMatch[1])];
        if (!car) continue;

        const weight = 0.05;
        totalWeight += weight;
        items.push({
            key: r.item_key,
            name: `Ключ — ${car.name}`,
            icon: '🔑',
            weight,
            stackWeight: weight,
            color: '#f59e0b',
            desc: `Ключ от автомобиля ${car.name}. Номер: ${car.plate}. Серийный номер: ${keyMatch[2].toUpperCase()}`,
            amount: 1,
            serial: keyMatch[2].toUpperCase(),
            isVehicleKey: true
        });
    }

    const payload = {
        name: player.name,
        hp: Math.max(0, Math.min(100, Math.round(player.health))),
        armour: Math.max(0, Math.min(100, Math.round(player.armour))),
        weight: +totalWeight.toFixed(2),
        maxWeight: MAX_WEIGHT,
        items
    };

    player.call('client:setInventory', [JSON.stringify(payload)]);
}async function addItem(player, itemKey, amount = 1) {
    if (!player.accountId || !ITEMS[itemKey] || amount <= 0) return false;
    await db.query(
        `INSERT INTO inventory (account_id, item_key, amount)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE amount = amount + VALUES(amount)`,
        [player.accountId, itemKey, amount]
    );
    await syncInventory(player);
    return true;
}

mp.events.add('server:getInventory', (player) => syncInventory(player));

mp.events.add('server:useItem', async (player, itemKey) => {
    if (!player.accountId || !ITEMS[itemKey]) return;

    const [rows] = await db.query(
        'SELECT amount FROM inventory WHERE account_id = ? AND item_key = ?',
        [player.accountId, itemKey]
    );
    if (!rows.length || rows[0].amount <= 0) return;

    const used = ITEMS[itemKey].use(player);
    if (!used) return;

    if (rows[0].amount === 1) {
        await db.query('DELETE FROM inventory WHERE account_id = ? AND item_key = ?', [player.accountId, itemKey]);
    } else {
        await db.query('UPDATE inventory SET amount = amount - 1 WHERE account_id = ? AND item_key = ?', [player.accountId, itemKey]);
    }
    await syncInventory(player);
});

mp.events.add('server:dropItem', async (player, itemKey) => {
    if (!player.accountId || typeof itemKey !== 'string') return;

    const keyMatch = /^vehicle_key_(\d+)_([a-f0-9]+)$/i.exec(itemKey);

    if (keyMatch) {
        try {
            const vehicleId = Number(keyMatch[1]);
            let droppedObject = null;
            await db.transaction(async conn => {
                const [rows] = await conn.query(
                    'SELECT id FROM inventory WHERE account_id = ? AND item_key = ? FOR UPDATE',
                    [player.accountId, itemKey]
                );
                if (!rows.length) throw new Error('KEY_NOT_FOUND');

                const [dropResult] = await conn.query(
                    'INSERT INTO world_dropped_items (item_key,x,y,z,dimension) VALUES (?,?,?,?,?)',
                    [itemKey, player.position.x, player.position.y, player.position.z, player.dimension || 0]
                );
                droppedObject = {
                    id: dropResult.insertId,
                    item_key: itemKey,
                    x: player.position.x,
                    y: player.position.y,
                    z: player.position.z,
                    dimension: player.dimension || 0
                };
                await conn.query(
                    'DELETE FROM inventory WHERE account_id = ? AND item_key = ?',
                    [player.accountId, itemKey]
                );
            });

            if (droppedObject) createWorldKeyObject(droppedObject);

            const [remaining] = await db.query(
                'SELECT COUNT(*) AS total FROM inventory WHERE account_id = ? AND item_key LIKE ?',
                [player.accountId, `vehicle_key_${vehicleId}_%`]
            );
            if (!Number(remaining[0].total)) {
                await db.query(
                    'DELETE FROM vehicle_keys WHERE vehicle_id = ? AND account_id = ?',
                    [vehicleId, player.accountId]
                );
                mp.vehicles.forEach(v => {
                    if (Number(v.dbId) === vehicleId) {
                        v.keyAccountIds = (v.keyAccountIds || []).filter(id => Number(id) !== Number(player.accountId));
                    }
                });
            }

            player.outputChatBox('!{#f59e0b}[Инвентарь] Ключ выброшен. Подобрать его можно клавишей F2.');
            await syncInventory(player);
        } catch (e) {
            console.error('[VehicleKeys] drop:', e.message);
        }
        return;
    }

    if (!ITEMS[itemKey]) return;
    await db.query('DELETE FROM inventory WHERE account_id = ? AND item_key = ?', [player.accountId, itemKey]);
    player.outputChatBox(`!{#f59e0b}[Инвентарь] Вы выбросили: ${ITEMS[itemKey].name}.`);
    await syncInventory(player);
});

mp.events.add('server:transferItem', async (player, itemKey) => {
    if (!player.accountId || typeof itemKey !== 'string') return;

    let target = null;
    let bestDistance = 2.5;

    mp.players.forEach(p => {
        if (p === player || !p.accountId || p.dimension !== player.dimension) return;
        const d = player.dist(p.position);
        if (d <= bestDistance) {
            bestDistance = d;
            target = p;
        }
    });

    if (!target) {
        return player.outputChatBox('!{#ef4444}[Инвентарь] Рядом нет игрока, которому можно передать предмет.');
    }

    const keyMatch = /^vehicle_key_(\d+)_([a-f0-9]+)$/i.exec(itemKey);

    try {
        await db.transaction(async conn => {
            const [sourceRows] = await conn.query(
                'SELECT amount FROM inventory WHERE account_id = ? AND item_key = ? FOR UPDATE',
                [player.accountId, itemKey]
            );
            if (!sourceRows.length || Number(sourceRows[0].amount) < 1) {
                throw new Error('ITEM_NOT_FOUND');
            }

            if (keyMatch) {
                const [targetRows] = await conn.query(
                    'SELECT id FROM inventory WHERE account_id = ? AND item_key = ?',
                    [target.accountId, itemKey]
                );
                if (targetRows.length) throw new Error('ALREADY_HAS_KEY');

                await conn.query(
                    'UPDATE inventory SET account_id = ? WHERE account_id = ? AND item_key = ?',
                    [target.accountId, player.accountId, itemKey]
                );
            } else {
                if (!ITEMS[itemKey]) throw new Error('INVALID_ITEM');

                if (Number(sourceRows[0].amount) === 1) {
                    await conn.query(
                        'DELETE FROM inventory WHERE account_id = ? AND item_key = ?',
                        [player.accountId, itemKey]
                    );
                } else {
                    await conn.query(
                        'UPDATE inventory SET amount = amount - 1 WHERE account_id = ? AND item_key = ?',
                        [player.accountId, itemKey]
                    );
                }

                await conn.query(
                    `INSERT INTO inventory (account_id,item_key,amount)
                     VALUES (?,?,1)
                     ON DUPLICATE KEY UPDATE amount = amount + 1`,
                    [target.accountId, itemKey]
                );
            }
        });

        if (keyMatch) {
            const vehicleId = Number(keyMatch[1]);
            await db.query(
                `INSERT INTO vehicle_keys (vehicle_id,account_id) VALUES (?,?)
                 ON DUPLICATE KEY UPDATE account_id = VALUES(account_id)`,
                [vehicleId, target.accountId]
            );

            const [remaining] = await db.query(
                'SELECT COUNT(*) AS total FROM inventory WHERE account_id = ? AND item_key LIKE ?',
                [player.accountId, `vehicle_key_${vehicleId}_%`]
            );
            if (!Number(remaining[0].total)) {
                await db.query(
                    'DELETE FROM vehicle_keys WHERE vehicle_id = ? AND account_id = ?',
                    [vehicleId, player.accountId]
                );
                mp.vehicles.forEach(v => {
                    if (Number(v.dbId) === vehicleId) {
                        v.keyAccountIds = (v.keyAccountIds || []).filter(id => Number(id) !== Number(player.accountId));
                    }
                });
            }

            mp.vehicles.forEach(v => {
                if (Number(v.dbId) === vehicleId) {
                    if (!Array.isArray(v.keyAccountIds)) v.keyAccountIds = [];
                    if (!v.keyAccountIds.some(id => Number(id) === Number(target.accountId))) {
                        v.keyAccountIds.push(Number(target.accountId));
                    }
                }
            });
        }

        player.outputChatBox(`!{#10b981}[Инвентарь] Предмет передан игроку ${target.name}.`);
        target.outputChatBox(`!{#10b981}[Инвентарь] Игрок ${player.name} передал вам предмет.`);
        await syncInventory(player);
        await syncInventory(target);
    } catch (e) {
        const message = e.message === 'ALREADY_HAS_KEY'
            ? 'У игрока уже есть этот экземпляр ключа.'
            : 'Не удалось передать предмет.';
        player.outputChatBox(`!{#ef4444}[Инвентарь] ${message}`);
        console.error('[Inventory] transfer:', e.message);
    }
});

mp.events.add('server:pickupDroppedItem', async player => {
    if (!player.accountId) return;

    try {
        const [drops] = await db.query(
            'SELECT id,item_key,x,y,z FROM world_dropped_items WHERE dimension = ?',
            [player.dimension || 0]
        );

        let nearest = null;
        let nearestDistance = 2.5;

        for (const drop of drops) {
            const dx = player.position.x - drop.x;
            const dy = player.position.y - drop.y;
            const dz = player.position.z - drop.z;
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (distance <= nearestDistance) {
                nearestDistance = distance;
                nearest = drop;
            }
        }

        if (!nearest) {
            return player.outputChatBox('!{#f59e0b}[Подбор] Рядом нет выброшенных предметов.');
        }

        const keyMatch = /^vehicle_key_(\d+)_([a-f0-9]+)$/i.exec(nearest.item_key);

        await db.transaction(async conn => {
            const [locked] = await conn.query(
                'SELECT id,item_key FROM world_dropped_items WHERE id = ? FOR UPDATE',
                [nearest.id]
            );
            if (!locked.length) throw new Error('ALREADY_PICKED_UP');

            await conn.query(
                'INSERT INTO inventory (account_id,item_key,amount) VALUES (?,?,1)',
                [player.accountId, nearest.item_key]
            );
            await conn.query('DELETE FROM world_dropped_items WHERE id = ?', [nearest.id]);
        });

        destroyWorldKeyObject(nearest.id);

        if (keyMatch) {
            const vehicleId = Number(keyMatch[1]);
            await db.query(
                'INSERT INTO vehicle_keys (vehicle_id,account_id) VALUES (?,?) ON DUPLICATE KEY UPDATE account_id = VALUES(account_id)',
                [vehicleId, player.accountId]
            );
            mp.vehicles.forEach(v => {
                if (Number(v.dbId) === vehicleId) {
                    if (!Array.isArray(v.keyAccountIds)) v.keyAccountIds = [];
                    if (!v.keyAccountIds.some(id => Number(id) === Number(player.accountId))) {
                        v.keyAccountIds.push(Number(player.accountId));
                    }
                }
            });
        }

        player.outputChatBox('!{#10b981}[Подбор] Предмет подобран.');
        await syncInventory(player);
    } catch (e) {
        player.outputChatBox('!{#ef4444}[Подбор] Не удалось подобрать предмет.');
        console.error('[Inventory] pickup:', e.message);
    }
});

mp.events.addCommand('giveitem', async (player, fullText, idStr, itemKey, amountStr) => {
    if (!player.adminLevel || player.adminLevel < 2) {
        return player.outputChatBox('!{#ef4444}[Админ] Недостаточно прав.');
    }
    const target = mp.players.at(parseInt(idStr));
    const amount = parseInt(amountStr) || 1;

    if (!target || !ITEMS[itemKey]) {
        const keys = Object.keys(ITEMS).join(', ');
        return player.outputChatBox(`!{#ef4444}Использование: /giveitem [id] [${keys}] [кол-во]`);
    }

    await addItem(target, itemKey, amount);
    player.outputChatBox(`!{#10b981}[Админ] Выдано ${ITEMS[itemKey].name} (${amount} шт.) игроку [${target.id}].`);
});

module.exports = { addItem, ITEMS, syncInventory };