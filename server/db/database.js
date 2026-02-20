const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

// Resolve data directory relative to project root
const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'zenquiz.db');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

/**
 * Wrapper around sql.js to provide a better-sqlite3 compatible API.
 * This eliminates the need for native C++ compilation, making the app
 * work seamlessly inside Electron without platform-specific binaries.
 */
class DatabaseWrapper {
    constructor() {
        this._db = null;
        this._saveTimer = null;
    }

    async init() {
        const SQL = await initSqlJs();

        // Load existing database file or create new one
        if (fs.existsSync(DB_PATH)) {
            const fileBuffer = fs.readFileSync(DB_PATH);
            this._db = new SQL.Database(fileBuffer);
        } else {
            this._db = new SQL.Database();
        }

        // Enable foreign keys
        this._db.run('PRAGMA foreign_keys = ON');

        return this;
    }

    /**
     * Save database to disk. Debounced to avoid excessive writes.
     */
    _save() {
        if (this._saveTimer) clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => {
            try {
                const data = this._db.export();
                const buffer = Buffer.from(data);
                fs.writeFileSync(DB_PATH, buffer);
            } catch (err) {
                console.error('[DB] Save error:', err);
            }
        }, 100);
    }

    /**
     * Force immediate save (for shutdown)
     */
    saveSync() {
        if (this._saveTimer) clearTimeout(this._saveTimer);
        try {
            const data = this._db.export();
            const buffer = Buffer.from(data);
            fs.writeFileSync(DB_PATH, buffer);
        } catch (err) {
            console.error('[DB] Save error:', err);
        }
    }

    /**
     * Execute raw SQL (DDL statements, multiple statements).
     * Compatible with better-sqlite3's db.exec()
     */
    exec(sql) {
        this._db.run(sql);
        this._save();
    }

    /**
     * No-op for WAL mode etc. sql.js doesn't support pragmas beyond foreign_keys.
     * Compatible with better-sqlite3's db.pragma()
     */
    pragma(pragmaStr) {
        try {
            this._db.run(`PRAGMA ${pragmaStr}`);
        } catch (e) {
            // Silently ignore unsupported pragmas (WAL mode etc.)
        }
    }

    /**
     * Prepare a SQL statement.
     * Returns an object with .run(), .get(), .all() matching better-sqlite3 API.
     */
    prepare(sql) {
        const self = this;
        return {
            /**
             * Execute a statement that modifies data (INSERT, UPDATE, DELETE).
             * Returns { changes, lastInsertRowid }
             */
            run(...params) {
                const flatParams = flattenParams(params);
                self._db.run(sql, flatParams);
                const changesResult = self._db.exec('SELECT changes() as c, last_insert_rowid() as r');
                const changes = changesResult.length > 0 ? changesResult[0].values[0][0] : 0;
                const lastInsertRowid = changesResult.length > 0 ? changesResult[0].values[0][1] : 0;
                self._save();
                return { changes, lastInsertRowid };
            },

            /**
             * Get a single row. Returns the row object or undefined.
             */
            get(...params) {
                const flatParams = flattenParams(params);
                const stmt = self._db.prepare(sql);
                stmt.bind(flatParams);
                if (stmt.step()) {
                    const row = stmt.getAsObject();
                    stmt.free();
                    return row;
                }
                stmt.free();
                return undefined;
            },

            /**
             * Get all matching rows. Returns array of row objects.
             */
            all(...params) {
                const flatParams = flattenParams(params);
                const results = [];
                const stmt = self._db.prepare(sql);
                stmt.bind(flatParams);
                while (stmt.step()) {
                    results.push(stmt.getAsObject());
                }
                stmt.free();
                return results;
            }
        };
    }

    /**
     * Create a transaction wrapper.
     * Compatible with better-sqlite3's db.transaction()
     */
    transaction(fn) {
        const self = this;
        return function (...args) {
            self._db.run('BEGIN TRANSACTION');
            try {
                const result = fn(...args);
                self._db.run('COMMIT');
                self._save();
                return result;
            } catch (err) {
                self._db.run('ROLLBACK');
                throw err;
            }
        };
    }

    /**
     * Close the database
     */
    close() {
        this.saveSync();
        if (this._db) {
            this._db.close();
            this._db = null;
        }
    }
}

/**
 * Flatten params — handles both positional args and single-array args.
 * better-sqlite3: .run(a, b, c) or .run([a, b, c])
 * sql.js: expects array
 */
function flattenParams(params) {
    if (params.length === 0) return [];
    if (params.length === 1 && Array.isArray(params[0])) return params[0];
    return params;
}

// ---- Initialization ----
// sql.js needs async init, but we need sync module.exports for compatibility.
// We use a synchronous-looking pattern with a ready promise.

const db = new DatabaseWrapper();
let initPromise = null;

/**
 * Initialize the database. Must be called before any queries.
 * Returns a promise that resolves to the db wrapper.
 */
async function initDatabase() {
    if (!initPromise) {
        initPromise = db.init().then(() => {
            runMigrations();
            return db;
        });
    }
    return initPromise;
}

/**
 * Run database migrations
 */
function runMigrations() {
    // Create migrations tracking table
    db.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT DEFAULT (datetime('now'))
    )
  `);

    const migrationsDir = path.join(__dirname, 'migrations');
    if (!fs.existsSync(migrationsDir)) return;

    const migrationFiles = fs.readdirSync(migrationsDir)
        .filter(f => f.endsWith('.js'))
        .sort();

    const applied = db.prepare('SELECT name FROM migrations').all().map(r => r.name);

    for (const file of migrationFiles) {
        if (!applied.includes(file)) {
            console.log(`[DB] Running migration: ${file}`);
            const migration = require(path.join(migrationsDir, file));
            migration.up(db);
            db.prepare('INSERT INTO migrations (name) VALUES (?)').run(file);
        }
    }

    console.log('[DB] Migrations complete');
}

// Save on process exit
process.on('exit', () => db.saveSync());
process.on('SIGINT', () => { db.saveSync(); process.exit(); });

module.exports = db;
module.exports.initDatabase = initDatabase;
