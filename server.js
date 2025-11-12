const express = require('express');
const session = require('express-session');
const { Pool } = require('pg');
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

const connectionString = process.env.DATABASE_URL || null;
const poolOptions = connectionString ? { connectionString } : {};
if (process.env.USE_SSL === 'true') {
  poolOptions.ssl = { rejectUnauthorized: false };
}
const pool = new Pool(poolOptions);

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'cupcake-secret-demo',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }
}));

async function ensureTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cupcakes (
      id SERIAL PRIMARY KEY,
      name TEXT,
      description TEXT,
      price NUMERIC,
      image TEXT
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      customer_name TEXT,
      street TEXT,
      number TEXT,
      phone TEXT,
      items TEXT,
      status TEXT DEFAULT 'novo',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const r = await pool.query('SELECT COUNT(*) AS c FROM cupcakes');
  if (parseInt(r.rows[0].c,10) === 0) {
    await pool.query("INSERT INTO cupcakes (name, description, price, image) VALUES ($1,$2,$3,$4)", ['Chocolate Dream','Cupcake de chocolate com recheio cremoso',8.50,'']);
    await pool.query("INSERT INTO cupcakes (name, description, price, image) VALUES ($1,$2,$3,$4)", ['Lemon Zing','Cupcake de limão com cobertura azedinha',7.00,'']);
    await pool.query("INSERT INTO cupcakes (name, description, price, image) VALUES ($1,$2,$3,$4)", ['Red Velvet','Clássico red velvet com cream cheese',9.00,'']);
  }
}

ensureTables().then(()=>console.log('Tables checked/created')).catch(err=>{ console.error('Error ensuring tables:', err); process.exit(1); });

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  res.status(401).json({ error: 'unauthorized' });
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ error: 'invalid password' });
});
app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/cupcakes', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM cupcakes ORDER BY id');
  res.json(rows);
});
app.post('/api/cupcakes', requireAdmin, async (req, res) => {
  const { name, description, price, image } = req.body;
  const { rows } = await pool.query(
    'INSERT INTO cupcakes (name, description, price, image) VALUES ($1,$2,$3,$4) RETURNING id',
    [name, description, price, image || '']
  );
  res.json({ id: rows[0].id });
});
app.put('/api/cupcakes/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, description, price, image } = req.body;
  await pool.query('UPDATE cupcakes SET name=$1, description=$2, price=$3, image=$4 WHERE id=$5', [name, description, price, image||'', id]);
  res.json({ ok: true });
});
app.delete('/api/cupcakes/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  await pool.query('DELETE FROM cupcakes WHERE id=$1', [id]);
  res.json({ ok: true });
});

app.post('/api/orders', async (req, res) => {
  const { customer_name, street, number, phone, items } = req.body;
  if (!customer_name || !street || !number || !phone || !items) {
    return res.status(400).json({ error: 'missing fields' });
  }
  const { rows } = await pool.query(
    'INSERT INTO orders (customer_name, street, number, phone, items) VALUES ($1,$2,$3,$4,$5) RETURNING id',
    [customer_name, street, number, phone, JSON.stringify(items)]
  );
  res.json({ id: rows[0].id });
});

app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
  rows.forEach(r => { try { r.items = JSON.parse(r.items); } catch(e) { r.items = []; } });
  res.json(rows);
});

app.put('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  await pool.query('UPDATE orders SET status=$1 WHERE id=$2', [status, id]);
  res.json({ ok: true });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
