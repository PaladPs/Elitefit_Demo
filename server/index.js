import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { registerSupabaseRoutes } from './supabase-routes.js';
import db, {
  getNextMemberCode,
  getNextContractNo,
  getNextPtAgreementNo,
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_KEY);

if (USE_SUPABASE) {
  console.log(`Database mode: Supabase PostgreSQL (${SUPABASE_URL})`);
  registerSupabaseRoutes(app, SUPABASE_URL, SUPABASE_KEY);
} else {
  console.log('Database mode: Local SQLite (data/elitefit.db)');
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: 'sqlite' });
  });
}

function safeJsonParse(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
}

function hydrateMember(m) {
  if (!m) return null;
  return {
    ...m,
    contact_prefs: safeJsonParse(m.contact_prefs, []),
    parq_answers: safeJsonParse(m.parq_answers, [false, false, false, false, false, false, false]),
  };
}

// ── Next auto-generated codes ────────────────────────────────────────────────
app.get('/api/next-codes', (_req, res) => {
  res.json({
    memberCode: getNextMemberCode(),
    contractNo: getNextContractNo(),
    ptAgreementNo: getNextPtAgreementNo(),
  });
});

// ── Dashboard summary ────────────────────────────────────────────────────────
app.get('/api/dashboard', (_req, res) => {
  const totalMembers = db.prepare('SELECT COUNT(*) AS c FROM members').get().c;
  const activeMemberships = db
    .prepare("SELECT COUNT(*) AS c FROM memberships WHERE status = 'active'")
    .get().c;
  const activePasses = db
    .prepare(
      "SELECT COUNT(*) AS c FROM memberships WHERE (plan_category = 'gym_pass' OR (plan_category = 'full_access_plus_pt' AND pass_sessions_total IS NOT NULL)) AND pass_sessions_used < pass_sessions_total"
    )
    .get().c;
  const activePt = db
    .prepare('SELECT COUNT(*) AS c FROM pt_agreements WHERE sessions_used < sessions_total')
    .get().c;

  const pendingMemberships = db
    .prepare("SELECT COUNT(*) AS c FROM memberships WHERE approval_status = 'pending_approval'")
    .get().c;
  const pendingAmendments = db
    .prepare("SELECT COUNT(*) AS c FROM amendments WHERE approval_status = 'pending_approval'")
    .get().c;
  const pendingPt = db
    .prepare("SELECT COUNT(*) AS c FROM pt_agreements WHERE approval_status = 'pending_approval'")
    .get().c;

  const recentMemberships = db
    .prepare(`
      SELECT ms.*, m.member_code, m.first_name, m.last_name, m.mobile
      FROM memberships ms
      JOIN members m ON m.id = ms.member_id
      ORDER BY ms.id DESC LIMIT 5
    `)
    .all();

  const recentAmendments = db
    .prepare(`
      SELECT a.*, m.member_code, m.first_name, m.last_name
      FROM amendments a
      JOIN members m ON m.id = a.member_id
      ORDER BY a.id DESC LIMIT 5
    `)
    .all();

  const recentPt = db
    .prepare(`
      SELECT p.*, m.member_code, m.first_name, m.last_name
      FROM pt_agreements p
      JOIN members m ON m.id = p.member_id
      ORDER BY p.id DESC LIMIT 5
    `)
    .all();

  res.json({
    stats: {
      totalMembers,
      activeMemberships,
      activePasses,
      activePt,
      pendingApprovals: pendingMemberships + pendingAmendments + pendingPt,
    },
    recentMemberships,
    recentAmendments,
    recentPt,
  });
});

