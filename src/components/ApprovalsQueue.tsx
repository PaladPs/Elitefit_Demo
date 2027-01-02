import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  Printer,
  Save,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { Amendment, Member, Membership, PtAgreement, UserRole } from '../types';
import {
  PARQ_QUESTIONS,
  amendmentLabel,
  calcVat,
  formatBaht,
  formatThaiDate,
  planLabel,
} from '../types';
import { SignaturePad } from './SignaturePad';
import { ThaiDatePicker } from './ThaiDatePicker';

interface Props {
  role: UserRole;
  onSwitchToManager: () => void;
  onPrint: (type: 'membership' | 'amendment' | 'pt', id: number) => void;
  onUpdated: () => void;
}

type ReviewItem =
  | { kind: 'membership'; item: Membership }
  | { kind: 'amendment'; item: Amendment }
  | { kind: 'pt'; item: PtAgreement };

export const ApprovalsQueue: React.FC<Props> = ({
  role,
  onSwitchToManager,
  onPrint,
  onUpdated,
}) => {
  const [data, setData] = useState<{
    memberships: Membership[];
    amendments: Amendment[];
    ptAgreements: PtAgreement[];
  }>({ memberships: [], amendments: [], ptAgreements: [] });
  const [filter, setFilter] = useState<'pending' | 'approved'>('pending');
  const [loading, setLoading] = useState(true);

  // Full document detail loaded when opening modal
  const [review, setReview] = useState<ReviewItem | null>(null);
  const [fullMember, setFullMember] = useState<Member | null>(null);
  const [fullMembership, setFullMembership] = useState<Membership | null>(null);
  const [fullAmendment, setFullAmendment] = useState<Amendment | null>(null);
  const [fullPt, setFullPt] = useState<PtAgreement | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Editable fields (both Admin while pending, and Manager)
  const [editSubtotal, setEditSubtotal] = useState('');
  const [editPaid, setEditPaid] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editPromoNote, setEditPromoNote] = useState('');
  const [editConsultant, setEditConsultant] = useState('');
  const [editReception, setEditReception] = useState('');
  const [managerName, setManagerName] = useState('Fitness Manager');
  const [managerSig, setManagerSig] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .getApprovals()
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const allItems: ReviewItem[] = [
    ...data.memberships.map((item) => ({ kind: 'membership' as const, item })),
    ...data.amendments.map((item) => ({ kind: 'amendment' as const, item })),
    ...data.ptAgreements.map((item) => ({ kind: 'pt' as const, item })),
  ];

  const pendingItems = allItems.filter((x) => x.item.approval_status === 'pending_approval');
  const approvedItems = allItems.filter((x) => x.item.approval_status !== 'pending_approval');
  const shown = filter === 'pending' ? pendingItems : approvedItems;

  const openReview = async (entry: ReviewItem) => {
    setReview(entry);
    setFullMember(null);
    setFullMembership(null);
    setFullAmendment(null);
    setFullPt(null);
    setManagerSig(entry.item.manager_signature || '');
    setLoadingDetail(true);

    try {
      if (entry.kind === 'membership') {
        const res = await api.getMembershipForPrint(entry.item.id);
        setFullMember(res.member);
        setFullMembership(res.membership);
        setEditSubtotal(String(res.membership.subtotal || 0));
        setEditPaid(String(res.membership.paid_on_contract_date || 0));
        setEditStartDate(res.membership.start_date || '');
        setEditEndDate(res.membership.end_date || '');
        setEditNote(res.membership.installment_note || '');
        setEditPromoNote('');
        setEditConsultant(res.membership.consultant || '');
        setEditReception(res.membership.reception_by || '');
        setManagerName(res.membership.manager_name || 'Fitness Manager');
      } else if (entry.kind === 'amendment') {
        const res = await api.getAmendmentForPrint(entry.item.id);
        setFullMember(res.member);
        setFullAmendment(res.amendment);
        setFullMembership(res.membership);
        setEditSubtotal(String(res.amendment.fee_before_vat || 0));
        setEditPaid(String(res.amendment.total_amount || 0));
        setEditStartDate(res.amendment.effective_date || res.amendment.freeze_start_date || '');
        setEditEndDate(res.amendment.new_end_date || '');
        setEditNote(res.amendment.details || '');
        setEditPromoNote('');
        setEditConsultant(res.amendment.processed_by || '');
        setEditReception('');
        setManagerName(res.amendment.approved_by || 'Fitness Manager');
      } else {
        const res = await api.getPtForPrint(entry.item.id);
        setFullMember(res.member);
        setFullPt(res.ptAgreement);
        setEditSubtotal(String(res.ptAgreement.price_before_vat || 0));
        setEditPaid(String(res.ptAgreement.total_price || 0));
        setEditStartDate(res.ptAgreement.purchase_date || '');
        setEditEndDate(res.ptAgreement.expiry_date || '');
        setEditNote(res.ptAgreement.installment_note || '');
        setEditPromoNote(res.ptAgreement.promo_note || '');
        setEditConsultant(res.ptAgreement.consultant || '');
        setEditReception(res.ptAgreement.reception_by || '');
        setManagerName(res.ptAgreement.manager_name || 'Fitness Manager');
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSaveAndApprove = async (approve: boolean) => {
    if (!review) return;
    setSubmitting(true);
    try {
      const sub = parseFloat(editSubtotal) || 0;
      const { vat, total } = calcVat(sub);

      if (review.kind === 'membership') {
        await api.updateMembership(review.item.id, {
          subtotal: sub,
          vat_amount: vat,
          total_contract_amount: total,
          paid_on_contract_date: parseFloat(editPaid) || 0,
          start_date: editStartDate || null,
          end_date: editEndDate || null,
          installment_note: editNote,
          consultant: editConsultant,
          reception_by: editReception,
          manager_name: managerName,
        });
      } else if (review.kind === 'amendment') {
        await api.updateAmendment(review.item.id, {
          fee_before_vat: sub,
          vat_amount: vat,
          total_amount: total,
          effective_date: editStartDate || null,
          new_end_date: editEndDate || null,
          details: editNote,
          processed_by: editConsultant,
        });
      } else {
        await api.updatePtAgreement(review.item.id, {
          price_before_vat: sub,
          vat_amount: vat,
          total_price: total,
          purchase_date: editStartDate || null,
          expiry_date: editEndDate || null,
          installment_note: editNote,
          promo_note: editPromoNote,
        });
      }

      if (approve && role === 'manager') {
        await api.approveRecord(review.kind, review.item.id, {
          manager_name: managerName,
          manager_signature: managerSig || null,
        });
      }

      setReview(null);
      load();
      onUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  const previewSub = parseFloat(editSubtotal) || 0;
  const previewVat = calcVat(previewSub);

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            รายการรออนุมัติผู้จัดการฟิตเนส / Manager Final Approval
          </h1>
          <p className="text-sm text-slate-500">
            Admin สามารถแก้ไขเอกสารที่ยังรออนุมัติได้ • Manager ตรวจสอบข้อมูลทั้งหมดและกดอนุมัติ • เอกสารที่รออนุมัติจะยังพิมพ์ PDF ไม่ได้
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              filter === 'pending'
                ? 'bg-amber-500 border-amber-500 text-white'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            ⏳ Pending Final Approval ({pendingItems.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('approved')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              filter === 'approved'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            ✓ Approved ({approvedItems.length})
          </button>
        </div>
      </div>

      {role !== 'manager' && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-amber-900">
            <strong>โหมด Admin:</strong> คุณสามารถเข้าไป <strong>แก้ไขเอกสารที่ยังรออนุมัติ</strong> ของตัวเองได้ แต่การกด <strong>Approve</strong> ต้องทำโดย <strong>Manager</strong> เท่านั้น
          </div>
          <button
            type="button"
            onClick={onSwitchToManager}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            สลับเป็นโหมด Manager (Demo)
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-400 text-sm">กำลังโหลดข้อมูล...</div>
        ) : shown.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            {filter === 'pending'
              ? 'ไม่มีรายการรออนุมัติ — อนุมัติครบทุกรายการแล้ว!'
              : 'ยังไม่มีรายการที่อนุมัติแล้ว'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {shown.map((entry) => {
              const isPending = entry.item.approval_status === 'pending_approval';
              const badgeType =
                entry.kind === 'membership'
                  ? { text: 'ใบสมัครสมาชิก', cls: 'bg-rose-50 text-[#EF5B2B]' }
                  : entry.kind === 'amendment'
                  ? { text: 'Amendment', cls: 'bg-sky-50 text-sky-700' }
                  : { text: 'Personal Training', cls: 'bg-indigo-50 text-indigo-700' };

              const summary =
                entry.kind === 'membership'
                  ? `${planLabel(entry.item.plan_category)} ${
                      entry.item.duration_months ? `(${entry.item.duration_months} เดือน)` : ''
                    } • ยอดรวม ${formatBaht(entry.item.total_contract_amount)} ฿`
                  : entry.kind === 'amendment'
                  ? `${amendmentLabel(entry.item.amendment_type, entry.item.other_label)} • ${formatBaht(
                      entry.item.total_amount
                    )} ฿`
                  : `${entry.item.package_name} (${entry.item.sessions_total} ครั้ง) • ${formatBaht(
                      entry.item.total_price
                    )} ฿`;

              return (
                <div
                  key={`${entry.kind}-${entry.item.id}`}
                  className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${badgeType.cls}`}>
                        {badgeType.text}
                      </span>
                      <span className="font-bold text-sm text-slate-900">
                        {entry.item.first_name} {entry.item.last_name}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        ({entry.item.member_code})
                      </span>
                      {isPending ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                          <Clock className="w-3 h-3" /> Pending final approval
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> Approved
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600">{summary}</div>
                    <div className="text-[11px] text-slate-400">
                      วันที่เอกสาร: {formatThaiDate(entry.item.signed_date)}
                      {entry.item.approved_by ? ` • อนุมัติโดย: ${entry.item.approved_by}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isPending ? (
                      <span
                        title="ต้องรอ Manager อนุมัติก่อนจึงจะพิมพ์ PDF ได้"
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-400 cursor-not-allowed"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        รออนุมัติ (ล็อก PDF)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPrint(entry.kind, entry.item.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        พิมพ์ PDF
                      </button>
                    )}

                    {/* Admin can edit while pending; Manager can review/edit/approve anytime */}
                    {(role === 'manager' || isPending) && (
                      <button
                        type="button"
                        onClick={() => openReview(entry)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EF5B2B] hover:bg-[#D94B1F] text-white text-xs font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {role === 'manager'
                          ? isPending
                            ? 'ตรวจสอบข้อมูลทั้งหมด / แก้ไข / อนุมัติ'
                            : 'ดูข้อมูล / แก้ไข'
                          : 'ดูข้อมูล / แก้ไขเอกสาร (Admin)'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Full Document Review, Edit & Approve Modal */}
      {review && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-rose-50 text-[#EF5B2B] text-[11px] font-bold uppercase">
                    {review.kind === 'membership'
                      ? 'ใบสมัครสมาชิก'
                      : review.kind === 'amendment'
                      ? 'Amendment'
                      : 'Personal Training'}
                  </span>
                  <h2 className="font-bold text-base sm:text-lg text-slate-900">
                    {review.item.first_name} {review.item.last_name} ({review.item.member_code})
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {role === 'manager'
                    ? 'แสดงข้อมูลเอกสารครบทั้งหมดเหมือนตอนสร้าง — ตรวจสอบ แก้ไข และเซ็นอนุมัติได้ทันที'
                    : 'โหมด Admin: แก้ไขข้อมูลเอกสารที่รออนุมัติได้ (การกด Approve ต้องทำโดย Manager)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReview(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingDetail ? (
              <div className="p-10 text-center text-slate-400 text-sm">กำลังโหลดรายละเอียดเอกสารทั้งหมด...</div>
            ) : (
              <div className="p-5 sm:p-6 space-y-5">
                {/* 1. Full Member Information Summary */}
                {fullMember && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase">
                      <User className="w-3.5 h-3.5 text-[#EF5B2B]" />
                      ข้อมูลสมาชิกทั้งหมด / Full Member Information
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs text-slate-700">
                      <div>
                        <span className="text-slate-400">รหัสสมาชิก:</span>{' '}
                        <strong className="font-mono text-[#EF5B2B]">{fullMember.member_code}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">ชื่อ-นามสกุล:</span>{' '}
                        <strong>
                          {fullMember.first_name} {fullMember.last_name}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">เพศ / วันเกิด:</span>{' '}
                        <strong>
                          {fullMember.gender || '-'} / {formatThaiDate(fullMember.dob)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">บัตร ปชช.:</span>{' '}
                        <strong className="font-mono">{fullMember.national_id || '-'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">มือถือ:</span>{' '}
                        <strong className="font-mono">{fullMember.mobile || '-'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">อีเมล:</span>{' '}
                        <strong>{fullMember.email || '-'}</strong>
                      </div>
                      <div className="sm:col-span-2 md:col-span-3">
                        <span className="text-slate-400">ที่อยู่:</span>{' '}
                        <strong>{fullMember.address || '-'}</strong>
                      </div>
                      {(fullMember.emergency_contact || fullMember.emergency_phone) && (
                        <div className="sm:col-span-2 md:col-span-3">
                          <span className="text-slate-400">ติดต่อฉุกเฉิน:</span>{' '}
                          <strong>
                            {fullMember.emergency_contact || '-'} ({fullMember.emergency_phone || '-'})
                          </strong>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 2. Full Document-Specific Details */}
                {review.kind === 'membership' && fullMembership && (
                  <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
                    <div className="font-bold text-[#EF5B2B]">
                      รายละเอียดสัญญาสมัครสมาชิก #{fullMembership.contract_no}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                      <div>
                        ประเภทสมาชิก: <strong>{planLabel(fullMembership.plan_category)}</strong>
                      </div>
                      <div>
                        ระยะเวลา / จำนวนครั้ง:{' '}
                        <strong>
                          {fullMembership.duration_months
                            ? `${fullMembership.duration_months} เดือน`
                            : fullMembership.pass_sessions_total
                            ? `${fullMembership.pass_sessions_total} ครั้ง`
                            : '-'}
                        </strong>
                      </div>
                      <div>
                        วิธีชำระเงิน: <strong className="uppercase">{fullMembership.payment_method}</strong>
                        {fullMembership.card_brand
                          ? ` (${fullMembership.card_brand} XXXX-${fullMembership.card_last4})`
                          : ''}
                      </div>
                      <div>
                        จำนวนงวดผ่อน: <strong>{fullMembership.installment_count || 1} งวด</strong>
                      </div>
                      {fullMembership.corporate_type && (
                        <div className="sm:col-span-2">
                          Corporate: <strong>{fullMembership.corporate_type}</strong>{' '}
                          {fullMembership.corporate_name ? `— ${fullMembership.corporate_name}` : ''}
                        </div>
                      )}
                    </div>

                    {/* PAR-Q Summary */}
                    {fullMember && (
                      <div className="pt-2 border-t border-slate-100">
                        <div className="font-semibold text-slate-600 mb-1">
                          ผลประเมินสุขภาพ PAR-Q (7 ข้อ):{' '}
                          {fullMember.parq_answers.some(Boolean) ? (
                            <span className="text-rose-600 font-bold">
                              มีข้อที่ตอบ "ใช่" ({fullMember.parq_answers.filter(Boolean).length} ข้อ)
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-bold">ปกติทั้งหมด (ตอบ "ไม่ใช่" 7/7 ข้อ)</span>
                          )}
                        </div>
                        {fullMember.parq_answers.some(Boolean) && (
                          <ul className="list-disc pl-5 text-[11px] text-rose-700 space-y-0.5">
                            {PARQ_QUESTIONS.map(
                              (q, idx) => fullMember.parq_answers[idx] && <li key={idx}>{q}</li>
                            )}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {review.kind === 'amendment' && fullAmendment && (
                  <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs text-slate-700">
                    <div className="font-bold text-[#EF5B2B]">
                      รายละเอียดแบบฟอร์ม Amendment — {amendmentLabel(fullAmendment.amendment_type, fullAmendment.other_label)}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {fullMembership && (
                        <div>
                          สัญญาเดิม: <strong>#{fullMembership.contract_no} ({planLabel(fullMembership.plan_category)})</strong>
                        </div>
                      )}
                      {fullAmendment.freeze_days && (
                        <div>
                          จำนวนวันหยุดพัก: <strong>{fullAmendment.freeze_days} วัน</strong>
                        </div>
                      )}
                      {fullAmendment.freeze_start_date && (
                        <div>
                          ช่วงพัก: <strong>{formatThaiDate(fullAmendment.freeze_start_date)} – {formatThaiDate(fullAmendment.freeze_end_date)}</strong>
                        </div>
                      )}
                      {fullAmendment.previous_end_date && (
                        <div>
                          วันหมดอายุเดิม: <strong>{formatThaiDate(fullAmendment.previous_end_date)}</strong>
                        </div>
                      )}
                      {fullAmendment.installment_note && (
                        <div className="sm:col-span-2 text-indigo-800 font-semibold">
                          การผ่อนชำระ: {fullAmendment.installment_note}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {review.kind === 'pt' && fullPt && (
                  <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs text-slate-700">
                    <div className="font-bold text-[#EF5B2B]">
                      รายละเอียดสัญญา Personal Training #{fullPt.agreement_no}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        ระดับโค้ช: <strong>{fullPt.coach_tier === 'master_coach' ? 'Master Coach' : 'Personal Trainer'}</strong>
                      </div>
                      <div>
                        ครูฝึก: <strong>{fullPt.trainer1_name || '-'} ({fullPt.trainer1_grading || '-'})</strong>
                      </div>
                      <div>
                        แพ็กเกจ: <strong>{fullPt.package_name}</strong>
                      </div>
                      <div>
                        จำนวนครั้ง / ระยะเวลา: <strong>{fullPt.sessions_total} ครั้ง / {fullPt.duration_days} วัน</strong>
                      </div>
                      <div>
                        สถานะชำระเงิน: <strong className="uppercase">{fullPt.payment_status}</strong>
                      </div>
                      <div>
                        การผ่อนชำระ: <strong>{fullPt.installment_count || 1} งวด</strong>
                      </div>
                    </div>
                    {fullPt.packages && fullPt.packages.length > 1 && (
                      <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                        <div className="font-bold text-slate-700">รายการแพ็กเกจย่อย:</div>
                        {fullPt.packages.map((p, i) => (
                          <div key={i} className="flex justify-between">
                            <span>• {p.name} ({p.sessions} ครั้ง / {p.days} วัน)</span>
                            <span className="font-mono font-semibold">{formatBaht(p.priceBeforeVat)} ฿</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Member Signature preview */}
                {review.item.member_signature && (
                  <div className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-4 bg-white">
                    <div className="text-xs font-semibold text-slate-600">
                      ลายเซ็นสมาชิกที่ลงนามแล้ว / Customer Signature
                    </div>
                    <img
                      src={review.item.member_signature}
                      alt="Member Signature"
                      className="h-14 object-contain border border-slate-100 rounded px-2"
                    />
                  </div>
                )}

                {/* 3. Editable Financial, Dates & Notes Section */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/30 p-4 space-y-4">
                  <div className="text-xs font-bold text-slate-800 uppercase">
                    แก้ไขยอดเงิน / วันที่ / หมายเหตุ (Editable Fields)
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        ยอดก่อน VAT (บาท)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={editSubtotal}
                        onChange={(e) => setEditSubtotal(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">VAT 7%</label>
                      <div className="px-3 py-2 rounded-xl bg-slate-100 text-sm font-mono">
                        {formatBaht(previewVat.vat)} ฿
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        ยอดรวมสุทธิ (รวม VAT)
                      </label>
                      <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-sm font-mono font-bold text-[#EF5B2B]">
                        {formatBaht(previewVat.total)} ฿
                      </div>
                    </div>
                  </div>

                  {review.kind === 'membership' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          ชำระจริงวันทำสัญญา (บาท)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={editPaid}
                          onChange={(e) => setEditPaid(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">ที่ปรึกษา</label>
                        <input
                          type="text"
                          value={editConsultant}
                          onChange={(e) => setEditConsultant(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">ผู้รับเรื่อง (Admin)</label>
                        <input
                          type="text"
                          value={editReception}
                          onChange={(e) => setEditReception(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        วันที่เริ่มต้น / Effective (พ.ศ.)
                      </label>
                      <ThaiDatePicker value={editStartDate} onChange={setEditStartDate} minYearBE={2567} maxYearBE={2576} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        วันหมดอายุ / New Expiry (พ.ศ.)
                      </label>
                      <ThaiDatePicker value={editEndDate} onChange={setEditEndDate} minYearBE={2567} maxYearBE={2576} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {review.kind === 'amendment'
                        ? 'รายละเอียด Amendment'
                        : 'หมายเหตุการแบ่งชำระ / Note'}
                    </label>
                    <textarea
                      rows={3}
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  {review.kind === 'pt' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        โน้ตโปรโมชั่น PT (Promo Note)
                      </label>
                      <input
                        type="text"
                        value={editPromoNote}
                        onChange={(e) => setEditPromoNote(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  )}
                </div>

                {/* 4. Manager Signature & Final Approval (Manager role ONLY) */}
                {role === 'manager' && (
                  <div className="pt-2 border-t border-slate-100 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        ชื่อผู้จัดการผู้อนุมัติ / Manager Name
                      </label>
                      <input
                        type="text"
                        value={managerName}
                        onChange={(e) => setManagerName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    <SignaturePad
                      label="ลายเซ็นผู้จัดการฟิตเนส / Fitness Manager Final Signature"
                      value={managerSig}
                      onChange={setManagerSig}
                    />
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSaveAndApprove(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    {role === 'manager' ? 'บันทึกเฉพาะการแก้ไข (ยังไม่ Approve)' : 'บันทึกการแก้ไข (Admin)'}
                  </button>
                  {role === 'manager' && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSaveAndApprove(true)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submitting ? 'กำลังบันทึก...' : 'บันทึกและอนุมัติขั้นสุดท้าย (Approve)'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
