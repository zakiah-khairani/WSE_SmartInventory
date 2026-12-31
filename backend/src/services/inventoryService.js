const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { run } = require('../db');
const { usersRepo, itemsRepo, txRepo, notifRepo } = require('../repositories/storeRepository');
function makeErr(status, message, errors) { const e = new Error(message); e.status = status; if (errors) e.errors = errors; return e; }
async function login(username, password) {
  const user = await usersRepo.findByUsername(username);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw makeErr(401, 'Username atau password salah.');
  const token = jwt.sign({ id: user.id, username: user.username, name: user.name, role: user.role }, process.env.JWT_SECRET || 'dev_secret_change_me', { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
  return { token, user: { id: user.id, username: user.username, name: user.name, role: user.role, email: user.email, hp: user.hp, avatar: user.avatar } };
}
async function createReceipt(payload, actorName) {
  const item = await itemsRepo.findById(payload.item_id);
  if (!item || item.archived) throw makeErr(404, 'Barang tidak ditemukan.');
  await run('BEGIN TRANSACTION');
  try {
    const newStock = Number(item.stock) + Number(payload.qty);
    await itemsRepo.setStock(item.id, newStock);
    const created = await txRepo.createReceipt({ ...payload, officer: payload.officer || actorName });
    await txRepo.addLog({ date: payload.date, type: 'Penerimaan', item_id: item.id, item_name: item.name, change_text: `+${payload.qty}`, detail: `Pemasok: ${payload.supplier} (${payload.officer || actorName})` });
    await notifRepo.create({ title: 'Penerimaan Barang', message: `+${payload.qty} ${item.unit} ${item.name} dari ${payload.supplier}.`, type: 'info' });
    await run('COMMIT');
    return { id: created.lastID, stock: newStock };
  } catch (err) { await run('ROLLBACK'); throw err; }
}
async function createIssue(payload, actorName) {
  const item = await itemsRepo.findById(payload.item_id);
  if (!item || item.archived) throw makeErr(404, 'Barang tidak ditemukan.');
  if (Number(payload.qty) > Number(item.stock)) throw makeErr(409, `Stok ${item.name} tidak mencukupi (tersisa ${item.stock} ${item.unit}).`);
  await run('BEGIN TRANSACTION');
  try {
    const newStock = Number(item.stock) - Number(payload.qty);
    await itemsRepo.setStock(item.id, newStock);
    const created = await txRepo.createIssue({ ...payload, officer: payload.officer || actorName });
    await txRepo.addLog({ date: payload.date, type: 'Pengeluaran', item_id: item.id, item_name: item.name, change_text: `-${payload.qty}`, detail: `Tujuan: ${payload.purpose} (${payload.officer || actorName})` });
    if (newStock <= Number(item.min_stock)) await notifRepo.create({ title: `Stok Menipis: ${item.name}`, message: `Stok tersisa ${newStock} ${item.unit} (minimum ${item.min_stock}).`, type: 'warning' });
    await run('COMMIT');
    return { id: created.lastID, stock: newStock };
  } catch (err) { await run('ROLLBACK'); throw err; }
}
async function createOpname(payload, actorName) {
  const item = await itemsRepo.findById(payload.item_id);
  if (!item || item.archived) throw makeErr(404, 'Barang tidak ditemukan.');
  const sysStock = Number(item.stock), phyStock = Number(payload.physical_stock), diff = phyStock - sysStock, status = diff === 0 ? 'Sesuai' : 'Tidak Sesuai';
  const created = await txRepo.createOpname({ date: payload.date, item_id: item.id, system_stock: sysStock, physical_stock: phyStock, diff, status, officer: actorName });
  await txRepo.addLog({ date: payload.date, type: 'Opname', item_id: item.id, item_name: item.name, change_text: `Selisih ${diff > 0 ? '+' + diff : diff}`, detail: `Sistem ${sysStock} / Fisik ${phyStock} (${actorName})` });
  if (diff !== 0) await notifRepo.create({ title: `Selisih Opname: ${item.name}`, message: `Selisih ${diff > 0 ? '+' + diff : diff} oleh ${actorName}.`, type: 'warning' });
  return { id: created.lastID, diff, status };
}
async function createCorrection(payload, actorName) {
  const item = await itemsRepo.findById(payload.item_id);
  if (!item || item.archived) throw makeErr(404, 'Barang tidak ditemukan.');
  const beforeStock = Number(item.stock), afterStock = Number(payload.after_stock);
  await run('BEGIN TRANSACTION');
  try {
    await itemsRepo.setStock(item.id, afterStock);
    const created = await txRepo.createCorrection({ date: payload.date || new Date().toISOString().slice(0, 10), item_id: item.id, before_stock: beforeStock, after_stock: afterStock, reason: payload.reason, officer: actorName });
    await txRepo.addLog({ date: payload.date || new Date().toISOString().slice(0, 10), type: 'Koreksi', item_id: item.id, item_name: item.name, change_text: `${beforeStock} -> ${afterStock}`, detail: payload.reason });
    await run('COMMIT');
    return { id: created.lastID, before_stock: beforeStock, after_stock: afterStock };
  } catch (err) { await run('ROLLBACK'); throw err; }
}
module.exports = { makeErr, login, createReceipt, createIssue, createOpname, createCorrection };
