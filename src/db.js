import * as SQLite from 'expo-sqlite';

let dbPromise = null;

export function getDb() {
  if (!dbPromise) dbPromise = init();
  return dbPromise;
}

const DEFAULT_CATEGORIES = [
  // name, icon, color, type
  ['Social Life', 'account-group', '#EC4899', 'expense'],
  ['Transport', 'bus', '#3B82F6', 'expense'],
  ['Culture', 'drama-masks', '#A855F7', 'expense'],
  ['Health', 'heart-pulse', '#EF4444', 'expense'],
  ['Education', 'school', '#14B8A6', 'expense'],
  ['EMI', 'bank', '#6366F1', 'expense'],
  ['Food', 'food', '#F97316', 'expense'],
  ['Salary', 'briefcase', '#22C55E', 'income'],
  ['Other Income', 'cash', '#16A34A', 'income'],
];

async function init() {
  const db = await SQLite.openDatabaseAsync('expenses.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'cash',       -- cash | bank | credit_card
      opening_balance REAL NOT NULL DEFAULT 0, -- credit cards: negative = amount owed
      credit_limit REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'dots-horizontal',
      color TEXT NOT NULL DEFAULT '#64748B',
      type TEXT NOT NULL DEFAULT 'expense',    -- expense | income
      is_default INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,                      -- income | expense | transfer
      amount REAL NOT NULL,
      account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      to_account_id INTEGER REFERENCES accounts(id) ON DELETE CASCADE,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      note TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,                      -- YYYY-MM-DD
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_tx_account ON transactions(account_id);
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const row = await db.getFirstAsync('SELECT COUNT(*) AS c FROM categories');
  if (!row || row.c === 0) {
    for (const [name, icon, color, type] of DEFAULT_CATEGORIES) {
      await db.runAsync(
        'INSERT INTO categories (name, icon, color, type, is_default) VALUES (?, ?, ?, ?, 1)',
        [name, icon, color, type]
      );
    }
  }
  return db;
}

export async function getThemePreference() {
  const db = await getDb();
  const row = await db.getFirstAsync(
    'SELECT value FROM app_settings WHERE key = ?',
    ['theme']
  );
  return row?.value === 'dark' || row?.value === 'light' ? row.value : null;
}

export async function setThemePreference(mode) {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
    ['theme', mode]
  );
}

// ---------- Accounts ----------

export async function listAccounts() {
  const db = await getDb();
  return db.getAllAsync(`
    SELECT a.*,
      a.opening_balance
      + COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'income'), 0)
      - COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.account_id = a.id AND t.type IN ('expense','transfer')), 0)
      + COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.to_account_id = a.id AND t.type = 'transfer'), 0)
      AS balance
    FROM accounts a
    ORDER BY a.id
  `);
}

export async function saveAccount({ id, name, type, openingBalance, creditLimit }) {
  const db = await getDb();
  if (id) {
    await db.runAsync(
      'UPDATE accounts SET name = ?, type = ?, opening_balance = ?, credit_limit = ? WHERE id = ?',
      [name, type, openingBalance, creditLimit, id]
    );
  } else {
    await db.runAsync(
      'INSERT INTO accounts (name, type, opening_balance, credit_limit) VALUES (?, ?, ?, ?)',
      [name, type, openingBalance, creditLimit]
    );
  }
}

export async function deleteAccount(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM accounts WHERE id = ?', [id]);
}

export async function countAccountTransactions(id) {
  const db = await getDb();
  const r = await db.getFirstAsync(
    'SELECT COUNT(*) AS c FROM transactions WHERE account_id = ? OR to_account_id = ?',
    [id, id]
  );
  return r ? r.c : 0;
}

// ---------- Categories ----------

export async function listCategories(type) {
  const db = await getDb();
  if (type) {
    return db.getAllAsync('SELECT * FROM categories WHERE type = ? ORDER BY id', [type]);
  }
  return db.getAllAsync('SELECT * FROM categories ORDER BY type DESC, id');
}

