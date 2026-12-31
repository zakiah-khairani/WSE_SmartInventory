require('dotenv').config();
const bcrypt = require('bcryptjs');
const { run, get, initSchema } = require('./index');

async function seed() {
  await initSchema();
  const existingAdmin = await get('SELECT id FROM users WHERE username = ?', ['admin']);
  if (!existingAdmin) {
    await run('INSERT INTO users (username, password_hash, name, role, email, hp) VALUES (?, ?, ?, ?, ?, ?)', ['admin', await bcrypt.hash('admin123', 10), 'Ameliyana', 'Admin Gudang', 'ameliyana@smartinventory.id', '0812 3456 7890']);
    await run('INSERT INTO users (username, password_hash, name, role, email, hp) VALUES (?, ?, ?, ?, ?, ?)', ['pemeriksa', await bcrypt.hash('pemeriksa123', 10), 'Budi Santoso', 'Pemeriksa', 'budi@smartinventory.id', '0813 9876 5432']);
  }
  for (const row of [
    ['L001', 'Rak A', 'Area Utama - APD & Kesehatan'],
    ['L002', 'Rak B', 'Area Utama - Kebersihan & Sanitasi'],
    ['L003', 'Gudang Belakang', 'Penyimpanan tambahan & ATK']
  ]) {
    await run('INSERT OR IGNORE INTO locations (code, name, description) VALUES (?, ?, ?)', row);
  }
  const locA = await get('SELECT id FROM locations WHERE code = ?', ['L001']);
  const locB = await get('SELECT id FROM locations WHERE code = ?', ['L002']);
  const locC = await get('SELECT id FROM locations WHERE code = ?', ['L003']);
  for (const row of [
    ['BRG001', 'Masker Medis', 'APD', 'box', 5, 15, locA.id, 'Masker medis 3 ply isi 50 pcs per box'],
    ['BRG002', 'Hand Sanitizer', 'Kesehatan', 'btl', 10, 15, locA.id, 'Cairan antiseptik tangan 500 ml'],
    ['BRG003', 'Tisu Basah', 'Kebersihan', 'pack', 8, 12, locB.id, 'Tisu basah antiseptik isi 50 lembar'],
    ['BRG004', 'Sarung Tangan', 'APD', 'box', 40, 10, locA.id, 'Sarung tangan nitril disposable ukuran M'],
    ['BRG005', 'Disinfektan', 'Kesehatan', 'btl', 25, 10, locB.id, 'Cairan disinfektan permukaan 1 liter'],
    ['BRG006', 'Kertas HVS A4', 'ATK', 'rim', 65, 20, locC.id, 'Kertas HVS A4 80 gsm isi 500 lembar'],
    ['BRG007', 'Spidol Boardmarker', 'ATK', 'pcs', 18, 10, locB.id, 'Spidol papan tulis hitam']
  ]) {
    await run('INSERT OR IGNORE INTO items (code, name, category, unit, stock, min_stock, location_id, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', row);
  }
  console.log('Seed SmartInventory selesai.');
  process.exit(0);
}
seed().catch((err) => { console.error(err); process.exit(1); });
