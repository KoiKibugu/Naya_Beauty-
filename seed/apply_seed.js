const fs = require('fs');
const path = require('path');
const sqlite = require('sqlite');
const sqlite3 = require('sqlite3');

async function apply() {
  const db = await sqlite.open({ filename: path.join(__dirname, '..', 'data.sqlite'), driver: sqlite3.Database });
  const seed = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
  const statements = seed.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
  for (const s of statements) {
    await db.exec(s);
  }
  console.log('Seed applied');
}

apply().catch(err => { console.error(err); process.exit(1); });
