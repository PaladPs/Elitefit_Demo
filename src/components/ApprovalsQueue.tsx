import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { Amendment, Membership, PtAgreement, UserRole } from '../types';
import {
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

  // Modal state for Manager Edit + Approve
  const [review, setReview] = useState<ReviewItem | null>(null);
  const [editSubtotal, setEditSubtotal] = useState('');
  const [editPaid, setEditPaid] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editPromoNote, setEditPromoNote] = useState('');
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

  const openReview = (entry: ReviewItem) => {
    setReview(entry);
    setManagerSig(entry.item.manager_signature || '');
    if (entry.kind === 'membership') {
      setEditSubtotal(String(entry.item.subtotal || 0));
      setEditPaid(String(entry.item.paid_on_contract_date || 0));
      setEditStartDate(entry.item.start_date || '');
      setEditEndDate(entry.item.end_date || '');
      setEditNote(entry.item.installment_note || '');
      setEditPromoNote('');
      setManagerName(entry.item.manager_name || 'Fitness Manager');
    } else if (entry.kind === 'amendment') {
      setEditSubtotal(String(entry.item.fee_before_vat || 0));
      setEditPaid(String(entry.item.total_amount || 0));
      setEditStartDate(entry.item.effective_date || entry.item.freeze_start_date || '');
      setEditEndDate(entry.item.new_end_date || '');
      setEditNote(entry.item.details || '');
      setEditPromoNote('');
      setManagerName(entry.item.approved_by || 'Fitness Manager');
    } else {
      setEditSubtotal(String(entry.item.price_before_vat || 0));
      setEditPaid(String(entry.item.total_price || 0));
      setEditStartDate(entry.item.purchase_date || '');
      setEditEndDate(entry.item.expiry_date || '');
      setEditNote(entry.item.installment_note || '');
      setEditPromoNote(entry.item.promo_note || '');
      setManagerName(entry.item.manager_name || 'Fitness Manager');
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

      if (approve) {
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
            เอกสารที่ลูกค้าและแอดมินลงนามแล้วจะรอผู้จัดการฟิตเนสตรวจสอบ แก้ไข (หากมีข้อผิดพลาด) และอนุมัติขั้นสุดท้าย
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
            <strong>คุณกำลังใช้งานในสิทธิ์ Staff/Admin:</strong> เฉพาะผู้ใช้สิทธิ์ <strong>Manager</strong> เท่านั้นที่สามารถแก้ไขและกดอนุมัติเอกสารได้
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

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPrint(entry.kind, entry.item.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      ดู PDF
                    </button>
                    {role === 'manager' && (
                      <button
                        type="button"
                        onClick={() => openReview(entry)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EF5B2B] hover:bg-[#D94B1F] text-white text-xs font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {isPending ? 'ตรวจสอบ / แก้ไข / อนุมัติ' : 'แก้ไขข้อมูล'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manager Review, Edit & Approve Modal */}
      {review && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg text-slate-900">
                  Manager Review & Edit — {review.item.first_name} {review.item.last_name}
                </h2>
                <p className="text-xs text-slate-500">
                  ตรวจสอบและแก้ไขยอดเงิน/วันที่/รายละเอียดได้ทันทีก่อนกดอนุมัติขั้นสุดท้าย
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

            <div className="p-6 space-y-4">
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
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
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    ชำระจริงวันทำสัญญา (บาท)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editPaid}
                    onChange={(e) => setEditPaid(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                  />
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}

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

              <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveAndApprove(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  บันทึกเฉพาะการแก้ไข (ยังไม่ Approve)
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveAndApprove(true)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting ? 'กำลังบันทึก...' : 'บันทึกและอนุมัติขั้นสุดท้าย (Approve)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
