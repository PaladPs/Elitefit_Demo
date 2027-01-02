import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'elitefit.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_code TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    dob TEXT,
    gender TEXT,
    national_id TEXT,
    mobile TEXT,
    home_work_phone TEXT,
    address TEXT,
    email TEXT,
    emergency_contact TEXT,
    emergency_phone TEXT,
    contact_prefs TEXT DEFAULT '[]',
    parq_answers TEXT DEFAULT '[false,false,false,false,false,false,false]',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS memberships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    contract_no TEXT UNIQUE NOT NULL,
    member_id INTEGER NOT NULL,
    consultant TEXT,
    reception_by TEXT,
    manager_name TEXT,
    plan_category TEXT NOT NULL,
    duration_months INTEGER,
    pass_sessions_total INTEGER,
    pass_sessions_used INTEGER DEFAULT 0,
    corporate_type TEXT,
    corporate_name TEXT,
    free_pt_hours INTEGER,
    prorated_fee REAL DEFAULT 0,
    monthly_fee REAL DEFAULT 0,
    lump_sum_fee REAL DEFAULT 0,
    health_check_fee REAL DEFAULT 0,
    subtotal REAL DEFAULT 0,
    vat_amount REAL DEFAULT 0,
    total_contract_amount REAL DEFAULT 0,
    paid_on_contract_date REAL DEFAULT 0,
    installment_count INTEGER DEFAULT 1,
    installment_note TEXT,
    start_date TEXT,
    end_date TEXT,
    first_billing_day INTEGER,
    payment_method TEXT DEFAULT 'transfer',
    card_brand TEXT,
    cardholder_name TEXT,
    card_last4 TEXT,
    card_expiry TEXT,
    status TEXT DEFAULT 'active',
    approval_status TEXT DEFAULT 'pending_approval',
    approved_by TEXT,
    approved_at TEXT,
    member_signature TEXT,
    manager_signature TEXT,
    signed_date TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS amendments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL,
    membership_id INTEGER,
    amendment_type TEXT NOT NULL,
    other_label TEXT,
    effective_date TEXT,
    new_plan_category TEXT,
    new_duration_months INTEGER,
    freeze_days INTEGER,
    freeze_start_date TEXT,
    freeze_end_date TEXT,
    previous_end_date TEXT,
    new_end_date TEXT,
    fee_before_vat REAL DEFAULT 0,
    vat_amount REAL DEFAULT 0,
    total_amount REAL DEFAULT 0,
    paid_date TEXT,
    card_brand TEXT,
    cardholder_name TEXT,
    card_last4 TEXT,
    card_expiry TEXT,
    monthly_charge_amount REAL DEFAULT 0,
    details TEXT,
    processed_by TEXT,
    approval_status TEXT DEFAULT 'pending_approval',
    approved_by TEXT,
    approved_at TEXT,
    member_signature TEXT,
    manager_signature TEXT,
    signed_date TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (membership_id) REFERENCES memberships(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS pt_agreements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agreement_no TEXT UNIQUE NOT NULL,
    member_id INTEGER NOT NULL,
    coach_tier TEXT DEFAULT 'personal_trainer',
    trainer1_name TEXT,
    trainer1_grading TEXT,
    trainer2_name TEXT,
    trainer2_grading TEXT,
    package_group TEXT NOT NULL,
    package_name TEXT NOT NULL,
    sessions_total INTEGER NOT NULL,
    sessions_used INTEGER DEFAULT 0,
    duration_days INTEGER NOT NULL,
    purchase_date TEXT,
    expiry_date TEXT,
    price_before_vat REAL DEFAULT 0,
    vat_amount REAL DEFAULT 0,
    total_price REAL DEFAULT 0,
    installment_count INTEGER DEFAULT 1,
    installment_note TEXT,
    promo_note TEXT,
    payment_status TEXT DEFAULT 'paid',
    payment_date TEXT,
    consultant TEXT,
    reception_by TEXT,
    manager_name TEXT,
    approval_status TEXT DEFAULT 'pending_approval',
    approved_by TEXT,
    approved_at TEXT,
    member_signature TEXT,
    manager_signature TEXT,
    signed_date TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
  );
`);

// Safe migrations for existing databases
function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn('memberships', 'free_pt_hours', 'INTEGER');
ensureColumn('memberships', 'installment_count', 'INTEGER DEFAULT 1');
ensureColumn('memberships', 'approval_status', "TEXT DEFAULT 'approved'");
ensureColumn('memberships', 'approved_by', 'TEXT');
ensureColumn('memberships', 'approved_at', 'TEXT');

ensureColumn('amendments', 'freeze_days', 'INTEGER');
ensureColumn('amendments', 'installment_count', 'INTEGER DEFAULT 1');
ensureColumn('amendments', 'installment_note', 'TEXT');
ensureColumn('amendments', 'approval_status', "TEXT DEFAULT 'approved'");
ensureColumn('amendments', 'approved_by', 'TEXT');
ensureColumn('amendments', 'approved_at', 'TEXT');

ensureColumn('pt_agreements', 'coach_tier', "TEXT DEFAULT 'personal_trainer'");
ensureColumn('pt_agreements', 'packages_json', 'TEXT');
ensureColumn('pt_agreements', 'installment_count', 'INTEGER DEFAULT 1');
ensureColumn('pt_agreements', 'installment_note', 'TEXT');
ensureColumn('pt_agreements', 'promo_note', 'TEXT');
ensureColumn('pt_agreements', 'approval_status', "TEXT DEFAULT 'approved'");
ensureColumn('pt_agreements', 'approved_by', 'TEXT');
ensureColumn('pt_agreements', 'approved_at', 'TEXT');

export function getNextMemberCode() {
  const row = db
    .prepare('SELECT member_code FROM members ORDER BY id DESC LIMIT 1')
    .get();
  if (!row || !row.member_code) return '01-001089';
  const parts = String(row.member_code).split('-');
  const num = parseInt(parts[1] || '1088', 10);
  const next = Number.isNaN(num) ? 1089 : num + 1;
  return `${parts[0] || '01'}-${String(next).padStart(6, '0')}`;
}

export function getNextContractNo() {
  const row = db
    .prepare('SELECT contract_no FROM memberships ORDER BY id DESC LIMIT 1')
    .get();
  if (!row || !row.contract_no) return '0923';
  const num = parseInt(String(row.contract_no), 10);
  return String(Number.isNaN(num) ? 923 : num + 1).padStart(4, '0');
}

export function getNextPtAgreementNo() {
  const row = db
    .prepare('SELECT agreement_no FROM pt_agreements ORDER BY id DESC LIMIT 1')
    .get();
  if (!row || !row.agreement_no) return '0669';
  const num = parseInt(String(row.agreement_no), 10);
  return String(Number.isNaN(num) ? 669 : num + 1).padStart(4, '0');
}

export default db;
