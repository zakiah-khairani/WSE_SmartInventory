const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = process.env.SQLITE_PATH
  ? path.resolve(process.cwd(), process.env.SQLITE_PATH)
  : path.join(__dirname, 'smartinventory.db');

const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}
async function initSchema() {
  await run('PRAGMA foreign_keys = ON');
  await run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('Admin Gudang', 'Pemeriksa')), email TEXT DEFAULT '', hp TEXT DEFAULT '', avatar TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')))`);
  await run(`CREATE TABLE IF NOT EXISTS locations (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, description TEXT DEFAULT '', archived INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))`);
  await run(`CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category TEXT NOT NULL, unit TEXT NOT NULL, stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0), min_stock INTEGER NOT NULL DEFAULT 0 CHECK(min_stock >= 0), location_id INTEGER NOT NULL, description TEXT DEFAULT '', archived INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (location_id) REFERENCES locations(id))`);
  await run(`CREATE TABLE IF NOT EXISTS receipts (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, item_id INTEGER NOT NULL, qty INTEGER NOT NULL CHECK(qty > 0), supplier TEXT NOT NULL, officer TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (item_id) REFERENCES items(id))`);
  await run(`CREATE TABLE IF NOT EXISTS issues (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, item_id INTEGER NOT NULL, qty INTEGER NOT NULL CHECK(qty > 0), purpose TEXT NOT NULL, officer TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (item_id) REFERENCES items(id))`);
  await run(`CREATE TABLE IF NOT EXISTS opnames (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, item_id INTEGER NOT NULL, system_stock INTEGER NOT NULL, physical_stock INTEGER NOT NULL CHECK(physical_stock >= 0), diff INTEGER NOT NULL, status TEXT NOT NULL, officer TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (item_id) REFERENCES items(id))`);
  await run(`CREATE TABLE IF NOT EXISTS corrections (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, item_id INTEGER NOT NULL, before_stock INTEGER NOT NULL CHECK(before_stock >= 0), after_stock INTEGER NOT NULL CHECK(after_stock >= 0), reason TEXT NOT NULL, officer TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (item_id) REFERENCES items(id))`);
  await run(`CREATE TABLE IF NOT EXISTS transactions_log (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, type TEXT NOT NULL, item_id INTEGER, item_name TEXT NOT NULL, change_text TEXT NOT NULL, detail TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (item_id) REFERENCES items(id))`);
  await run(`CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, message TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'info', is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))`);
}
module.exports = { db, run, get, all, initSchema };
