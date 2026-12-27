import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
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

// Helper to parse JSON safely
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
      "SELECT COUNT(*) AS c FROM memberships WHERE plan_category = 'gym_pass' AND pass_sessions_used < pass_sessions_total"
    )
    .get().c;
  const activePt = db
    .prepare(
      'SELECT COUNT(*) AS c FROM pt_agreements WHERE sessions_used < sessions_total'
    )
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
    },
    recentMemberships,
    recentAmendments,
    recentPt,
  });
});

// ── Members list & search ────────────────────────────────────────────────────
app.get('/api/members', (req, res) => {
  const q = (req.query.q || '').toString().trim();
  let rows;
  if (q) {
    const like = `%${q}%`;
    rows = db
      .prepare(`
        SELECT m.*,
          (SELECT ms.plan_category FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_plan,
          (SELECT ms.end_date FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_end_date,
          (SELECT ms.status FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_status,
          (SELECT ms.id FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_membership_id,
          (SELECT ms.pass_sessions_total FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_pass_total,
          (SELECT ms.pass_sessions_used FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_pass_used,
          (SELECT COUNT(*) FROM pt_agreements p WHERE p.member_id = m.id) AS pt_count,
          (SELECT COUNT(*) FROM amendments a WHERE a.member_id = m.id) AS amendment_count
        FROM members m
        WHERE m.member_code LIKE ? OR m.first_name LIKE ? OR m.last_name LIKE ? OR m.mobile LIKE ? OR m.national_id LIKE ?
        ORDER BY m.id DESC
      `)
      .all(like, like, like, like, like);
  } else {
    rows = db
      .prepare(`
        SELECT m.*,
          (SELECT ms.plan_category FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_plan,
          (SELECT ms.end_date FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_end_date,
          (SELECT ms.status FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_status,
          (SELECT ms.id FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_membership_id,
          (SELECT ms.pass_sessions_total FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_pass_total,
          (SELECT ms.pass_sessions_used FROM memberships ms WHERE ms.member_id = m.id ORDER BY ms.id DESC LIMIT 1) AS latest_pass_used,
          (SELECT COUNT(*) FROM pt_agreements p WHERE p.member_id = m.id) AS pt_count,
          (SELECT COUNT(*) FROM amendments a WHERE a.member_id = m.id) AS amendment_count
        FROM members m
        ORDER BY m.id DESC
      `)
      .all();
  }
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
        corporate_type, corporate_name,
        prorated_fee, monthly_fee, lump_sum_fee, health_check_fee,
        subtotal, vat_amount, total_contract_amount, paid_on_contract_date,
        installment_note, start_date, end_date, first_billing_day,
        payment_method, card_brand, cardholder_name, card_last4, card_expiry,
        status, member_signature, manager_signature, signed_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      Number(ms.prorated_fee || 0),
      Number(ms.monthly_fee || 0),
      Number(ms.lump_sum_fee || 0),
      Number(ms.health_check_fee || 0),
      Number(ms.subtotal || 0),
      Number(ms.vat_amount || 0),
      Number(ms.total_contract_amount || 0),
      Number(ms.paid_on_contract_date || 0),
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
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err.message });
  }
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
  if (ms.plan_category !== 'gym_pass') {
    return res.status(400).json({ error: 'Not a Gym Pass membership' });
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

  try {
    db.exec('BEGIN');

    const result = db
      .prepare(`
        INSERT INTO amendments (
          member_id, membership_id, amendment_type, other_label,
          effective_date, new_plan_category, new_duration_months,
          freeze_start_date, freeze_end_date, previous_end_date, new_end_date,
          fee_before_vat, vat_amount, total_amount, paid_date,
          card_brand, cardholder_name, card_last4, card_expiry, monthly_charge_amount,
          details, processed_by, member_signature, manager_signature, signed_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        Number(a.member_id),
        a.membership_id ? Number(a.membership_id) : null,
        a.amendment_type,
        a.other_label || null,
        a.effective_date || null,
        a.new_plan_category || null,
        a.new_duration_months ? Number(a.new_duration_months) : null,
        a.freeze_start_date || null,
        a.freeze_end_date || null,
        a.previous_end_date || null,
        a.new_end_date || null,
        Number(a.fee_before_vat || 0),
        Number(a.vat_amount || 0),
        Number(a.total_amount || 0),
        a.paid_date || null,
        a.card_brand || null,
        a.cardholder_name || null,
        a.card_last4 ? String(a.card_last4).slice(-4) : null,
        a.card_expiry || null,
        Number(a.monthly_charge_amount || 0),
        a.details || null,
        a.processed_by || null,
        a.member_signature || null,
        a.manager_signature || null,
        a.signed_date || new Date().toISOString().slice(0, 10)
      );

    // Automatically sync linked membership dates/plan/status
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
    res.status(201).json({ id: Number(result.lastInsertRowid) });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(400).json({ error: err.message });
  }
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
  res.json({ ptAgreement: pt, member: hydrateMember(member) });
});

app.post('/api/pt-agreements', (req, res) => {
  const p = req.body;
  if (!p.member_id || !p.package_name || !p.sessions_total) {
    return res.status(400).json({ error: 'member_id, package_name, and sessions_total are required' });
  }

  const agreementNo = (p.agreement_no || '').trim() || getNextPtAgreementNo();

  try {
    const result = db
      .prepare(`
        INSERT INTO pt_agreements (
          agreement_no, member_id, trainer1_name, trainer1_grading,
          trainer2_name, trainer2_grading, package_group, package_name,
          sessions_total, sessions_used, duration_days,
          purchase_date, expiry_date, price_before_vat, vat_amount, total_price,
          payment_status, payment_date, consultant, reception_by, manager_name,
          member_signature, manager_signature, signed_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        agreementNo,
        Number(p.member_id),
        p.trainer1_name || null,
        p.trainer1_grading || null,
        p.trainer2_name || null,
        p.trainer2_grading || null,
        p.package_group || 'custom',
        p.package_name,
        Number(p.sessions_total),
        0,
        Number(p.duration_days || 30),
        p.purchase_date || null,
        p.expiry_date || null,
        Number(p.price_before_vat || 0),
        Number(p.vat_amount || 0),
        Number(p.total_price || 0),
        p.payment_status || 'paid',
        p.payment_date || null,
        p.consultant || null,
        p.reception_by || null,
        p.manager_name || null,
        p.member_signature || null,
        p.manager_signature || null,
        p.signed_date || new Date().toISOString().slice(0, 10)
      );

    res.status(201).json({ id: Number(result.lastInsertRowid), agreementNo });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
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
