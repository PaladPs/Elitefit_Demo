import { createClient } from '@supabase/supabase-js';

export function registerSupabaseRoutes(app, supabaseUrl, supabaseKey) {
  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  function must(res, error) {
    if (error) {
      res.status(400).json({ error: error.message });
      return true;
    }
    return false;
  }

  function hydrateMember(m) {
    if (!m) return null;
    return {
      ...m,
      contact_prefs: Array.isArray(m.contact_prefs) ? m.contact_prefs : [],
      parq_answers:
        Array.isArray(m.parq_answers) && m.parq_answers.length === 7
          ? m.parq_answers
          : [false, false, false, false, false, false, false],
    };
  }

  function flattenJoinedMember(row) {
    const { members, ...rest } = row;
    return {
      ...rest,
      member_code: members?.member_code,
      first_name: members?.first_name,
      last_name: members?.last_name,
      mobile: members?.mobile,
    };
  }

  async function getNextMemberCode() {
    const { data } = await supabase
      .from('members')
      .select('member_code')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data?.member_code) return '01-001089';
    const parts = String(data.member_code).split('-');
    const num = parseInt(parts[1] || '1088', 10);
    const next = Number.isNaN(num) ? 1089 : num + 1;
    return `${parts[0] || '01'}-${String(next).padStart(6, '0')}`;
  }

  async function getNextContractNo() {
    const { data } = await supabase
      .from('memberships')
      .select('contract_no')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data?.contract_no) return '0923';
    const num = parseInt(String(data.contract_no), 10);
    return String(Number.isNaN(num) ? 923 : num + 1).padStart(4, '0');
  }

  async function getNextPtAgreementNo() {
    const { data } = await supabase
      .from('pt_agreements')
      .select('agreement_no')
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data?.agreement_no) return '0669';
    const num = parseInt(String(data.agreement_no), 10);
    return String(Number.isNaN(num) ? 669 : num + 1).padStart(4, '0');
  }

  // ── Health ─────────────────────────────────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: 'supabase', url: supabaseUrl });
  });

  // ── Next auto-generated codes ──────────────────────────────────────────────
  app.get('/api/next-codes', async (_req, res) => {
    try {
      const [memberCode, contractNo, ptAgreementNo] = await Promise.all([
        getNextMemberCode(),
        getNextContractNo(),
        getNextPtAgreementNo(),
      ]);
      res.json({ memberCode, contractNo, ptAgreementNo });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ── Dashboard summary ──────────────────────────────────────────────────────
  app.get('/api/dashboard', async (_req, res) => {
    try {
      const [
        totalMembersRes,
        activeMsRes,
        allPassesRes,
        allPtRes,
        pendingMsRes,
        pendingAmRes,
        pendingPtRes,
        recentMsRes,
        recentAmRes,
        recentPtRes,
      ] = await Promise.all([
        supabase.from('members').select('id', { count: 'exact', head: true }),
        supabase.from('memberships').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase
          .from('memberships')
          .select('pass_sessions_used, pass_sessions_total')
          .not('pass_sessions_total', 'is', null),
        supabase.from('pt_agreements').select('sessions_used, sessions_total'),
        supabase
          .from('memberships')
          .select('id', { count: 'exact', head: true })
          .eq('approval_status', 'pending_approval'),
        supabase
          .from('amendments')
          .select('id', { count: 'exact', head: true })
          .eq('approval_status', 'pending_approval'),
        supabase
          .from('pt_agreements')
          .select('id', { count: 'exact', head: true })
          .eq('approval_status', 'pending_approval'),
        supabase
          .from('memberships')
          .select('*, members(member_code, first_name, last_name, mobile)')
          .order('id', { ascending: false })
          .limit(5),
        supabase
          .from('amendments')
          .select('*, members(member_code, first_name, last_name)')
          .order('id', { ascending: false })
          .limit(5),
        supabase
          .from('pt_agreements')
          .select('*, members(member_code, first_name, last_name)')
          .order('id', { ascending: false })
          .limit(5),
      ]);

      const activePasses = (allPassesRes.data || []).filter(
        (r) => (r.pass_sessions_used || 0) < (r.pass_sessions_total || 0)
      ).length;
      const activePt = (allPtRes.data || []).filter(
        (r) => (r.sessions_used || 0) < (r.sessions_total || 0)
      ).length;

      res.json({
        stats: {
          totalMembers: totalMembersRes.count || 0,
          activeMemberships: activeMsRes.count || 0,
          activePasses,
          activePt,
          pendingApprovals:
            (pendingMsRes.count || 0) + (pendingAmRes.count || 0) + (pendingPtRes.count || 0),
        },
        recentMemberships: (recentMsRes.data || []).map(flattenJoinedMember),
        recentAmendments: (recentAmRes.data || []).map(flattenJoinedMember),
        recentPt: (recentPtRes.data || []).map(flattenJoinedMember),
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ── Approvals Queue ────────────────────────────────────────────────────────
  app.get('/api/approvals', async (_req, res) => {
    try {
      const [msRes, amRes, ptRes] = await Promise.all([
        supabase
          .from('memberships')
          .select('*, members(member_code, first_name, last_name, mobile)')
          .order('id', { ascending: false }),
        supabase
          .from('amendments')
          .select('*, members(member_code, first_name, last_name, mobile)')
          .order('id', { ascending: false }),
        supabase
          .from('pt_agreements')
          .select('*, members(member_code, first_name, last_name, mobile)')
          .order('id', { ascending: false }),
      ]);

      const sortPendingFirst = (arr) =>
        arr.sort((a, b) => {
          const ap = a.approval_status === 'pending_approval' ? 0 : 1;
          const bp = b.approval_status === 'pending_approval' ? 0 : 1;
          return ap - bp || b.id - a.id;
        });

      res.json({
        memberships: sortPendingFirst((msRes.data || []).map(flattenJoinedMember)),
        amendments: sortPendingFirst((amRes.data || []).map(flattenJoinedMember)),
        ptAgreements: sortPendingFirst((ptRes.data || []).map(flattenJoinedMember)),
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/approvals/:type/:id/approve', async (req, res) => {
    const { type, id } = req.params;
    const { manager_name, manager_signature } = req.body || {};
    const now = new Date().toISOString();

    const tableMap = {
      membership: 'memberships',
      amendment: 'amendments',
      pt: 'pt_agreements',
    };
    const table = tableMap[type];
    if (!table) return res.status(400).json({ error: 'Invalid approval type' });

    const patch = {
      approval_status: 'approved',
      approved_by: manager_name || 'Fitness Manager',
      approved_at: now,
    };
    if (manager_signature) patch.manager_signature = manager_signature;
    if (table !== 'amendments' && manager_name) patch.manager_name = manager_name;

    const { error } = await supabase.from(table).update(patch).eq('id', Number(id));
    if (must(res, error)) return;
    res.json({ approved: true, approved_at: now });
  });

  // ── Members list & search ──────────────────────────────────────────────────
  app.get('/api/members', async (req, res) => {
    try {
      const q = (req.query.q || '').toString().trim();
      let query = supabase
        .from('members')
        .select('*, memberships(*), pt_agreements(id), amendments(id)')
        .order('id', { ascending: false });

      if (q) {
        const safe = q.replace(/[%_,()]/g, '');
        query = query.or(
          `member_code.ilike.%${safe}%,first_name.ilike.%${safe}%,last_name.ilike.%${safe}%,mobile.ilike.%${safe}%,national_id.ilike.%${safe}%`
        );
      }

      const { data, error } = await query;
      if (must(res, error)) return;

      const rows = (data || []).map((m) => {
        const { memberships = [], pt_agreements = [], amendments = [], ...base } = m;
        const sortedMs = [...memberships].sort((a, b) => b.id - a.id);
        const latest = sortedMs[0] || null;
        return {
          ...hydrateMember(base),
          latest_plan: latest?.plan_category || null,
          latest_end_date: latest?.end_date || null,
          latest_status: latest?.status || null,
          latest_approval_status: latest?.approval_status || null,
          latest_membership_id: latest?.id || null,
          latest_pass_total: latest?.pass_sessions_total || null,
          latest_pass_used: latest?.pass_sessions_used || 0,
          pt_count: pt_agreements.length,
          amendment_count: amendments.length,
        };
      });

      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ── Single Member Detail ───────────────────────────────────────────────────
  app.get('/api/members/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { data: member, error } = await supabase.from('members').select('*').eq('id', id).maybeSingle();
    if (must(res, error)) return;
    if (!member) return res.status(404).json({ error: 'Member not found' });

    const [msRes, amRes, ptRes] = await Promise.all([
      supabase.from('memberships').select('*').eq('member_id', id).order('id', { ascending: false }),
      supabase.from('amendments').select('*').eq('member_id', id).order('id', { ascending: false }),
      supabase.from('pt_agreements').select('*').eq('member_id', id).order('id', { ascending: false }),
    ]);

    res.json({
      ...hydrateMember(member),
      memberships: msRes.data || [],
      amendments: amRes.data || [],
      ptAgreements: (ptRes.data || []).map((p) => ({
        ...p,
        packages: Array.isArray(p.packages_json) ? p.packages_json : [],
      })),
    });
  });

  // ── Create Member + Initial Membership Application ─────────────────────────
  app.post('/api/members', async (req, res) => {
    const { member: m, membership: ms } = req.body;
    if (!m || !m.first_name || !m.last_name) {
      return res.status(400).json({ error: 'First name and last name are required' });
    }
    if (!ms || !ms.plan_category) {
      return res.status(400).json({ error: 'Membership plan category is required' });
    }

    try {
      const memberCode = (m.member_code || '').trim() || (await getNextMemberCode());
      const contractNo = (ms.contract_no || '').trim() || (await getNextContractNo());
      const approvalStatus = ms.approval_status || 'pending_approval';

      const { data: memberRow, error: mErr } = await supabase
        .from('members')
        .insert({
          member_code: memberCode,
          first_name: m.first_name.trim(),
          last_name: m.last_name.trim(),
          dob: m.dob || null,
          gender: m.gender || null,
          national_id: m.national_id || null,
          mobile: m.mobile || null,
          home_work_phone: m.home_work_phone || null,
          address: m.address || null,
          email: m.email || null,
          emergency_contact: m.emergency_contact || null,
          emergency_phone: m.emergency_phone || null,
          contact_prefs: m.contact_prefs || [],
          parq_answers: m.parq_answers || [false, false, false, false, false, false, false],
        })
        .select('id')
        .single();
      if (must(res, mErr)) return;

      const { data: msRow, error: msErr } = await supabase
        .from('memberships')
        .insert({
          contract_no: contractNo,
          member_id: memberRow.id,
          consultant: ms.consultant || null,
          reception_by: ms.reception_by || null,
          manager_name: ms.manager_name || null,
          plan_category: ms.plan_category,
          duration_months: ms.duration_months ? Number(ms.duration_months) : null,
          pass_sessions_total: ms.pass_sessions_total ? Number(ms.pass_sessions_total) : null,
          pass_sessions_used: 0,
          corporate_type: ms.corporate_type || null,
          corporate_name: ms.corporate_name || null,
          free_pt_hours: ms.free_pt_hours ? Number(ms.free_pt_hours) : null,
          prorated_fee: Number(ms.prorated_fee || 0),
          monthly_fee: Number(ms.monthly_fee || 0),
          lump_sum_fee: Number(ms.lump_sum_fee || 0),
          health_check_fee: Number(ms.health_check_fee || 0),
          subtotal: Number(ms.subtotal || 0),
          vat_amount: Number(ms.vat_amount || 0),
          total_contract_amount: Number(ms.total_contract_amount || 0),
          paid_on_contract_date: Number(ms.paid_on_contract_date || 0),
          installment_count: Number(ms.installment_count || 1),
          installment_note: ms.installment_note || null,
          start_date: ms.start_date || null,
          end_date: ms.end_date || null,
          first_billing_day: ms.first_billing_day ? Number(ms.first_billing_day) : null,
          payment_method: ms.payment_method || 'transfer',
          card_brand: ms.card_brand || null,
          cardholder_name: ms.cardholder_name || null,
          card_last4: ms.card_last4 ? String(ms.card_last4).slice(-4) : null,
          card_expiry: ms.card_expiry || null,
          status: 'active',
          approval_status: approvalStatus,
          member_signature: ms.member_signature || null,
          manager_signature: ms.manager_signature || null,
          signed_date: ms.signed_date || new Date().toISOString().slice(0, 10),
        })
        .select('id')
        .single();

      if (msErr) {
        await supabase.from('members').delete().eq('id', memberRow.id);
        return res.status(400).json({ error: msErr.message });
      }

      res.status(201).json({
        memberId: memberRow.id,
        membershipId: msRow.id,
        memberCode,
        contractNo,
        approvalStatus,
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  // ── Update Member Profile ──────────────────────────────────────────────────
  app.put('/api/members/:id', async (req, res) => {
    const m = req.body || {};
    const patch = {};
    if (m.first_name !== undefined) patch.first_name = String(m.first_name).trim();
    if (m.last_name !== undefined) patch.last_name = String(m.last_name).trim();
    if (m.dob !== undefined) patch.dob = m.dob || null;
    if (m.gender !== undefined) patch.gender = m.gender || null;
    if (m.national_id !== undefined) patch.national_id = m.national_id || null;
    if (m.mobile !== undefined) patch.mobile = m.mobile || null;
    if (m.home_work_phone !== undefined) patch.home_work_phone = m.home_work_phone || null;
    if (m.address !== undefined) patch.address = m.address || null;
    if (m.email !== undefined) patch.email = m.email || null;
    if (m.emergency_contact !== undefined) patch.emergency_contact = m.emergency_contact || null;
    if (m.emergency_phone !== undefined) patch.emergency_phone = m.emergency_phone || null;
    if (m.parq_answers !== undefined) patch.parq_answers = m.parq_answers;

    const { error } = await supabase.from('members').update(patch).eq('id', Number(req.params.id));
    if (must(res, error)) return;
    res.json({ updated: true });
  });

  // ── Update Membership ──────────────────────────────────────────────────────
  app.put('/api/memberships/:id', async (req, res) => {
    const ms = req.body || {};
    const patch = {};
    const fields = [
      'plan_category',
      'corporate_type',
      'corporate_name',
      'payment_method',
      'installment_note',
      'start_date',
      'end_date',
      'consultant',
      'reception_by',
      'manager_name',
    ];
    for (const f of fields) {
      if (ms[f] !== undefined) patch[f] = ms[f] || null;
    }
    if (ms.duration_months !== undefined)
      patch.duration_months = ms.duration_months ? Number(ms.duration_months) : null;
    if (ms.pass_sessions_total !== undefined)
      patch.pass_sessions_total = ms.pass_sessions_total ? Number(ms.pass_sessions_total) : null;
    if (ms.subtotal !== undefined) patch.subtotal = Number(ms.subtotal);
    if (ms.vat_amount !== undefined) patch.vat_amount = Number(ms.vat_amount);
    if (ms.total_contract_amount !== undefined)
      patch.total_contract_amount = Number(ms.total_contract_amount);
    if (ms.paid_on_contract_date !== undefined)
      patch.paid_on_contract_date = Number(ms.paid_on_contract_date);
    if (ms.installment_count !== undefined) patch.installment_count = Number(ms.installment_count);

    const { error } = await supabase
      .from('memberships')
      .update(patch)
      .eq('id', Number(req.params.id));
    if (must(res, error)) return;
    res.json({ updated: true });
  });

  // ── Delete Member ──────────────────────────────────────────────────────────
  app.delete('/api/members/:id', async (req, res) => {
    const { error } = await supabase.from('members').delete().eq('id', Number(req.params.id));
    if (must(res, error)) return;
    res.json({ deleted: true });
  });

  // ── Single Membership (for print/PDF) ──────────────────────────────────────
  app.get('/api/memberships/:id', async (req, res) => {
    const { data: ms, error } = await supabase
      .from('memberships')
      .select('*')
      .eq('id', Number(req.params.id))
      .maybeSingle();
    if (must(res, error)) return;
    if (!ms) return res.status(404).json({ error: 'Membership not found' });

    const { data: member } = await supabase
      .from('members')
      .select('*')
      .eq('id', ms.member_id)
      .maybeSingle();
    res.json({ membership: ms, member: hydrateMember(member) });
  });

  // ── Use a Class Pass / Full Access Pass visit ──────────────────────────────
  app.patch('/api/memberships/:id/use-pass', async (req, res) => {
    const id = Number(req.params.id);
    const { data: ms, error } = await supabase
      .from('memberships')
      .select('pass_sessions_used, pass_sessions_total')
      .eq('id', id)
      .maybeSingle();
    if (must(res, error)) return;
    if (!ms || !ms.pass_sessions_total) {
      return res.status(400).json({ error: 'Not a session-based pass' });
    }
    const delta = Number(req.body?.delta ?? 1);
    const nextUsed = Math.max(0, Math.min(ms.pass_sessions_total, (ms.pass_sessions_used || 0) + delta));
    const nextStatus = nextUsed >= ms.pass_sessions_total ? 'expired' : 'active';
    const { error: uErr } = await supabase
      .from('memberships')
      .update({ pass_sessions_used: nextUsed, status: nextStatus })
      .eq('id', id);
    if (must(res, uErr)) return;
    res.json({ pass_sessions_used: nextUsed, pass_sessions_total: ms.pass_sessions_total, status: nextStatus });
  });

  // ── Amendments ─────────────────────────────────────────────────────────────
  app.get('/api/amendments', async (_req, res) => {
    const { data, error } = await supabase
      .from('amendments')
      .select('*, members(member_code, first_name, last_name, mobile)')
      .order('id', { ascending: false });
    if (must(res, error)) return;
    res.json((data || []).map(flattenJoinedMember));
  });

  app.get('/api/amendments/:id', async (req, res) => {
    const { data: amendment, error } = await supabase
      .from('amendments')
      .select('*')
      .eq('id', Number(req.params.id))
      .maybeSingle();
    if (must(res, error)) return;
    if (!amendment) return res.status(404).json({ error: 'Amendment not found' });

    const [mRes, msRes] = await Promise.all([
      supabase.from('members').select('*').eq('id', amendment.member_id).maybeSingle(),
      amendment.membership_id
        ? supabase.from('memberships').select('*').eq('id', amendment.membership_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    res.json({ amendment, member: hydrateMember(mRes.data), membership: msRes.data });
  });

  app.post('/api/amendments', async (req, res) => {
    const a = req.body;
    if (!a.member_id || !a.amendment_type) {
      return res.status(400).json({ error: 'member_id and amendment_type are required' });
    }
    const approvalStatus = a.approval_status || 'pending_approval';

    const { data: inserted, error } = await supabase
      .from('amendments')
      .insert({
        member_id: Number(a.member_id),
        membership_id: a.membership_id ? Number(a.membership_id) : null,
        amendment_type: a.amendment_type,
        other_label: a.other_label || null,
        effective_date: a.effective_date || null,
        new_plan_category: a.new_plan_category || null,
        new_duration_months: a.new_duration_months ? Number(a.new_duration_months) : null,
        freeze_days: a.freeze_days ? Number(a.freeze_days) : null,
        freeze_start_date: a.freeze_start_date || null,
        freeze_end_date: a.freeze_end_date || null,
        previous_end_date: a.previous_end_date || null,
        new_end_date: a.new_end_date || null,
        fee_before_vat: Number(a.fee_before_vat || 0),
        vat_amount: Number(a.vat_amount || 0),
        total_amount: Number(a.total_amount || 0),
        installment_count: Number(a.installment_count || 1),
        installment_note: a.installment_note || null,
        paid_date: a.paid_date || null,
        details: a.details || null,
        processed_by: a.processed_by || null,
        approval_status: approvalStatus,
        member_signature: a.member_signature || null,
        manager_signature: a.manager_signature || null,
        signed_date: a.signed_date || new Date().toISOString().slice(0, 10),
      })
      .select('id')
      .single();
    if (must(res, error)) return;

    // Sync linked membership status / dates
    if (a.membership_id) {
      const msId = Number(a.membership_id);
      if (a.amendment_type === 'freeze' && a.new_end_date) {
        await supabase
          .from('memberships')
          .update({ end_date: a.new_end_date, status: 'frozen' })
          .eq('id', msId);
      } else if (a.amendment_type === 'recommit') {
        const patch = { status: 'active' };
        if (a.effective_date) patch.start_date = a.effective_date;
        if (a.new_end_date) patch.end_date = a.new_end_date;
        if (a.new_plan_category) patch.plan_category = a.new_plan_category;
        if (a.new_duration_months) patch.duration_months = Number(a.new_duration_months);
        await supabase.from('memberships').update(patch).eq('id', msId);
      } else if (a.amendment_type === 'upgrade') {
        const patch = {};
        if (a.new_plan_category) patch.plan_category = a.new_plan_category;
        if (a.new_duration_months) patch.duration_months = Number(a.new_duration_months);
        if (a.new_end_date) patch.end_date = a.new_end_date;
        if (Object.keys(patch).length > 0) {
          await supabase.from('memberships').update(patch).eq('id', msId);
        }
      }
    }

    res.status(201).json({ id: inserted.id, approvalStatus });
  });

  app.put('/api/amendments/:id', async (req, res) => {
    const a = req.body || {};
    const patch = {};
    for (const f of ['other_label', 'effective_date', 'freeze_start_date', 'freeze_end_date', 'new_end_date', 'details', 'processed_by']) {
      if (a[f] !== undefined) patch[f] = a[f] || null;
    }
    if (a.freeze_days !== undefined) patch.freeze_days = a.freeze_days ? Number(a.freeze_days) : null;
    if (a.fee_before_vat !== undefined) patch.fee_before_vat = Number(a.fee_before_vat);
    if (a.vat_amount !== undefined) patch.vat_amount = Number(a.vat_amount);
    if (a.total_amount !== undefined) patch.total_amount = Number(a.total_amount);

    const { error } = await supabase.from('amendments').update(patch).eq('id', Number(req.params.id));
    if (must(res, error)) return;
    res.json({ updated: true });
  });

  // ── Personal Training Agreements ───────────────────────────────────────────
  app.get('/api/pt-agreements', async (_req, res) => {
    const { data, error } = await supabase
      .from('pt_agreements')
      .select('*, members(member_code, first_name, last_name, mobile)')
      .order('id', { ascending: false });
    if (must(res, error)) return;
    res.json((data || []).map(flattenJoinedMember));
  });

  app.get('/api/pt-agreements/:id', async (req, res) => {
    const { data: pt, error } = await supabase
      .from('pt_agreements')
      .select('*')
      .eq('id', Number(req.params.id))
      .maybeSingle();
    if (must(res, error)) return;
    if (!pt) return res.status(404).json({ error: 'PT Agreement not found' });

    const { data: member } = await supabase
      .from('members')
      .select('*')
      .eq('id', pt.member_id)
      .maybeSingle();
    res.json({
      ptAgreement: {
        ...pt,
        packages: Array.isArray(pt.packages_json) ? pt.packages_json : [],
      },
      member: hydrateMember(member),
    });
  });

  app.post('/api/pt-agreements', async (req, res) => {
    const p = req.body;
    if ((!p.member_id && !p.new_member) || !p.package_name || !p.sessions_total) {
      return res
        .status(400)
        .json({ error: 'member_id (or new_member), package_name, and sessions_total are required' });
    }

    try {
      const agreementNo = (p.agreement_no || '').trim() || (await getNextPtAgreementNo());
      const approvalStatus = p.approval_status || 'pending_approval';

      let memberId = p.member_id ? Number(p.member_id) : null;
      let createdMemberCode = null;
      let createdMembershipId = null;
      let createdContractNo = null;

      if (!memberId && p.new_member) {
        const nm = p.new_member;
        if (!nm.first_name || !nm.last_name) {
          return res.status(400).json({ error: 'First and last name are required' });
        }
        createdMemberCode = (nm.member_code || '').trim() || (await getNextMemberCode());
        const { data: mRow, error: mErr } = await supabase
          .from('members')
          .insert({
            member_code: createdMemberCode,
            first_name: nm.first_name.trim(),
            last_name: nm.last_name.trim(),
            dob: nm.dob || null,
            gender: nm.gender || null,
            national_id: nm.national_id || null,
            mobile: nm.mobile || null,
            address: nm.address || null,
            email: nm.email || null,
            contact_prefs: ['mobile'],
            parq_answers: [false, false, false, false, false, false, false],
          })
          .select('id')
          .single();
        if (must(res, mErr)) return;
        memberId = mRow.id;

        const freeMonths = Number(p.free_membership_months || 0);
        if (freeMonths > 0) {
          createdContractNo = await getNextContractNo();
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

          const { data: msRow } = await supabase
            .from('memberships')
            .insert({
              contract_no: createdContractNo,
              member_id: memberId,
              consultant: p.consultant || null,
              reception_by: p.reception_by || null,
              manager_name: p.manager_name || null,
              plan_category: 'free_pt_member',
              duration_months: freeMonths,
              free_pt_hours: Number(p.sessions_total),
              installment_count: 1,
              installment_note: `ฟรีสมาชิก Gym Unlimited ${freeMonths} เดือน จากการซื้อ PT ครั้งแรก ${p.sessions_total} ชม. (0 บาท)`,
              start_date: startIso,
              end_date: endIso,
              payment_method: 'transfer',
              status: 'active',
              approval_status: approvalStatus,
              member_signature: p.member_signature || null,
              manager_signature: p.manager_signature || null,
              signed_date: p.signed_date || startIso,
            })
            .select('id')
            .single();
          createdMembershipId = msRow?.id || null;
        }
      }

      const { data: ptRow, error: ptErr } = await supabase
        .from('pt_agreements')
        .insert({
          agreement_no: agreementNo,
          member_id: memberId,
          coach_tier: p.coach_tier || 'personal_trainer',
          trainer1_name: p.trainer1_name || null,
          trainer1_grading: p.trainer1_grading || null,
          trainer2_name: p.trainer2_name || null,
          trainer2_grading: p.trainer2_grading || null,
          package_group: p.package_group || 'custom',
          package_name: p.package_name,
          packages_json: Array.isArray(p.packages) ? p.packages : [],
          sessions_total: Number(p.sessions_total),
          sessions_used: 0,
          duration_days: Number(p.duration_days || 30),
          purchase_date: p.purchase_date || null,
          expiry_date: p.expiry_date || null,
          price_before_vat: Number(p.price_before_vat || 0),
          vat_amount: Number(p.vat_amount || 0),
          total_price: Number(p.total_price || 0),
          installment_count: Number(p.installment_count || 1),
          installment_note: p.installment_note || null,
          promo_note: p.promo_note || null,
          payment_status: p.payment_status || 'paid',
          payment_date: p.payment_date || null,
          consultant: p.consultant || null,
          reception_by: p.reception_by || null,
          manager_name: p.manager_name || null,
          approval_status: approvalStatus,
          member_signature: p.member_signature || null,
          manager_signature: p.manager_signature || null,
          signed_date: p.signed_date || new Date().toISOString().slice(0, 10),
        })
        .select('id')
        .single();
      if (must(res, ptErr)) return;

      res.status(201).json({
        id: ptRow.id,
        agreementNo,
        approvalStatus,
        memberCode: createdMemberCode,
        membershipId: createdMembershipId,
        contractNo: createdContractNo,
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.put('/api/pt-agreements/:id', async (req, res) => {
    const p = req.body || {};
    const patch = {};
    for (const f of [
      'coach_tier',
      'trainer1_name',
      'trainer1_grading',
      'package_name',
      'purchase_date',
      'expiry_date',
      'installment_note',
      'promo_note',
    ]) {
      if (p[f] !== undefined) patch[f] = p[f] || null;
    }
    for (const n of ['sessions_total', 'duration_days', 'price_before_vat', 'vat_amount', 'total_price', 'installment_count']) {
      if (p[n] !== undefined) patch[n] = Number(p[n]);
    }

    const { error } = await supabase
      .from('pt_agreements')
      .update(patch)
      .eq('id', Number(req.params.id));
    if (must(res, error)) return;
    res.json({ updated: true });
  });

  app.patch('/api/pt-agreements/:id/use-session', async (req, res) => {
    const id = Number(req.params.id);
    const { data: pt, error } = await supabase
      .from('pt_agreements')
      .select('sessions_used, sessions_total')
      .eq('id', id)
      .maybeSingle();
    if (must(res, error)) return;
    if (!pt) return res.status(404).json({ error: 'PT Agreement not found' });
    const delta = Number(req.body?.delta ?? 1);
    const nextUsed = Math.max(0, Math.min(pt.sessions_total, (pt.sessions_used || 0) + delta));
    const { error: uErr } = await supabase
      .from('pt_agreements')
      .update({ sessions_used: nextUsed })
      .eq('id', id);
    if (must(res, uErr)) return;
    res.json({ sessions_used: nextUsed, sessions_total: pt.sessions_total });
  });
}
