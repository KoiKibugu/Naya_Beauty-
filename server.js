const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sqlite = require('sqlite');
const sqlite3 = require('sqlite3');
const path = require('path');
const DB_FILE = path.join(__dirname, 'data.sqlite');

let db;
(async () => {
  db = await sqlite.open({ filename: DB_FILE, driver: sqlite3.Database });
})();

const bcrypt = require('bcryptjs');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(session({
  store: new SQLiteStore({ db: 'sessions.sqlite', dir: __dirname }),
  secret: 'naya-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

function requireAuth(req, res, next) {
  if (req.session && req.session.user) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

// Simple health
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Basic products list
app.get('/api/products', async (req, res) => {
  const rows = await db.all('SELECT id, name, sku, barcode, selling_price, buying_price, quantity, min_stock FROM products WHERE is_active = 1');
  res.json(rows);
});

// List users, filter by role name
app.get('/api/users', async (req, res) => {
  const { role } = req.query;
  if (role) {
    const rows = await db.all('SELECT u.id, u.username, u.full_name, u.role_id FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name = ? AND u.is_active = 1', [role]);
    return res.json(rows);
  }
  const rows = await db.all('SELECT id, username, full_name, role_id FROM users WHERE is_active = 1');
  res.json(rows);
});

// Get sale details
app.get('/api/sales/:id', async (req, res) => {
  const id = req.params.id;
  const sale = await db.get('SELECT * FROM sales WHERE id = ?', [id]);
  if (!sale) return res.status(404).json({ error: 'Not found' });
  const items = await db.all('SELECT si.*, p.name FROM sale_items si JOIN products p ON si.product_id = p.id WHERE si.sale_id = ?', [id]);
  const payments = await db.all('SELECT * FROM payments WHERE sale_id = ?', [id]);
  const cashier = await db.get('SELECT id, username, full_name FROM users WHERE id = ?', [sale.cashier_id]);
  res.json({ sale, items, payments, cashier });
});

// Auth endpoints
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await db.get('SELECT id, username, password_hash, full_name, role_id FROM users WHERE username = ?', [username]);
  if (!user) return res.status(400).json({ error: 'Invalid credentials' });
  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
  req.session.user = { id: user.id, username: user.username, full_name: user.full_name, role_id: user.role_id };
  res.json({ ok: true, user: req.session.user });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.session.user || null });
});

