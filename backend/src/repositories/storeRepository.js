const { run, get, all } = require('../db');
const usersRepo = {
  findByUsername: (username) => get('SELECT * FROM users WHERE LOWER(username) = LOWER(?)', [username]),
  findById: (id) => get('SELECT id, username, name, role, email, hp, avatar, created_at FROM users WHERE id = ?', [id]),
  listAll: () => all('SELECT id, username, name, role, email, hp, avatar, created_at FROM users ORDER BY id ASC'),
  create: (u) => run('INSERT INTO users (username, password_hash, name, role, email, hp, avatar) VALUES (?, ?, ?, ?, ?, ?, ?)', [u.username, u.passwordHash, u.name, u.role, u.email || '', u.hp || '', u.avatar || '']),
  updateProfile: (id, u) => run('UPDATE users SET name = ?, email = ?, hp = ? WHERE id = ?', [u.name, u.email || '', u.hp || '', id]),
  updateAvatar: (id, avatar) => run('UPDATE users SET avatar = ? WHERE id = ?', [avatar, id])
};
const locationsRepo = {
  listActive: () => all('SELECT * FROM locations WHERE archived = 0 ORDER BY code ASC'),
  findById: (id) => get('SELECT * FROM locations WHERE id = ?', [id]),
  create: (l) => run('INSERT INTO locations (code, name, description) VALUES (?, ?, ?)', [l.code, l.name, l.description || '']),
  update: (id, l) => run('UPDATE locations SET code = ?, name = ?, description = ? WHERE id = ?', [l.code, l.name, l.description || '', id]),
  archive: (id) => run('UPDATE locations SET archived = 1 WHERE id = ?', [id])
};
const itemsRepo = {
  listActive: ({ search = '', category = '' } = {}) => {
    const params = [];
    let sql = 'SELECT i.*, l.name AS location_name, l.code AS location_code FROM items i LEFT JOIN locations l ON l.id = i.location_id WHERE i.archived = 0';
    if (category && category !== 'Semua') { sql += ' AND i.category = ?'; params.push(category); }
    if (search) { sql += ' AND (LOWER(i.name) LIKE LOWER(?) OR LOWER(i.code) LIKE LOWER(?))'; params.push(`%${search}%`, `%${search}%`); }
    return all(sql + ' ORDER BY i.code ASC', params);
  },
  findById: (id) => get('SELECT i.*, l.name AS location_name FROM items i LEFT JOIN locations l ON l.id = i.location_id WHERE i.id = ?', [id]),
  create: (it) => run('INSERT INTO items (code, name, category, unit, stock, min_stock, location_id, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [it.code, it.name, it.category, it.unit, it.stock, it.min_stock, it.location_id, it.description || '']),
  updatePut: (id, it) => run('UPDATE items SET code = ?, name = ?, category = ?, unit = ?, stock = ?, min_stock = ?, location_id = ?, description = ? WHERE id = ?', [it.code, it.name, it.category, it.unit, it.stock, it.min_stock, it.location_id, it.description || '', id]),
  setStock: (id, stock) => run('UPDATE items SET stock = ? WHERE id = ?', [stock, id]),
  archive: (id) => run('UPDATE items SET archived = 1 WHERE id = ?', [id])
};
const txRepo = {
  listReceipts: () => all('SELECT r.*, i.name AS item_name FROM receipts r JOIN items i ON i.id = r.item_id ORDER BY r.id DESC'),
  createReceipt: (r) => run('INSERT INTO receipts (date, item_id, qty, supplier, officer) VALUES (?, ?, ?, ?, ?)', [r.date, r.item_id, r.qty, r.supplier, r.officer]),
  listIssues: () => all('SELECT s.*, i.name AS item_name FROM issues s JOIN items i ON i.id = s.item_id ORDER BY s.id DESC'),
  createIssue: (s) => run('INSERT INTO issues (date, item_id, qty, purpose, officer) VALUES (?, ?, ?, ?, ?)', [s.date, s.item_id, s.qty, s.purpose, s.officer]),
  listOpnames: () => all('SELECT o.*, i.name AS item_name FROM opnames o JOIN items i ON i.id = o.item_id ORDER BY o.id DESC'),
  createOpname: (o) => run('INSERT INTO opnames (date, item_id, system_stock, physical_stock, diff, status, officer) VALUES (?, ?, ?, ?, ?, ?, ?)', [o.date, o.item_id, o.system_stock, o.physical_stock, o.diff, o.status, o.officer]),
  listCorrections: () => all('SELECT c.*, i.name AS item_name FROM corrections c JOIN items i ON i.id = c.item_id ORDER BY c.id DESC'),
  createCorrection: (c) => run('INSERT INTO corrections (date, item_id, before_stock, after_stock, reason, officer) VALUES (?, ?, ?, ?, ?, ?)', [c.date, c.item_id, c.before_stock, c.after_stock, c.reason, c.officer]),
  listLogs: ({ type = '', search = '', from = '', to = '' } = {}) => {
    const params = [];
    let sql = 'SELECT * FROM transactions_log WHERE 1=1';
    if (type && type !== 'Semua') { sql += ' AND type = ?'; params.push(type); }
    if (search) { sql += ' AND (LOWER(item_name) LIKE LOWER(?) OR LOWER(detail) LIKE LOWER(?))'; params.push(`%${search}%`, `%${search}%`); }
    if (from) { sql += ' AND date >= ?'; params.push(from); }
    if (to) { sql += ' AND date <= ?'; params.push(to); }
    return all(sql + ' ORDER BY id DESC', params);
  },
  addLog: (l) => run('INSERT INTO transactions_log (date, type, item_id, item_name, change_text, detail) VALUES (?, ?, ?, ?, ?, ?)', [l.date, l.type, l.item_id || null, l.item_name, l.change_text, l.detail])
};
const notifRepo = {
  listAll: () => all('SELECT * FROM notifications ORDER BY id DESC'),
  create: (n) => run('INSERT INTO notifications (title, message, type, is_read) VALUES (?, ?, ?, 0)', [n.title, n.message, n.type || 'info']),
  markAllRead: () => run('UPDATE notifications SET is_read = 1')
};
module.exports = { usersRepo, locationsRepo, itemsRepo, txRepo, notifRepo };
