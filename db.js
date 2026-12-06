const { Pool } = require('pg');

let pool = null;

const DB_CONFIG = {
    connectionString: 'postgres://postgres:garasasat56AS@127.0.0.1:5432/postgres',
    max: 10,
    idleTimeoutMillis: 30000,
};

function normalizePlaceholders(sql) {
    let index = 0;
    let inSingle = false;
    let inDouble = false;
    let result = '';

    for (let i = 0; i < sql.length; i++) {
        const ch = sql[i];
        const prev = i > 0 ? sql[i - 1] : '';

        if (ch === "'" && !inDouble && prev !== '\\') {
            inSingle = !inSingle;
            result += ch;
        } else if (ch === '"' && !inSingle && prev !== '\\') {
            inDouble = !inDouble;
            result += ch;
        } else if (ch === '?' && !inSingle && !inDouble) {
            index += 1;
            result += `$${index}`;
        } else {
            result += ch;
        }
    }

    return result;
}

function createPool() {
    const p = new Pool(DB_CONFIG);

    p.on('error', (err) => {
        console.error('[DB] Pool error:', err.code || '', err.message);
        if (
            err.code === 'ECONNRESET' ||
            err.code === 'ETIMEDOUT' ||
            err.code === 'ECONNREFUSED' ||
            err.code === '57P01' ||
            err.code === '57P02' ||
            err.code === '57P03'
        ) {
            console.log('[DB] Connection lost, will reconnect on next query...');
            pool = null;
        }
    });

    return p;
}

async function getPool() {
    if (!pool) {
        pool = createPool();
    }
    return pool;
}

async function query(sql, params = []) {
    const p = await getPool();
    const formattedSql = normalizePlaceholders(sql);

    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
        try {
            const res = await p.query(formattedSql, params);
            return res.rows;
        } catch (err) {
            attempts++;

            if (
                err.code === 'ECONNRESET' ||
                err.code === 'ETIMEDOUT' ||
                err.code === 'ECONNREFUSED' ||
                err.code === '57P01' ||
                err.code === '57P02' ||
                err.code === '57P03'
            ) {
                console.warn(`[DB] Query failed (attempt ${attempts}): ${err.code}, reconnecting...`);
                pool = null;

                if (attempts < maxAttempts) {
                    await new Promise(r => setTimeout(r, 1000 * attempts));
                    continue;
                }
            }

            throw err;
        }
    }
}

async function getConnection() {
    const p = await getPool();
    return p.connect();
}

async function transaction(callback) {
    const client = await getConnection();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = {
    query,
    getConnection,
    transaction,
    getPool
};