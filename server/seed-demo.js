import db from './db.js';

const existing = db.prepare('SELECT COUNT(*) AS c FROM members').get().c;
if (existing > 0) {
  console.log(`Database already has ${existing} member(s). Skipping demo seed.`);
  process.exit(0);
}

db.exec('BEGIN');
try {
  // 1. Member 1: Gym Only 3 Months (with installment note)
  const m1 = db
    .prepare(`
      INSERT INTO members (
        member_code, first_name, last_name, dob, gender, national_id,
        mobile, address, email, emergency_contact, emergency_phone,
        contact_prefs, parq_answers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      '01-001088',
      'เกียรติศักดิ์',
      'วงศ์ยอด',
      '1999-07-07',
      'ชาย',
      '1102003056651',
      '091-786-9923',
      '124 หมู่ 2 ต.แดงใหญ่ อ.บ้านใหม่ไชยพจน์ จ.บุรีรัมย์',
      'kiattisak@example.com',
      'สมชาย วงศ์ยอด',
      '081-222-3344',
      JSON.stringify(['mobile', 'sms']),
      JSON.stringify([false, false, false, false, false, false, false])
    );

  db.prepare(`
    INSERT INTO memberships (
      contract_no, member_id, consultant, reception_by, manager_name,
      plan_category, duration_months, lump_sum_fee, subtotal, vat_amount,
      total_contract_amount, paid_on_contract_date, installment_note,
      start_date, end_date, payment_method, status, signed_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    '0922',
    Number(m1.lastInsertRowid),
    'Tang',
    'Tang',
    'ศิริพล',
    'gym_only',
    3,
    3570,
    3570,
    249.9,
    3819.9,
    1909.95,
    'แบ่งชำระ 2 งวด: งวดที่ 1 = 1,909.95 บาท, งวดที่ 2 = 1,909.95 บาท',
    '2026-12-13',
    '2027-03-13',
    'transfer',
    'active',
    '2026-12-13'
  );

  // 2. Member 2: Gym Unlimited + Recommit Amendment + PT Value 10
  const m2 = db
    .prepare(`
      INSERT INTO members (
        member_code, first_name, last_name, dob, gender, national_id,
        mobile, address, email, contact_prefs, parq_answers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      '01-000893',
      'เพ็ญจันทร์',
      'ศรีศันสนีย์',
      '1992-04-18',
      'หญิง',
      '1100500891234',
      '087-042-8849',
      '88/12 ถ.สุขุมวิท เขตวัฒนา กรุงเทพฯ 10110',
      'penchan@example.com',
      JSON.stringify(['mobile', 'email']),
      JSON.stringify([false, false, false, false, false, false, false])
    );

  const ms2 = db
    .prepare(`
      INSERT INTO memberships (
        contract_no, member_id, consultant, reception_by, manager_name,
        plan_category, duration_months, lump_sum_fee, subtotal, vat_amount,
        total_contract_amount, paid_on_contract_date,
        start_date, end_date, payment_method, status, signed_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      '0890',
      Number(m2.lastInsertRowid),
      'Tang',
      'Tang',
      'ศิริพล',
      'gym_unlimited',
      1,
      1800,
      1800,
      126,
      1926,
      1926,
      '2026-12-21',
      '2027-01-20',
      'transfer',
      'active',
      '2026-12-21'
    );

  db.prepare(`
    INSERT INTO amendments (
      member_id, membership_id, amendment_type, other_label,
      effective_date, new_plan_category, new_duration_months,
      new_end_date, fee_before_vat, vat_amount, total_amount, paid_date,
      details, processed_by, signed_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    Number(m2.lastInsertRowid),
    Number(ms2.lastInsertRowid),
    'recommit',
    'Recommit Gym Unlimited 1 Month',
    '2026-12-21',
    'gym_unlimited',
    1,
    '2027-01-20',
    1800,
    126,
    1926,
    '2026-12-21',
    'Recommit Gym Unlimited 1 Month. Eff: 21/12/69\nStart contract on: 21/12/69   Exp: 20/01/70\nAlready Paid on: 21/12/69   1,926 บาท',
    'Tang',
    '2026-12-21'
  );

  db.prepare(`
    INSERT INTO pt_agreements (
      agreement_no, member_id, trainer1_name, trainer1_grading,
      package_group, package_name, sessions_total, sessions_used, duration_days,
      purchase_date, expiry_date, price_before_vat, vat_amount, total_price,
      payment_status, payment_date, consultant, reception_by, manager_name, signed_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    '0668',
    Number(m2.lastInsertRowid),
    'Coach Beam',
    'Personal',
    'value',
    'VALUE 10',
    10,
    2,
    45,
    '2026-12-21',
    '2027-02-04',
    8500,
    595,
    9095,
    'paid',
    '2026-12-21',
    'Staff',
    'Tang',
    'ศิริพล',
    '2026-12-21'
  );

  // 3. Member 3: Gym Only 3M + Freeze Membership 1 Month
  const m3 = db
    .prepare(`
      INSERT INTO members (
        member_code, first_name, last_name, dob, gender,
        mobile, address, contact_prefs, parq_answers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      '01-000473',
      'ธิดารัตน์',
      'ตุ้มสูงเนิน',
      '1995-09-12',
      'หญิง',
      '089-555-1212',
      '45/9 ถ.รัชดาภิเษก กรุงเทพฯ',
      JSON.stringify(['mobile']),
      JSON.stringify([false, false, false, false, false, false, false])
    );

  const ms3 = db
    .prepare(`
      INSERT INTO memberships (
        contract_no, member_id, consultant, reception_by,
        plan_category, duration_months, lump_sum_fee, subtotal, vat_amount,
        total_contract_amount, paid_on_contract_date,
        start_date, end_date, payment_method, status, signed_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      '0745',
      Number(m3.lastInsertRowid),
      'Tang',
      'Tang',
      'gym_only',
      3,
      3570,
      3570,
      249.9,
      3819.9,
      3819.9,
      '2026-11-01',
      '2027-03-01',
      'credit_card',
      'frozen',
      '2026-11-01'
    );

  db.prepare(`
    INSERT INTO amendments (
      member_id, membership_id, amendment_type, other_label,
      freeze_start_date, freeze_end_date, previous_end_date, new_end_date,
      fee_before_vat, vat_amount, total_amount, paid_date,
      details, processed_by, signed_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    Number(m3.lastInsertRowid),
    Number(ms3.lastInsertRowid),
    'freeze',
    'Freeze Membership 1 Month (22/12/69 - 21/01/70)',
    '2026-12-22',
    '2027-01-21',
    '2027-02-01',
    '2027-03-01',
    200,
    14,
    214,
    '2026-12-21',
    'Freeze Membership 1 Month (22/12/69 - 21/1/70)\nCharge 200 Baht + VAT 7% = 214 Baht\nMembership Expiration Date from 1/2/70 to 1/3/70\nMembership type: Gym Only 3 Months',
    'ศุภกร',
    '2026-12-21'
  );

  // 4. Member 4: Gym Pass 10 Visits (3/10 used)
  const m4 = db
    .prepare(`
      INSERT INTO members (
        member_code, first_name, last_name, dob, gender,
        mobile, email, contact_prefs, parq_answers
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      '01-001089',
      'ณัฐพล',
      'ใจดี',
      '1990-02-20',
      'ชาย',
      '086-999-4567',
      'nattapol@example.com',
      JSON.stringify(['mobile', 'email']),
      JSON.stringify([false, false, false, false, false, false, false])
    );

  db.prepare(`
    INSERT INTO memberships (
      contract_no, member_id, consultant, reception_by,
      plan_category, pass_sessions_total, pass_sessions_used,
      lump_sum_fee, subtotal, vat_amount, total_contract_amount, paid_on_contract_date,
      start_date, end_date, payment_method, status, approval_status, signed_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    '0923',
    Number(m4.lastInsertRowid),
    'Tang',
    'Tang',
    'gym_pass',
    10,
    3,
    2500,
    2500,
    175,
    2675,
    2675,
    '2026-12-15',
    '2027-03-15',
    'cash',
    'active',
    'pending_approval',
    '2026-12-15'
  );

  db.exec('COMMIT');
  console.log('Seeded 4 demo members, 4 memberships, 2 amendments, and 1 PT agreement.');
} catch (err) {
  db.exec('ROLLBACK');
  console.error(err);
  process.exit(1);
}