// ── Approvals Queue (Manager Final Approval) ─────────────────────────────────
app.get('/api/approvals', (_req, res) => {
  const memberships = db
    .prepare(`
      SELECT ms.*, m.member_code, m.first_name, m.last_name, m.mobile
      FROM memberships ms
      JOIN members m ON m.id = ms.member_id
      ORDER BY CASE WHEN ms.approval_status = 'pending_approval' THEN 0 ELSE 1 END, ms.id DESC
    `)
    .all();

  const amendments = db
    .prepare(`
      SELECT a.*, m.member_code, m.first_name, m.last_name, m.mobile
      FROM amendments a
      JOIN members m ON m.id = a.member_id
      ORDER BY CASE WHEN a.approval_status = 'pending_approval' THEN 0 ELSE 1 END, a.id DESC
    `)
    .all();

  const ptAgreements = db
    .prepare(`
      SELECT p.*, m.member_code, m.first_name, m.last_name, m.mobile
      FROM pt_agreements p
      JOIN members m ON m.id = p.member_id
      ORDER BY CASE WHEN p.approval_status = 'pending_approval' THEN 0 ELSE 1 END, p.id DESC
    `)
    .all();

  res.json({ memberships, amendments, ptAgreements });
});

app.post('/api/approvals/:type/:id/approve', (req, res) => {
  const { type, id } = req.params;
  const { manager_name, manager_signature } = req.body || {};
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  const tableMap = {
    membership: 'memberships',
    amendment: 'amendments',
    pt: 'pt_agreements',
  };
  const table = tableMap[type];
  if (!table) return res.status(400).json({ error: 'Invalid approval type' });

  const row = db.prepare(`SELECT id FROM ${table} WHERE id = ?`).get(id);
  if (!row) return res.status(404).json({ error: 'Record not found' });

  if (table === 'amendments') {
    db.prepare(
      `UPDATE amendments
       SET approval_status = 'approved',
           approved_by = COALESCE(?, approved_by),
           approved_at = ?,
           manager_signature = COALESCE(?, manager_signature)
       WHERE id = ?`
    ).run(manager_name || 'Fitness Manager', now, manager_signature || null, id);
  } else {
    db.prepare(
      `UPDATE ${table}
       SET approval_status = 'approved',
           approved_by = COALESCE(?, approved_by),
           approved_at = ?,
           manager_name = COALESCE(?, manager_name),
           manager_signature = COALESCE(?, manager_signature)
       WHERE id = ?`
    ).run(
      manager_name || 'Fitness Manager',
      now,
      manager_name || null,
      manager_signature || null,
      id
    );
  }

  res.json({ approved: true, approved_at: now });
});

