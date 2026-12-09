const fs = require('fs');
const path = require('path');
const sqlite = require('sqlite');
const sqlite3 = require('sqlite3');

const DB_FILE = path.join(__dirname, 'data.sqlite');
if (fs.existsSync(DB_FILE)) {
  console.log('DB already exists at', DB_FILE);
  process.exit(0);
}

let db;

(async () => {
  db = await sqlite.open({ filename: DB_FILE, driver: sqlite3.Database });
  await db.exec('PRAGMA foreign_keys = ON;');

  await db.exec(`CREATE TABLE IF NOT EXISTS roles (id INTEGER PRIMARY KEY, name TEXT UNIQUE);

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE,
    password_hash TEXT,
    full_name TEXT,
    role_id INTEGER,
    is_active INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT,
    FOREIGN KEY(role_id) REFERENCES roles(id)
  );

  CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY, name TEXT, description TEXT, created_at TEXT);

  CREATE TABLE IF NOT EXISTS suppliers (id INTEGER PRIMARY KEY, name TEXT, contact TEXT, phone TEXT, email TEXT, address TEXT);

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY,
    name TEXT,
    sku TEXT,
    barcode TEXT,
    category_id INTEGER,
    brand TEXT,
    description TEXT,
    unit TEXT,
    buying_price NUMERIC,
    selling_price NUMERIC,
    quantity INTEGER DEFAULT 0,
    min_stock INTEGER DEFAULT 0,
    supplier_id INTEGER,
    image_path TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT,
    FOREIGN KEY(category_id) REFERENCES categories(id),
    FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY,
    product_id INTEGER,
    movement_type TEXT,
    quantity INTEGER,
    previous_quantity INTEGER,
    new_quantity INTEGER,
    reason TEXT,
    user_id INTEGER,
    reference TEXT,
    created_at TEXT,
    FOREIGN KEY(product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY,
    receipt_number TEXT UNIQUE,
    cashier_id INTEGER,
    customer_id INTEGER,
    subtotal NUMERIC,
    discount NUMERIC,
    total NUMERIC,
    status TEXT,
    created_at TEXT
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY,
    sale_id INTEGER,
    product_id INTEGER,
    quantity INTEGER,
    unit_price NUMERIC,
    discount NUMERIC,
    total NUMERIC,
    FOREIGN KEY(sale_id) REFERENCES sales(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY,
    sale_id INTEGER,
    method TEXT,
    amount NUMERIC,
    reference TEXT,
    created_at TEXT,
    FOREIGN KEY(sale_id) REFERENCES sales(id)
  );

  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    action TEXT,
    entity TEXT,
    entity_id INTEGER,
    details TEXT,
    created_at TEXT
  );
  `);

  // seed minimal roles and users if missing
  const r = await db.get("SELECT COUNT(*) as c FROM roles");
  if (r.c === 0) {
    await db.run("INSERT INTO roles (id, name) VALUES (1, 'admin'), (2, 'cashier')");
  }

  const u = await db.get("SELECT COUNT(*) as c FROM users");
  if (u.c === 0) {
    // password 'admin' and 'cashier' to be changed by owner
    const bcrypt = require('bcryptjs');
    const ha = bcrypt.hashSync('admin', 8);
    const hc = bcrypt.hashSync('cashier', 8);
    await db.run("INSERT INTO users (username, password_hash, full_name, role_id, is_active, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))", ['admin', ha, 'Demo Admin', 1, 1]);
    await db.run("INSERT INTO users (username, password_hash, full_name, role_id, is_active, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))", ['cashier', hc, 'Demo Cashier', 2, 1]);
  }

  console.log('Database initialized at', DB_FILE);
  console.log('You can run seed/seed.sql manually or implement seeding logic.');
})();
