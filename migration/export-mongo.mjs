/**
 * Optional MongoDB -> JSON/CSV Export Utility for SpendWise
 *
 * Reads existing users, categories, expenses, and budgets from MongoDB
 * in read-only mode (never modifies or deletes MongoDB records).
 *
 * Usage:
 *   MONGO_URI="mongodb://127.0.0.1:27017/expense_tracker" node migration/export-mongo.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let MongoClient;
try {
  ({ MongoClient } = require('mongodb'));
} catch {
  console.error(
    'Please install mongodb driver once if running standalone: npm install --no-save mongodb'
  );
  process.exit(1);
}

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/expense_tracker';
const OUT_DIR = path.resolve(process.cwd(), 'migration', 'output');

async function exportAll() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  const db = client.db();

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const [users, categories, expenses, budgets] = await Promise.all([
    db.collection('users').find({}).toArray(),
    db.collection('categories').find({}).toArray(),
    db.collection('expenses').find({}).toArray(),
    db.collection('budgets').find({}).toArray(),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    sourceDatabase: db.databaseName,
    counts: {
      users: users.length,
      categories: categories.length,
      expenses: expenses.length,
      budgets: budgets.length,
    },
    users: users.map((u) => ({
      legacyId: String(u._id),
      fullName: u.name,
      email: u.email,
      passwordHash: u.password,
      currency: u.currency || 'INR',
      theme: u.theme || 'light',
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    })),
    categories: categories.map((c) => ({
      legacyId: String(c._id),
      legacyUserId: String(c.userId),
      name: c.name,
      icon: c.icon || 'Tag',
      color: c.color || '#4F46E5',
      isDefault: Boolean(c.isDefault),
      createdAt: c.createdAt,
    })),
    expenses: expenses.map((e) => ({
      legacyId: String(e._id),
      legacyUserId: String(e.userId),
      title: e.title,
      amount: e.amount,
      category: e.category,
      description: e.description || '',
      expenseDate: e.date ? new Date(e.date).toISOString().slice(0, 10) : null,
      paymentMethod: e.paymentMethod || 'UPI',
      createdAt: e.createdAt,
      updatedAt: e.updatedAt,
    })),
    budgets: budgets.map((b) => ({
      legacyId: String(b._id),
      legacyUserId: String(b.userId),
      month: b.month,
      year: b.year,
      totalBudget: b.totalBudget,
      categoryBudgets: (b.categoryBudgets || []).map((cb) => ({
        category: cb.category,
        limitAmount: cb.limit,
      })),
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
    })),
  };

  const jsonPath = path.join(OUT_DIR, 'spendwise-mongo-export.json');
  fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2));

  // Also write an expenses CSV backup
  const csvRows = [
    ['legacyId', 'legacyUserId', 'expenseDate', 'title', 'category', 'paymentMethod', 'amount', 'description'].join(','),
    ...payload.expenses.map((e) =>
      [
        e.legacyId,
        e.legacyUserId,
        e.expenseDate,
        `"${String(e.title || '').replace(/"/g, '""')}"`,
        `"${String(e.category || '').replace(/"/g, '""')}"`,
        e.paymentMethod,
        e.amount,
        `"${String(e.description || '').replace(/"/g, '""')}"`,
      ].join(',')
    ),
  ];
  const csvPath = path.join(OUT_DIR, 'expenses-backup.csv');
  fs.writeFileSync(csvPath, csvRows.join('\n'));

  await client.close();
  console.log('Export complete:', payload.counts);
  console.log('JSON:', jsonPath);
  console.log('CSV :', csvPath);
}

exportAll().catch((err) => {
  console.error('Migration export failed:', err);
  process.exit(1);
});