// ── Members list & search ────────────────────────────────────────────────────
app.get('/api/members', (req, res) => {
  const q = (req.query.q || '').toString().trim();
  const baseSql = `
    SELECT m.*,
      (SELECT ms.plan_category FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_plan,
      (SELECT ms.end_date FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_end_date,
      (SELECT ms.status FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_status,
      (SELECT ms.approval_status FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_approval_status,
      (SELECT ms.id FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_membership_id,
      (SELECT ms.pass_sessions_total FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_pass_total,
      (SELECT ms.pass_sessions_used FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_pass_used,
      (SELECT COUNT(*) FROM pt_agreements p WHERE p.member_id = m.id) AS pt_count,
      (SELECT COUNT(*) FROM amendments a WHERE a.member_id = m.id) AS amendment_count
    FROM members m
  `;
  const rows = q
    ? db
        .prepare(
          `${baseSql} WHERE m.member_code LIKE ? OR m.first_name LIKE ? OR m.last_name LIKE ? OR m.mobile LIKE ? OR m.national_id LIKE ? ORDER BY m.id DESC`
        )
        .all(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`)
    : db.prepare(`${baseSql} ORDER BY m.id DESC`).all();

  res.json(rows.map(hydrateMember));
});

// ── Single Member Detail ─────────────────────────────────────────────────────
app.get('/api/members/:id', (req, res) => {
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
  if (!member) return res.status(404).json({ error: 'Member not found' });

  const memberships = db
    .prepare('SELECT * FROM memberships WHERE member_id = ? ORDER BY id DESC')
    .all(member.id);
  const amendments = db
    .prepare('SELECT * FROM amendments WHERE member_id = ? ORDER BY id DESC')
    .all(member.id);
  const ptAgreements = db
    .prepare('SELECT * FROM pt_agreements WHERE member_id = ? ORDER BY id DESC')
    .all(member.id);

  res.json({
    ...hydrateMember(member),
    memberships,
    amendments,
    ptAgreements,
  });
});

// ── Create Member + Initial Membership Application ───────────────────────────
app.post('/api/members', (req, res) => {
  const { member: m, membership: ms } = req.body;
  if (!m || !m.first_name || !m.last_name) {
    return res.status(400).json({ error: 'First name and last name are required' });
  }
  if (!ms || !ms.plan_category) {
    return res.status(400).json({ error: 'Membership plan category is required' });
  }

  const memberCode = (m.member_code || '').trim() || getNextMemberCode();
  const contractNo = (ms.contract_no || '').trim() || getNextContractNo();
  const approvalStatus = ms.approval_status || 'pending_approval';

  try {
    db.exec('BEGIN');

    const insertMember = db.prepare(`
      INSERT INTO members (
        member_code, first_name, last_name, dob, gender, national_id,
        mobile, home_work_phone, address, email,
        emergency_contact, emergency_phone, contact_prefs, parq_answers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const memberRes = insertMember.run(
      memberCode,
      m.first_name.trim(),
      m.last_name.trim(),
      m.dob || null,
      m.gender || null,
      m.national_id || null,
      m.mobile || null,
      m.home_work_phone || null,
      m.address || null,
      m.email || null,
      m.emergency_contact || null,
      m.emergency_phone || null,
      JSON.stringify(m.contact_prefs || []),
      JSON.stringify(m.parq_answers || [false, false, false, false, false, false, false])
    );

    const memberId = Number(memberRes.lastInsertRowid);

    const insertMembership = db.prepare(`
      INSERT INTO memberships (
        contract_no, member_id, consultant, reception_by, manager_name,
        plan_category, duration_months, pass_sessions_total, pass_sessions_used,
        corporate_type, corporate_name, free_pt_hours,
        prorated_fee, monthly_fee, lump_sum_fee, health_check_fee,
        subtotal, vat_amount, total_contract_amount, paid_on_contract_date,
        installment_count, installment_note, start_date, end_date, first_billing_day,
        payment_method, card_brand, cardholder_name, card_last4, card_expiry,
        status, approval_status, member_signature, manager_signature, signed_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const msRes = insertMembership.run(
      contractNo,
      memberId,
      ms.consultant || null,
      ms.reception_by || null,
      ms.manager_name || null,
      ms.plan_category,
      ms.duration_months ? Number(ms.duration_months) : null,
      ms.pass_sessions_total ? Number(ms.pass_sessions_total) : null,
      0,
      ms.corporate_type || null,
      ms.corporate_name || null,
      ms.free_pt_hours ? Number(ms.free_pt_hours) : null,
      Number(ms.prorated_fee || 0),
      Number(ms.monthly_fee || 0),
      Number(ms.lump_sum_fee || 0),
      Number(ms.health_check_fee || 0),
      Number(ms.subtotal || 0),
      Number(ms.vat_amount || 0),
      Number(ms.total_contract_amount || 0),
      Number(ms.paid_on_contract_date || 0),
      Number(ms.installment_count || 1),
      ms.installment_note || null,
      ms.start_date || null,
      ms.end_date || null,
      ms.first_billing_day ? Number(ms.first_billing_day) : null,
      ms.payment_method || 'transfer',
      ms.card_brand || null,
      ms.cardholder_name || null,
      ms.card_last4 ? String(ms.card_last4).slice(-4) : null,
      ms.card_expiry || null,
      'active',
      approvalStatus,
      ms.member_signature || null,
      ms.manager_signature || null,
      ms.signed_date || new Date().toISOString().slice(0, 10)
    );

    db.exec('COMMIT');

    res.status(201).json({
      memberId,
      membershipId: Number(msRes.lastInsertRowid),
      memberCode,
      contractNo,
      approvalStatus,
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err.message });
  }
});

// ── Update Member Profile ────────────────────────────────────────────────────
app.put('/api/members/:id', (req, res) => {
  const m = req.body || {};
  const existing = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Member not found' });

  db.prepare(`
    UPDATE members SET
      first_name = ?,
      last_name = ?,
      dob = ?,
      gender = ?,
      national_id = ?,
      mobile = ?,
      home_work_phone = ?,
      address = ?,
      email = ?,
      emergency_contact = ?,
      emergency_phone = ?,
      parq_answers = ?
    WHERE id = ?
  `).run(
    (m.first_name ?? existing.first_name).trim(),
    (m.last_name ?? existing.last_name).trim(),
    m.dob !== undefined ? m.dob || null : existing.dob,
    m.gender !== undefined ? m.gender || null : existing.gender,
    m.national_id !== undefined ? m.national_id || null : existing.national_id,
    m.mobile !== undefined ? m.mobile || null : existing.mobile,
    m.home_work_phone !== undefined ? m.home_work_phone || null : existing.home_work_phone,
    m.address !== undefined ? m.address || null : existing.address,
    m.email !== undefined ? m.email || null : existing.email,
    m.emergency_contact !== undefined ? m.emergency_contact || null : existing.emergency_contact,
    m.emergency_phone !== undefined ? m.emergency_phone || null : existing.emergency_phone,
    m.parq_answers !== undefined ? JSON.stringify(m.parq_answers) : existing.parq_answers,
    req.params.id
  );

  res.json({ updated: true });
});

// ── Manager Edit Membership ──────────────────────────────────────────────────
app.put('/api/memberships/:id', (req, res) => {
  const ms = req.body || {};
  const existing = db.prepare('SELECT * FROM memberships WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Membership not found' });

  db.prepare(`
    UPDATE memberships SET
      plan_category = ?,
      duration_months = ?,
      pass_sessions_total = ?,
      corporate_type = ?,
      corporate_name = ?,
      payment_method = ?,
      subtotal = ?,
      vat_amount = ?,
      total_contract_amount = ?,
      paid_on_contract_date = ?,
      installment_count = ?,
      installment_note = ?,
      start_date = ?,
      end_date = ?,
      consultant = ?,
      reception_by = ?,
      manager_name = ?
    WHERE id = ?
  `).run(
    ms.plan_category ?? existing.plan_category,
    ms.duration_months !== undefined ? (ms.duration_months ? Number(ms.duration_months) : null) : existing.duration_months,
    ms.pass_sessions_total !== undefined ? (ms.pass_sessions_total ? Number(ms.pass_sessions_total) : null) : existing.pass_sessions_total,
    ms.corporate_type !== undefined ? ms.corporate_type || null : existing.corporate_type,
    ms.corporate_name !== undefined ? ms.corporate_name || null : existing.corporate_name,
    ms.payment_method ?? existing.payment_method,
    Number(ms.subtotal ?? existing.subtotal),
    Number(ms.vat_amount ?? existing.vat_amount),
    Number(ms.total_contract_amount ?? existing.total_contract_amount),
    Number(ms.paid_on_contract_date ?? existing.paid_on_contract_date),
    Number(ms.installment_count ?? existing.installment_count),
    ms.installment_note ?? existing.installment_note,
    ms.start_date ?? existing.start_date,
    ms.end_date ?? existing.end_date,
    ms.consultant ?? existing.consultant,
    ms.reception_by ?? existing.reception_by,
    ms.manager_name ?? existing.manager_name,
    req.params.id
  );

  res.json({ updated: true });
});

// ── Delete Member ────────────────────────────────────────────────────────────
app.delete('/api/members/:id', (req, res) => {
  const result = db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Member not found' });
  res.json({ deleted: true });
});

// ── Single Membership (for print/PDF) ────────────────────────────────────────
app.get('/api/memberships/:id', (req, res) => {
  const ms = db.prepare('SELECT * FROM memberships WHERE id = ?').get(req.params.id);
  if (!ms) return res.status(404).json({ error: 'Membership not found' });
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(ms.member_id);
  res.json({ membership: ms, member: hydrateMember(member) });
});

// ── Use a Gym Pass visit ─────────────────────────────────────────────────────
app.patch('/api/memberships/:id/use-pass', (req, res) => {
  const ms = db.prepare('SELECT * FROM memberships WHERE id = ?').get(req.params.id);
  if (!ms) return res.status(404).json({ error: 'Membership not found' });
  if (!ms.pass_sessions_total) {
    return res.status(400).json({ error: 'Not a session-based pass' });
  }
  const delta = Number(req.body?.delta ?? 1);
  const nextUsed = Math.max(0, Math.min(ms.pass_sessions_total, ms.pass_sessions_used + delta));
  const nextStatus = nextUsed >= ms.pass_sessions_total ? 'expired' : 'active';
  db.prepare('UPDATE memberships SET pass_sessions_used = ?, status = ? WHERE id = ?').run(
    nextUsed,
    nextStatus,
    ms.id
  );
  res.json({ pass_sessions_used: nextUsed, pass_sessions_total: ms.pass_sessions_total, status: nextStatus });
});

// ── Amendments ───────────────────────────────────────────────────────────────
app.get('/api/amendments', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT a.*, m.member_code, m.first_name, m.last_name, m.mobile
      FROM amendments a
      JOIN members m ON m.id = a.member_id
      ORDER BY a.id DESC
    `)
    .all();
  res.json(rows);
});

app.get('/api/amendments/:id', (req, res) => {
  const amendment = db.prepare('SELECT * FROM amendments WHERE id = ?').get(req.params.id);
  if (!amendment) return res.status(404).json({ error: 'Amendment not found' });
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(amendment.member_id);
  const membership = amendment.membership_id
    ? db.prepare('SELECT * FROM memberships WHERE id = ?').get(amendment.membership_id)
    : null;
  res.json({ amendment, member: hydrateMember(member), membership });
});

app.post('/api/amendments', (req, res) => {
  const a = req.body;
  if (!a.member_id || !a.amendment_type) {
    return res.status(400).json({ error: 'member_id and amendment_type are required' });
  }

  const approvalStatus = a.approval_status || 'pending_approval';

  try {
    db.exec('BEGIN');

    const result = db
      .prepare(`
        INSERT INTO amendments (
          member_id, membership_id, amendment_type, other_label,
          effective_date, new_plan_category, new_duration_months,
          freeze_days, freeze_start_date, freeze_end_date, previous_end_date, new_end_date,
          fee_before_vat, vat_amount, total_amount, installment_count, installment_note, paid_date,
          card_brand, cardholder_name, card_last4, card_expiry, monthly_charge_amount,
          details, processed_by, approval_status, member_signature, manager_signature, signed_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        Number(a.member_id),
        a.membership_id ? Number(a.membership_id) : null,
        a.amendment_type,
        a.other_label || null,
        a.effective_date || null,
        a.new_plan_category || null,
        a.new_duration_months ? Number(a.new_duration_months) : null,
        a.freeze_days ? Number(a.freeze_days) : null,
        a.freeze_start_date || null,
        a.freeze_end_date || null,
        a.previous_end_date || null,
        a.new_end_date || null,
        Number(a.fee_before_vat || 0),
        Number(a.vat_amount || 0),
        Number(a.total_amount || 0),
        Number(a.installment_count || 1),
        a.installment_note || null,
        a.paid_date || null,
        a.card_brand || null,
        a.cardholder_name || null,
        a.card_last4 ? String(a.card_last4).slice(-4) : null,
        a.card_expiry || null,
        Number(a.monthly_charge_amount || 0),
        a.details || null,
        a.processed_by || null,
        approvalStatus,
        a.member_signature || null,
        a.manager_signature || null,
        a.signed_date || new Date().toISOString().slice(0, 10)
      );

    if (a.membership_id) {
      const msId = Number(a.membership_id);
      if (a.amendment_type === 'freeze' && a.new_end_date) {
        db.prepare("UPDATE memberships SET end_date = ?, status = 'frozen' WHERE id = ?").run(
          a.new_end_date,
          msId
        );
      } else if (a.amendment_type === 'recommit') {
        db.prepare(
          "UPDATE memberships SET start_date = COALESCE(?, start_date), end_date = COALESCE(?, end_date), plan_category = COALESCE(?, plan_category), duration_months = COALESCE(?, duration_months), status = 'active' WHERE id = ?"
        ).run(
          a.effective_date || null,
          a.new_end_date || null,
          a.new_plan_category || null,
          a.new_duration_months ? Number(a.new_duration_months) : null,
          msId
        );
      } else if (
        (a.amendment_type === 'upgrade' || a.amendment_type === 'change_plan') &&
        a.new_plan_category
      ) {
        db.prepare(
          'UPDATE memberships SET plan_category = ?, duration_months = COALESCE(?, duration_months), end_date = COALESCE(?, end_date) WHERE id = ?'
        ).run(
          a.new_plan_category,
          a.new_duration_months ? Number(a.new_duration_months) : null,
          a.new_end_date || null,
          msId
        );
      } else if (a.amendment_type === 'payment_update' && a.card_brand) {
        db.prepare(
          'UPDATE memberships SET card_brand = ?, cardholder_name = ?, card_last4 = ?, card_expiry = ?, monthly_fee = CASE WHEN ? > 0 THEN ? ELSE monthly_fee END WHERE id = ?'
        ).run(
          a.card_brand,
          a.cardholder_name || null,
          a.card_last4 ? String(a.card_last4).slice(-4) : null,
          a.card_expiry || null,
          Number(a.monthly_charge_amount || 0),
          Number(a.monthly_charge_amount || 0),
          msId
        );
      }
    }

    db.exec('COMMIT');
    res.status(201).json({ id: Number(result.lastInsertRowid), approvalStatus });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err.message });
  }
});

// ── Manager Edit Amendment ───────────────────────────────────────────────────
app.put('/api/amendments/:id', (req, res) => {
  const a = req.body || {};
  const existing = db.prepare('SELECT * FROM amendments WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Amendment not found' });

  db.prepare(`
    UPDATE amendments SET
      other_label = ?,
      effective_date = ?,
      freeze_days = ?,
      freeze_start_date = ?,
      freeze_end_date = ?,
      new_end_date = ?,
      fee_before_vat = ?,
      vat_amount = ?,
      total_amount = ?,
      details = ?,
      processed_by = ?
    WHERE id = ?
  `).run(
    a.other_label ?? existing.other_label,
    a.effective_date ?? existing.effective_date,
    a.freeze_days !== undefined ? (a.freeze_days ? Number(a.freeze_days) : null) : existing.freeze_days,
    a.freeze_start_date ?? existing.freeze_start_date,
    a.freeze_end_date ?? existing.freeze_end_date,
    a.new_end_date ?? existing.new_end_date,
    Number(a.fee_before_vat ?? existing.fee_before_vat),
    Number(a.vat_amount ?? existing.vat_amount),
    Number(a.total_amount ?? existing.total_amount),
    a.details ?? existing.details,
    a.processed_by ?? existing.processed_by,
    req.params.id
  );

  res.json({ updated: true });
});

// ── Personal Training Agreements ─────────────────────────────────────────────
app.get('/api/pt-agreements', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT p.*, m.member_code, m.first_name, m.last_name, m.mobile
      FROM pt_agreements p
      JOIN members m ON m.id = p.member_id
      ORDER BY p.id DESC
    `)
    .all();
  res.json(rows);
});

app.get('/api/pt-agreements/:id', (req, res) => {
  const pt = db.prepare('SELECT * FROM pt_agreements WHERE id = ?').get(req.params.id);
  if (!pt) return res.status(404).json({ error: 'PT Agreement not found' });
  const member = db.prepare('SELECT * FROM members WHERE id = ?').get(pt.member_id);
  res.json({
    ptAgreement: { ...pt, packages: safeJsonParse(pt.packages_json, []) },
    member: hydrateMember(member),
  });
});

app.post('/api/pt-agreements', (req, res) => {
  const p = req.body;
  if ((!p.member_id && !p.new_member) || !p.package_name || !p.sessions_total) {
    return res
      .status(400)
      .json({ error: 'member_id (or new_member), package_name, and sessions_total are required' });
  }

  const agreementNo = (p.agreement_no || '').trim() || getNextPtAgreementNo();
  const approvalStatus = p.approval_status || 'pending_approval';

  try {
    db.exec('BEGIN');

    let memberId = p.member_id ? Number(p.member_id) : null;
    let createdMemberCode = null;
    let createdMembershipId = null;
    let createdContractNo = null;

    if (!memberId && p.new_member) {
      const nm = p.new_member;
      if (!nm.first_name || !nm.last_name) {
        throw new Error('กรุณากรอกชื่อและนามสกุลลูกค้าใหม่ / First and last name are required');
      }
      createdMemberCode = (nm.member_code || '').trim() || getNextMemberCode();
      const mRes = db
        .prepare(`
          INSERT INTO members (
            member_code, first_name, last_name, dob, gender, national_id,
            mobile, address, email, contact_prefs, parq_answers
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          createdMemberCode,
          nm.first_name.trim(),
          nm.last_name.trim(),
          nm.dob || null,
          nm.gender || null,
          nm.national_id || null,
          nm.mobile || null,
          nm.address || null,
          nm.email || null,
          JSON.stringify(['mobile']),
          JSON.stringify([false, false, false, false, false, false, false])
        );
      memberId = Number(mRes.lastInsertRowid);

      // Auto-create 0-Baht Free Gym Unlimited membership when buying 20/30/50h PT for the first time
      const freeMonths = Number(p.free_membership_months || 0);
      if (freeMonths > 0) {
        createdContractNo = getNextContractNo();
        const startIso = p.purchase_date || new Date().toISOString().slice(0, 10);
        const [sy, sm, sd] = startIso.slice(0, 10).split('-').map((n) => parseInt(n, 10));
        let endIso = null;
        if (sy && sm && sd) {
          const resDate = new Date(sy, sm - 1 + freeMonths, 1);
          const maxD = new Date(resDate.getFullYear(), resDate.getMonth() + 1, 0).getDate();
          resDate.setDate(Math.min(sd, maxD));
          endIso = `${resDate.getFullYear()}-${String(resDate.getMonth() + 1).padStart(2, '0')}-${String(
            resDate.getDate()
          ).padStart(2, '0')}`;
        }

        const msRes = db
          .prepare(`
            INSERT INTO memberships (
              contract_no, member_id, consultant, reception_by, manager_name,
              plan_category, duration_months, free_pt_hours,
              prorated_fee, monthly_fee, lump_sum_fee, health_check_fee,
              subtotal, vat_amount, total_contract_amount, paid_on_contract_date,
              installment_count, installment_note, start_date, end_date,
              payment_method, status, approval_status, member_signature, manager_signature, signed_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, 1, ?, ?, ?, 'transfer', 'active', ?, ?, ?, ?)
          `)
          .run(
            createdContractNo,
            memberId,
            p.consultant || null,
            p.reception_by || null,
            p.manager_name || null,
            'free_pt_member',
            freeMonths,
            Number(p.sessions_total),
            `ฟรีสมาชิก Gym Unlimited ${freeMonths} เดือน จากการซื้อ PT ครั้งแรก ${p.sessions_total} ชม. (0 บาท)`,
            startIso,
            endIso,
            approvalStatus,
            p.member_signature || null,
            p.manager_signature || null,
            p.signed_date || startIso
          );
        createdMembershipId = Number(msRes.lastInsertRowid);
      }
    }

    const result = db
      .prepare(`
        INSERT INTO pt_agreements (
          agreement_no, member_id, coach_tier, trainer1_name, trainer1_grading,
          trainer2_name, trainer2_grading, package_group, package_name, packages_json,
          sessions_total, sessions_used, duration_days,
          purchase_date, expiry_date, price_before_vat, vat_amount, total_price,
          installment_count, installment_note, promo_note,
          payment_status, payment_date, consultant, reception_by, manager_name,
          approval_status, member_signature, manager_signature, signed_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        agreementNo,
        memberId,
        p.coach_tier || 'personal_trainer',
        p.trainer1_name || null,
        p.trainer1_grading || null,
        p.trainer2_name || null,
        p.trainer2_grading || null,
        p.package_group || 'custom',
        p.package_name,
        p.packages ? JSON.stringify(p.packages) : null,
        Number(p.sessions_total),
        0,
        Number(p.duration_days || 30),
        p.purchase_date || null,
        p.expiry_date || null,
        Number(p.price_before_vat || 0),
        Number(p.vat_amount || 0),
        Number(p.total_price || 0),
        Number(p.installment_count || 1),
        p.installment_note || null,
        p.promo_note || null,
        p.payment_status || 'paid',
        p.payment_date || null,
        p.consultant || null,
        p.reception_by || null,
        p.manager_name || null,
        approvalStatus,
        p.member_signature || null,
        p.manager_signature || null,
        p.signed_date || new Date().toISOString().slice(0, 10)
      );

    db.exec('COMMIT');

    res.status(201).json({
      id: Number(result.lastInsertRowid),
      agreementNo,
      approvalStatus,
      memberCode: createdMemberCode,
      membershipId: createdMembershipId,
      contractNo: createdContractNo,
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err.message });
  }
});

// ── Manager Edit PT Agreement ────────────────────────────────────────────────
app.put('/api/pt-agreements/:id', (req, res) => {
  const p = req.body || {};
  const existing = db.prepare('SELECT * FROM pt_agreements WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'PT Agreement not found' });

  db.prepare(`
    UPDATE pt_agreements SET
      coach_tier = ?,
      trainer1_name = ?,
      trainer1_grading = ?,
      package_name = ?,
      sessions_total = ?,
      duration_days = ?,
      purchase_date = ?,
      expiry_date = ?,
      price_before_vat = ?,
      vat_amount = ?,
      total_price = ?,
      installment_count = ?,
      installment_note = ?,
      promo_note = ?
    WHERE id = ?
  `).run(
    p.coach_tier ?? existing.coach_tier,
    p.trainer1_name ?? existing.trainer1_name,
    p.trainer1_grading ?? existing.trainer1_grading,
    p.package_name ?? existing.package_name,
    Number(p.sessions_total ?? existing.sessions_total),
    Number(p.duration_days ?? existing.duration_days),
    p.purchase_date ?? existing.purchase_date,
    p.expiry_date ?? existing.expiry_date,
    Number(p.price_before_vat ?? existing.price_before_vat),
    Number(p.vat_amount ?? existing.vat_amount),
    Number(p.total_price ?? existing.total_price),
    Number(p.installment_count ?? existing.installment_count),
    p.installment_note ?? existing.installment_note,
    p.promo_note ?? existing.promo_note,
    req.params.id
  );

  res.json({ updated: true });
});

app.patch('/api/pt-agreements/:id/use-session', (req, res) => {
  const pt = db.prepare('SELECT * FROM pt_agreements WHERE id = ?').get(req.params.id);
  if (!pt) return res.status(404).json({ error: 'PT Agreement not found' });
  const delta = Number(req.body?.delta ?? 1);
  const nextUsed = Math.max(0, Math.min(pt.sessions_total, pt.sessions_used + delta));
  db.prepare('UPDATE pt_agreements SET sessions_used = ? WHERE id = ?').run(nextUsed, pt.id);
  res.json({ sessions_used: nextUsed, sessions_total: pt.sessions_total });
});

// ── Serve production build if present ────────────────────────────────────────
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`ELITEFIT server running at http://localhost:${PORT}`);
});