// Create sale (very simplified)
app.post('/api/sales', async (req, res) => {
  const { cashier_id, items, payments } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ error: 'No items' });

  const now = new Date().toISOString();

  try {
    await db.run('BEGIN TRANSACTION');

    let subtotal = 0;
    for (const i of items) subtotal += (i.unit_price * i.quantity) - (i.discount || 0);
    const total = subtotal;

    const receiptNo = 'R' + Date.now();
    const info = await db.run('INSERT INTO sales (receipt_number, cashier_id, subtotal, discount, total, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [receiptNo, cashier_id, subtotal, 0, total, 'completed', now]);
    const saleId = info.lastID;

    for (const i of items) {
      await db.run('INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, discount, total) VALUES (?, ?, ?, ?, ?, ?)', [saleId, i.product_id, i.quantity, i.unit_price, i.discount || 0, (i.unit_price * i.quantity) - (i.discount || 0)]);
      const prod = await db.get('SELECT quantity FROM products WHERE id = ?', [i.product_id]);
      const prev = prod.quantity;
      const next = prev - i.quantity;
      if (next < 0) throw new Error('Insufficient stock for product ' + i.product_id);
      await db.run('UPDATE products SET quantity = ? WHERE id = ?', [next, i.product_id]);
      await db.run('INSERT INTO stock_movements (product_id, movement_type, quantity, previous_quantity, new_quantity, reason, user_id, reference, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [i.product_id, 'Sale', -i.quantity, prev, next, 'Sale', cashier_id, 'sale:' + saleId, now]);
    }

    // TODO: record payments table

    await db.run('COMMIT');
    res.json({ ok: true, sale: { saleId, receiptNo, total } });
  } catch (err) {
    await db.run('ROLLBACK');
    res.status(400).json({ error: err.message });
  }
});

  // Print endpoint: return printable receipt HTML
  app.post('/api/print/receipt', async (req, res) => {
    const { sale_id, width = 58 } = req.body;
    const saleData = await db.get('SELECT * FROM sales WHERE id = ?', [sale_id]);
    if (!saleData) return res.status(404).json({ error: 'Sale not found' });
    const items = await db.all('SELECT si.*, p.name FROM sale_items si JOIN products p ON si.product_id = p.id WHERE si.sale_id = ?', [sale_id]);
    const cashier = await db.get('SELECT full_name FROM users WHERE id = ?', [saleData.cashier_id]);

    // simple HTML receipt
    let html = `<pre style="font-family:monospace; width:${width}mm">`;
    html += `      NAYA BEAUTY\n      Nairobi, Kenya\n\n`;
    html += `Receipt: #${saleData.receipt_number}\n${saleData.created_at}\n-------------------------\n`;
    items.forEach(i => {
      html += `${i.name}\n${i.quantity} x ${i.unit_price}   ${i.total}\n\n`;
    });
    html += `-------------------------\nTOTAL   ${saleData.total}\nPayment: see record\n\nCashier: ${cashier?.full_name || ''}\n-------------------------\nTHANK YOU!`;
    html += `</pre>`;
    res.json({ html });
  });

  // Thermal ESC/POS print bytes (base64) - returns raw bytes for a thermal printer
  app.post('/api/print/thermal', requireAuth, async (req, res) => {
    const { sale_id } = req.body;
    if (!sale_id) return res.status(400).json({ error: 'sale_id required' });
    const saleData = await db.get('SELECT * FROM sales WHERE id = ?', [sale_id]);
    if (!saleData) return res.status(404).json({ error: 'Sale not found' });
    const items = await db.all('SELECT si.*, p.name FROM sale_items si JOIN products p ON si.product_id = p.id WHERE si.sale_id = ?', [sale_id]);
    const payments = await db.all('SELECT * FROM payments WHERE sale_id = ?', [sale_id]);
    const cashier = await db.get('SELECT full_name FROM users WHERE id = ?', [saleData.cashier_id]);

    try {
      const parts = [];
      // Initialize printer
      parts.push(Buffer.from([0x1B, 0x40]));
      // Centered header
      parts.push(Buffer.from([0x1B, 0x61, 0x01]));
      parts.push(Buffer.from('NAYA BEAUTY\n', 'utf8'));
      parts.push(Buffer.from('Nairobi, Kenya\n\n', 'utf8'));
      // Left align
      parts.push(Buffer.from([0x1B, 0x61, 0x00]));

      parts.push(Buffer.from(`Receipt: ${saleData.receipt_number}\n${saleData.created_at}\n------------------------------\n`, 'utf8'));

      for (const it of items) {
        // item name (may wrap on printer)
        parts.push(Buffer.from(`${it.name}\n`, 'utf8'));
        const line = `${it.quantity} x ${Number(it.unit_price).toFixed(2)}   ${Number(it.total).toFixed(2)}\n`;
        parts.push(Buffer.from(line, 'utf8'));
      }

      parts.push(Buffer.from('------------------------------\n', 'utf8'));
      parts.push(Buffer.from(`TOTAL   KES ${Number(saleData.total).toFixed(2)}\n`, 'utf8'));
      if (payments && payments.length) {
        for (const p of payments) {
          parts.push(Buffer.from(`Payment (${p.method}) KES ${Number(p.amount).toFixed(2)}\n`, 'utf8'));
        }
      } else {
        parts.push(Buffer.from('Payment: -\n', 'utf8'));
      }

      parts.push(Buffer.from(`\nCashier: ${cashier?.full_name || ''}\n`, 'utf8'));
      parts.push(Buffer.from('\nTHANK YOU FOR YOUR PURCHASE\n', 'utf8'));

      // Feed and cut (may vary by printer)
      parts.push(Buffer.from('\n\n\n', 'utf8'));
      parts.push(Buffer.from([0x1D, 0x56, 0x00]));

      const out = Buffer.concat(parts);
      const b64 = out.toString('base64');
      res.json({ ok: true, base64: b64, length: out.length });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // Stock movement endpoint (in/out) with audit
  app.post('/api/stock-movements', requireAuth, async (req, res) => {
    const { product_id, movement_type, quantity, reason } = req.body;
    const now = new Date().toISOString();
    try {
      const prod = await db.get('SELECT quantity FROM products WHERE id = ?', [product_id]);
      if (!prod) return res.status(404).json({ error: 'Product not found' });
      const prev = prod.quantity;
      const next = prev + quantity;
      if (next < 0) return res.status(400).json({ error: 'Insufficient stock' });
      await db.run('UPDATE products SET quantity = ? WHERE id = ?', [next, product_id]);
      const info = await db.run('INSERT INTO stock_movements (product_id, movement_type, quantity, previous_quantity, new_quantity, reason, user_id, reference, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [product_id, movement_type, quantity, prev, next, reason || '', req.session.user.id, null, now]);
      await db.run('INSERT INTO audit_logs (user_id, action, entity, entity_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?)', [req.session.user.id, 'stock_movement', 'products', product_id, JSON.stringify({ movement_type, quantity, reason }), now]);
      res.json({ ok: true, movementId: info.lastID });
    } catch (e) { res.status(400).json({ error: e.message }) }
  });

  // Audit logs retrieval
  app.get('/api/audit-logs', requireAuth, async (req, res) => {
    const rows = await db.all('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200');
    res.json(rows);
  });

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on', PORT));