export async function saveCategory({ id, name, icon, color, type }) {
  const db = await getDb();
  if (id) {
    await db.runAsync('UPDATE categories SET name = ?, icon = ?, color = ?, type = ? WHERE id = ?', [
      name, icon, color, type, id,
    ]);
  } else {
    await db.runAsync('INSERT INTO categories (name, icon, color, type) VALUES (?, ?, ?, ?)', [
      name, icon, color, type,
    ]);
  }
}

export async function deleteCategory(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
}

// ---------- Transactions ----------

export async function listTransactions(from, to) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT t.*,
        a.name AS account_name, a.type AS account_type,
        ta.name AS to_account_name,
        c.name AS category_name, c.icon AS category_icon, c.color AS category_color
     FROM transactions t
     JOIN accounts a ON a.id = t.account_id
     LEFT JOIN accounts ta ON ta.id = t.to_account_id
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.date >= ? AND t.date <= ?
     ORDER BY t.date DESC, t.id DESC`,
    [from, to]
  );
}

export async function listTransactionDescriptions() {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT note
     FROM transactions
     WHERE TRIM(note) <> ''
     GROUP BY LOWER(TRIM(note))
     ORDER BY MAX(created_at) DESC
     LIMIT 30`
  );
}

export async function getTransaction(id) {
  const db = await getDb();
  return db.getFirstAsync('SELECT * FROM transactions WHERE id = ?', [id]);
}

export async function saveTransaction({ id, type, amount, accountId, toAccountId, categoryId, note, date }) {
  const db = await getDb();
  const to = type === 'transfer' ? toAccountId : null;
  const cat = type === 'transfer' ? null : categoryId;
  if (id) {
    await db.runAsync(
      `UPDATE transactions
         SET type = ?, amount = ?, account_id = ?, to_account_id = ?, category_id = ?, note = ?, date = ?
       WHERE id = ?`,
      [type, amount, accountId, to, cat, note, date, id]
    );
  } else {
    await db.runAsync(
      `INSERT INTO transactions (type, amount, account_id, to_account_id, category_id, note, date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [type, amount, accountId, to, cat, note, date]
    );
  }
}

export async function deleteTransaction(id) {
  const db = await getDb();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}

// Totals per category for one type ('expense' | 'income') in a date range.
export async function categoryTotals(type, from, to) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT c.id, COALESCE(c.name, 'Uncategorized') AS name,
            COALESCE(c.icon, 'dots-horizontal') AS icon,
            COALESCE(c.color, '#64748B') AS color,
            SUM(t.amount) AS total
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.type = ? AND t.date >= ? AND t.date <= ?
     GROUP BY c.id
     ORDER BY total DESC`,
    [type, from, to]
  );
}

export async function categoryTransactions(categoryId, type, from, to) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT t.*, a.name AS account_name
     FROM transactions t
     JOIN accounts a ON a.id = t.account_id
     WHERE t.type = ? AND t.date >= ? AND t.date <= ?
       AND ((? IS NULL AND t.category_id IS NULL) OR t.category_id = ?)
     ORDER BY t.date DESC, t.id DESC`,
    [type, from, to, categoryId, categoryId]
  );
}

// Income and expense totals per month for the last `months` months ending at (year, month).
export async function monthlyTotals(year, month, months) {
  const out = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(year, month - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    const last = new Date(y, m + 1, 0).getDate();
    const p = (n) => String(n).padStart(2, '0');
    const sum = await periodSummary(`${y}-${p(m + 1)}-01`, `${y}-${p(m + 1)}-${p(last)}`);
    out.push({ year: y, month: m, income: sum.income, expense: sum.expense });
  }
  return out;
}

export async function periodSummary(from, to) {
  const db = await getDb();
  const rows = await db.getAllAsync(
    `SELECT type, SUM(amount) AS total FROM transactions
     WHERE date >= ? AND date <= ? AND type IN ('income','expense')
     GROUP BY type`,
    [from, to]
  );
  const out = { income: 0, expense: 0 };
  for (const r of rows) out[r.type] = r.total || 0;
  return out;
}
