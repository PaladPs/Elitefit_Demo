import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, Save } from 'lucide-react';
import { api } from '../api';
import type { Member, Membership, UserRole } from '../types';
import {
  FULL_ACCESS_PT_OPTIONS,
  GYM_MONTHLY_RATES,
  addDaysIso,
  addMonthsIso,
  calcVat,
  formatBaht,
  formatThaiDate,
  getMembershipInstallmentOptions,
  planLabel,
  todayIso,
} from '../types';
import { MemberPicker } from './MemberPicker';
import { SignaturePad } from './SignaturePad';
import { ThaiDatePicker } from './ThaiDatePicker';

interface Props {
  role: UserRole;
  preselectMemberId?: number | null;
  onSaved: (amendmentId: number) => void;
}

export const AmendmentForm: React.FC<Props> = ({ role, preselectMemberId, onSaved }) => {
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [selectedMembershipId, setSelectedMembershipId] = useState<number | null>(null);

  const [amendmentType, setAmendmentType] = useState<
    'recommit' | 'freeze' | 'upgrade' | 'change_plan' | 'payment_update' | 'other'
  >('recommit');
  const [otherLabel, setOtherLabel] = useState('');

  // Dates & Plan
  const [effectiveDate, setEffectiveDate] = useState(todayIso());
  const [newPlanCategory, setNewPlanCategory] = useState<
    'gym_only' | 'gym_unlimited' | 'full_access_plus_pt' | 'corporate'
  >('gym_unlimited');
  const [newDurationMonths, setNewDurationMonths] = useState<number>(3);
  const [fullAccessId, setFullAccessId] = useState<string>('3m');

  // Freeze: supports both Custom Days (e.g. 20 days) and Months (1/2/3 months)
  const [freezeMode, setFreezeMode] = useState<'days' | 'months'>('days');
  const [freezeDays, setFreezeDays] = useState<number>(20);
  const [freezeMonths, setFreezeMonths] = useState<number>(1);
  const [freezeStartDate, setFreezeStartDate] = useState(todayIso());
  const [freezeEndDate, setFreezeEndDate] = useState(addDaysIso(todayIso(), 20));
  const [previousEndDate, setPreviousEndDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');

  // Fees (auto-linked, still editable!)
  const [feeBeforeVat, setFeeBeforeVat] = useState<string>('');
  const [installmentCount, setInstallmentCount] = useState<number>(1);
  const [installmentNote, setInstallmentNote] = useState<string>('');
  const [paidDate, setPaidDate] = useState(todayIso());

  // Payment update fields
  const [cardBrand, setCardBrand] = useState('');
  const [cardholderName, setCardholderName] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [monthlyChargeAmount, setMonthlyChargeAmount] = useState('');

  // Details & Signatures
  const [details, setDetails] = useState('');
  const [processedBy, setProcessedBy] = useState('');
  const [memberSignature, setMemberSignature] = useState('');
  const [managerSignature, setManagerSignature] = useState('');
  const [signedDate, setSignedDate] = useState(todayIso());

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedRes, setSavedRes] = useState<{ id: number; approvalStatus: string } | null>(null);

  useEffect(() => {
    if (!selectedMember) return;
    api.getMemberDetail(selectedMember.id).then((d) => {
      setMemberships(d.memberships);
      if (d.memberships.length > 0) {
        const latest = d.memberships[0];
        setSelectedMembershipId(latest.id);
        setPreviousEndDate(latest.end_date || '');
      } else {
        setSelectedMembershipId(null);
        setPreviousEndDate('');
      }
    });
  }, [selectedMember]);

  // Auto-calculate dates, default labels, AND auto-link pricing (except Upgrade which is manual)
  useEffect(() => {
    if (amendmentType === 'freeze') {
      if (freezeMode === 'days') {
        const fEnd = addDaysIso(freezeStartDate, freezeDays);
        setFreezeEndDate(fEnd);
        if (previousEndDate) {
          setNewEndDate(addDaysIso(previousEndDate, freezeDays));
        }
        setOtherLabel(
          `Freeze Membership ${freezeDays} Days (${formatThaiDate(freezeStartDate, true)} - ${formatThaiDate(fEnd, true)})`
        );
      } else {
        const fEnd = addMonthsIso(freezeStartDate, freezeMonths);
        setFreezeEndDate(fEnd);
        if (previousEndDate) {
          setNewEndDate(addMonthsIso(previousEndDate, freezeMonths));
        }
        setOtherLabel(
          `Freeze Membership ${freezeMonths} Month (${formatThaiDate(freezeStartDate, true)} - ${formatThaiDate(fEnd, true)})`
        );
      }
      // Standard freeze fee: 200 Baht/month (even if freezing 20 days, customer pays 1 month fee; editable!)
      const monthsBilled = freezeMode === 'days' ? Math.max(1, Math.ceil(freezeDays / 30)) : freezeMonths;
      setFeeBeforeVat(String(200 * monthsBilled));
    } else if (amendmentType === 'recommit') {
      if (newPlanCategory === 'full_access_plus_pt') {
        const opt =
          FULL_ACCESS_PT_OPTIONS.find((o) => o.id === fullAccessId) || FULL_ACCESS_PT_OPTIONS[0];
        setFeeBeforeVat(String(opt.priceBeforeVat));
        if (opt.months) {
          setNewEndDate(addMonthsIso(effectiveDate, opt.months));
        }
        setOtherLabel(`Recommit Full Access Plus PT ${opt.label}`);
      } else if (newPlanCategory === 'gym_only' || newPlanCategory === 'gym_unlimited') {
        const rate = GYM_MONTHLY_RATES[newPlanCategory][newDurationMonths] || 0;
        setFeeBeforeVat(String(rate * newDurationMonths));
        setNewEndDate(addMonthsIso(effectiveDate, newDurationMonths));
        setOtherLabel(`Recommit ${planLabel(newPlanCategory)} ${newDurationMonths} Month(s)`);
      } else {
        setNewEndDate(addMonthsIso(effectiveDate, newDurationMonths));
        setOtherLabel(`Recommit Corporate ${newDurationMonths} Month(s)`);
      }
    } else if (amendmentType === 'upgrade') {
      // Upgrade requires staff to enter the custom difference amount manually
      setFeeBeforeVat('');
      setOtherLabel('');
    } else if (amendmentType === 'change_plan') {
      setOtherLabel('');
    }
  }, [
    amendmentType,
    freezeMode,
    freezeDays,
    freezeStartDate,
    freezeMonths,
    previousEndDate,
    effectiveDate,
    newPlanCategory,
    newDurationMonths,
    fullAccessId,
  ]);

  const feeNum = parseFloat(feeBeforeVat) || 0;
  const { vat: vatAmount, total: totalAmount } = calcVat(feeNum);

  const allowedInstallments =
    amendmentType === 'recommit'
      ? getMembershipInstallmentOptions(
          newPlanCategory,
          newPlanCategory === 'full_access_plus_pt'
            ? FULL_ACCESS_PT_OPTIONS.find((o) => o.id === fullAccessId)?.months ?? null
            : newDurationMonths,
          fullAccessId
        )
      : [1];

  useEffect(() => {
    if (!allowedInstallments.includes(installmentCount)) {
      setInstallmentCount(1);
    }
  }, [amendmentType, newPlanCategory, newDurationMonths, fullAccessId]);

  useEffect(() => {
    if (amendmentType === 'recommit' && installmentCount > 1 && totalAmount > 0) {
      const per = Math.round((totalAmount / installmentCount) * 100) / 100;
      setInstallmentNote(
        `แบ่งชำระ ${installmentCount} งวด (งวดละ ${formatBaht(per)} บาท รวม VAT 7%)`
      );
    } else {
      setInstallmentNote('');
    }
  }, [amendmentType, installmentCount, totalAmount]);

  const autoFillDetails = () => {
    if (amendmentType === 'freeze') {
      const durText =
        freezeMode === 'days' ? `${freezeDays} Days` : `${freezeMonths} Month(s)`;
      setDetails(
        `Freeze Membership ${durText} (${formatThaiDate(freezeStartDate, true)} - ${formatThaiDate(freezeEndDate, true)})\n` +
          `Charge ${formatBaht(feeNum)} Baht + VAT 7% = ${formatBaht(totalAmount)} Baht\n` +
          `Membership Expiration Date from ${formatThaiDate(previousEndDate, true)} to ${formatThaiDate(newEndDate, true)}`
      );
    } else if (amendmentType === 'recommit') {
      const instLine = installmentNote ? `\n${installmentNote}` : '';
      setDetails(
        `${otherLabel}. Eff: ${formatThaiDate(effectiveDate, true)}\n` +
          `Start contract on: ${formatThaiDate(effectiveDate, true)}   Exp: ${formatThaiDate(newEndDate, true)}\n` +
          `Paid on: ${formatThaiDate(paidDate, true)}   ${formatBaht(totalAmount)} บาท (incl. VAT 7%)${instLine}`
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedMember) {
      setError('กรุณาเลือกสมาชิกก่อน / Please select a member first');
      return;
    }

    const approvalStatus = role === 'manager' && managerSignature ? 'approved' : 'pending_approval';
    const fullAccessOpt = FULL_ACCESS_PT_OPTIONS.find((o) => o.id === fullAccessId);

    setSaving(true);
    try {
      const res = await api.createAmendment({
        member_id: selectedMember.id,
        membership_id: selectedMembershipId,
        amendment_type: amendmentType,
        other_label: otherLabel,
        effective_date: effectiveDate,
        new_plan_category:
          amendmentType === 'recommit' ||
          amendmentType === 'upgrade' ||
          amendmentType === 'change_plan'
            ? newPlanCategory
            : null,
        new_duration_months:
          amendmentType === 'recommit' ||
          amendmentType === 'upgrade' ||
          amendmentType === 'change_plan'
            ? newPlanCategory === 'full_access_plus_pt'
              ? fullAccessOpt?.months ?? null
              : newDurationMonths
            : null,
        freeze_days: amendmentType === 'freeze' && freezeMode === 'days' ? freezeDays : null,
        freeze_start_date: amendmentType === 'freeze' ? freezeStartDate : null,
        freeze_end_date: amendmentType === 'freeze' ? freezeEndDate : null,
        previous_end_date: previousEndDate || null,
        new_end_date: newEndDate || null,
        fee_before_vat: feeNum,
        vat_amount: vatAmount,
        total_amount: totalAmount,
        installment_count: amendmentType === 'recommit' ? installmentCount : 1,
        installment_note: amendmentType === 'recommit' ? installmentNote : null,
        paid_date: paidDate || null,
        card_brand: cardBrand || null,
        cardholder_name: cardholderName || null,
        card_last4: cardLast4 || null,
        card_expiry: cardExpiry || null,
        monthly_charge_amount: parseFloat(monthlyChargeAmount) || 0,
        details: details || otherLabel,
        processed_by: processedBy,
        approval_status: approvalStatus,
        member_signature: memberSignature || null,
        manager_signature: role === 'manager' ? managerSignature || null : null,
        signed_date: signedDate,
      });
      setSavedRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save amendment');
    } finally {
      setSaving(false);
    }
  };

  if (savedRes) {
    return (
      <div className="max-w-xl mx-auto my-10 bg-white rounded-2xl border border-emerald-200 p-8 text-center shadow-sm space-y-5">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            บันทึกแบบฟอร์ม Amendment เรียบร้อยแล้ว!
          </h2>
          <div className="mt-2">
            {savedRes.approvalStatus === 'pending_approval' ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                ⏳ Pending Final Approval — รอผู้จัดการฟิตเนสตรวจสอบและอนุมัติ
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                ✓ Approved by Fitness Manager
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onSaved(savedRes.id)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EF5B2B] text-white font-semibold text-sm hover:bg-[#D94B1F] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            พิมพ์แบบฟอร์ม / Print PDF
          </button>
          <button
            type="button"
            onClick={() => {
              setSavedRes(null);
              setDetails('');
              setMemberSignature('');
              setManagerSignature('');
            }}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
          >
            ทำรายการใหม่ / New Amendment
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EF5B2B]/10 text-[#EF5B2B] mb-1">
            MEMBERSHIP AMENDMENT FORM
          </span>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">
            แบบฟอร์มแก้ไข / ต่ออายุ / พักสมาชิก (Membership Amendment)
          </h1>
        </div>

        <MemberPicker
          selectedMember={selectedMember}
          onSelect={setSelectedMember}
          preselectId={preselectMemberId}
        />

        {memberships.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              สัญญาที่ต้องการแก้ไข / Linked Contract
            </label>
            <select
              value={selectedMembershipId ?? ''}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSelectedMembershipId(id);
                const found = memberships.find((m) => m.id === id);
                if (found) setPreviousEndDate(found.end_date || '');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {memberships.map((ms) => (
                <option key={ms.id} value={ms.id}>
                  สัญญา #{ms.contract_no} — {planLabel(ms.plan_category)}{' '}
                  {ms.duration_months ? `${ms.duration_months} เดือน` : ''} (หมดอายุ{' '}
                  {formatThaiDate(ms.end_date, true)}) [{ms.status}]
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Amendment Type */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="bg-[#EF5B2B] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg">
          รูปแบบที่ขอแก้ไข / AMENDMENT TYPE
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {(
            [
              { id: 'recommit', title: 'ต่ออายุสมาชิก (Recommit)', sub: 'ลิงก์ราคาตามแพ็กเกจอัตโนมัติ' },
              { id: 'freeze', title: 'พักสมาชิก (Freeze)', sub: 'ระบุจำนวนวัน หรือ เดือน + ยืดวันหมดอายุ' },
              { id: 'upgrade', title: 'ยกระดับสถานภาพ (Upgrade)', sub: 'กรอกยอดส่วนต่างเอง' },
              { id: 'change_plan', title: 'เปลี่ยนประเภท (Change Plan)', sub: 'เปลี่ยนแพ็กเกจสมาชิก' },
              { id: 'other', title: 'อื่นๆ (Other)', sub: 'ระบุรายละเอียดเพิ่มเติม' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setAmendmentType(t.id)}
              className={`text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                amendmentType === t.id
                  ? 'border-[#EF5B2B] bg-rose-50/70'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="font-bold text-sm text-slate-900">{t.title}</div>
              <div className="text-xs text-slate-500 mt-0.5">{t.sub}</div>
            </button>
          ))}
        </div>

        {/* Recommit / Upgrade / Change Plan */}
        {(amendmentType === 'recommit' ||
          amendmentType === 'upgrade' ||
          amendmentType === 'change_plan') && (
          <div className="space-y-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  ประเภทสมาชิกใหม่ / Plan
                </label>
                <select
                  value={newPlanCategory}
                  onChange={(e) =>
                    setNewPlanCategory(
                      e.target.value as 'gym_only' | 'gym_unlimited' | 'full_access_plus_pt' | 'corporate'
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold"
                >
                  <option value="gym_only">Gym Only (990 – 1,190/ด.)</option>
                  <option value="gym_unlimited">Gym Unlimited (1,290 – 1,490/ด.)</option>
                  <option value="full_access_plus_pt">Full Access Plus PT (1/3/6/12M หรือ 10/20 ครั้ง)</option>
                  <option value="corporate">Corporate</option>
                </select>
              </div>

              {newPlanCategory === 'full_access_plus_pt' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    เลือกแพ็กเกจ Full Access Plus PT
                  </label>
                  <select
                    value={fullAccessId}
                    onChange={(e) => setFullAccessId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    {FULL_ACCESS_PT_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label} — {o.priceBeforeVat.toLocaleString()} + VAT 7%
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    ระยะเวลา / Duration
                  </label>
                  <select
                    value={newDurationMonths}
                    onChange={(e) => setNewDurationMonths(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value={1}>1 เดือน / 1 Month</option>
                    <option value={3}>3 เดือน / 3 Months</option>
                    <option value={6}>6 เดือน / 6 Months</option>
                    <option value={12}>12 เดือน / 1 Year</option>
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  วันที่มีผล (พ.ศ.) / Effective Date
                </label>
                <ThaiDatePicker value={effectiveDate} onChange={setEffectiveDate} minYearBE={2567} maxYearBE={2575} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  วันหมดอายุใหม่ (พ.ศ.) / New Expiry
                </label>
                <ThaiDatePicker value={newEndDate} onChange={setNewEndDate} minYearBE={2567} maxYearBE={2576} />
              </div>
            </div>
          </div>
        )}

        {/* Freeze with Custom Days OR Months */}
        {amendmentType === 'freeze' && (
          <div className="space-y-4 p-4 rounded-xl bg-sky-50/70 border border-sky-200">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-sky-900">รูปแบบการนับวันหยุดพัก:</span>
              <button
                type="button"
                onClick={() => setFreezeMode('days')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  freezeMode === 'days'
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-sky-300 text-sky-900'
                }`}
              >
                ระบุจำนวนวัน (เช่น 20 วัน)
              </button>
              <button
                type="button"
                onClick={() => setFreezeMode('months')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  freezeMode === 'months'
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-sky-300 text-sky-900'
                }`}
              >
                ระบุจำนวนเดือน (1 / 2 / 3 เดือน)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {freezeMode === 'days' ? (
                <div>
                  <label className="block text-xs font-semibold text-sky-900 mb-1">
                    จำนวนวันที่หยุดพัก (วัน) / Freeze Days
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={freezeDays}
                    onChange={(e) => setFreezeDays(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full px-3 py-2 rounded-lg border border-sky-300 bg-white text-sm font-bold text-sky-900"
                  />
                  <div className="text-[11px] text-sky-700 mt-1">
                    เช่น ไปต่างประเทศ 20 วัน (จ่ายค่าหยุดพัก 1 เดือน = 200 + VAT)
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-sky-900 mb-1">
                    จำนวนเดือนที่พัก / Freeze Months
                  </label>
                  <select
                    value={freezeMonths}
                    onChange={(e) => setFreezeMonths(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-sky-300 bg-white text-sm"
                  >
                    <option value={1}>1 เดือน / 1 Month</option>
                    <option value={2}>2 เดือน / 2 Months</option>
                    <option value={3}>3 เดือน / 3 Months</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-sky-900 mb-1">
                  เริ่มพักวันที่ (พ.ศ.) / Freeze Start
                </label>
                <ThaiDatePicker value={freezeStartDate} onChange={setFreezeStartDate} minYearBE={2567} maxYearBE={2575} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-sky-900 mb-1">
                  วันกลับมาเริ่มใช้งาน (พ.ศ.) / Freeze End
                </label>
                <ThaiDatePicker value={freezeEndDate} onChange={setFreezeEndDate} minYearBE={2567} maxYearBE={2576} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-sky-200/70">
              <div>
                <label className="block text-xs font-semibold text-sky-900 mb-1">
                  วันหมดอายุเดิม (พ.ศ.) / Previous Expiry
                </label>
                <ThaiDatePicker value={previousEndDate} onChange={setPreviousEndDate} minYearBE={2567} maxYearBE={2576} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-sky-900 mb-1">
                  วันหมดอายุใหม่ (ขยายอัตโนมัติ) / New Expiry
                </label>
                <ThaiDatePicker value={newEndDate} onChange={setNewEndDate} minYearBE={2567} maxYearBE={2576} />
              </div>
            </div>
          </div>
        )}

        {amendmentType === 'payment_update' && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Card Type</label>
              <select
                value={cardBrand}
                onChange={(e) => setCardBrand(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="">-- Select --</option>
                <option value="VISA">VISA</option>
                <option value="Master">MasterCard</option>
                <option value="AMEX">AMEX</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อผู้ถือบัตร</label>
              <input
                type="text"
                value={cardholderName}
                onChange={(e) => setCardholderName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Last 4 Digits</label>
              <input
                type="text"
                maxLength={4}
                value={cardLast4}
                onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="1234"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Expiry (MM/YY)</label>
              <input
                type="text"
                maxLength={5}
                value={cardExpiry}
                onChange={(e) => setCardExpiry(e.target.value)}
                placeholder="MM/YY"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ยอดหักต่อเดือน (รวม VAT)
              </label>
              <input
                type="number"
                step="0.01"
                value={monthlyChargeAmount}
                onChange={(e) => setMonthlyChargeAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
          </div>
        )}

        {/* Fee & VAT row — auto-linked and editable */}
        {amendmentType === 'recommit' && allowedInstallments.length > 1 && (
          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-indigo-900">
                รูปแบบการชำระเงิน / เลือกผ่อนชำระต่ออายุ (Installment)
              </div>
              <div className="text-[11px] text-indigo-700">
                3 เดือน ผ่อนได้ 2 งวด • 6 เดือน ผ่อนได้ 3 งวด • 12 เดือน ผ่อนได้ 6 งวด
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {allowedInstallments.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setInstallmentCount(n)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                    installmentCount === n
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white border-indigo-200 text-indigo-900 hover:bg-indigo-50'
                  }`}
                >
                  {n === 1 ? 'ชำระเต็มจำนวน (1 งวด)' : `ผ่อนชำระ ${n} งวด`}
                </button>
              ))}
            </div>
            {installmentNote && (
              <div className="w-full text-xs font-semibold text-indigo-900 bg-white rounded-lg px-3 py-1.5 border border-indigo-200">
                {installmentNote}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ค่าบริการก่อน VAT (บาท — แก้ไขได้)
            </label>
            <input
              type="number"
              step="0.01"
              value={feeBeforeVat}
              onChange={(e) => setFeeBeforeVat(e.target.value)}
              placeholder={amendmentType === 'upgrade' ? 'กรอกส่วนต่างอัปเกรด' : '0.00'}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">VAT 7%</label>
            <div className="px-3 py-2 rounded-xl bg-slate-100 text-sm font-mono text-slate-700">
              {formatBaht(vatAmount)} ฿
            </div>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ยอดรวมสุทธิ / Total (บาท)
            </label>
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-sm font-mono font-bold text-[#EF5B2B]">
              {formatBaht(totalAmount)} ฿
            </div>
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ชำระเงิน (พ.ศ.) / Paid Date
            </label>
            <ThaiDatePicker value={paidDate} onChange={setPaidDate} minYearBE={2567} maxYearBE={2575} />
          </div>
        </div>

        {/* Label & Details */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              หัวข้อ / Summary Line (แสดงในช่อง อื่นๆ/Other)
            </label>
            <input
              type="text"
              value={otherLabel}
              onChange={(e) => setOtherLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600">
                รายละเอียดที่ขอแก้ไขเปลี่ยนแปลง / Amendment Details
              </label>
              {(amendmentType === 'freeze' || amendmentType === 'recommit') && (
                <button
                  type="button"
                  onClick={autoFillDetails}
                  className="text-xs font-semibold text-[#EF5B2B] hover:underline cursor-pointer"
                >
                  + สร้างข้อความรายละเอียดอัตโนมัติ (Auto-fill details)
                </button>
              )}
            </div>
            <textarea
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="ระบุรายละเอียดการต่ออายุ, พักสมาชิก, ค่าบริการ, วันหมดอายุใหม่..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Signatures */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SignaturePad
            label="ลายเซ็นสมาชิก / Member Signature"
            value={memberSignature}
            onChange={setMemberSignature}
          />
          {role === 'manager' ? (
            <SignaturePad
              label="ลายเซ็นผู้จัดการ / General Manager's Signature"
              value={managerSignature}
              onChange={setManagerSignature}
            />
          ) : (
            <div className="rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/60 p-5 flex flex-col justify-center items-center text-center space-y-1.5">
              <div className="text-sm font-bold text-amber-900">⏳ Pending Final Approval</div>
              <div className="text-xs text-amber-800">
                หลังแอดมินบันทึก เอกสารจะส่งไปให้ <strong>Manager</strong> ตรวจสอบและอนุมัติขั้นสุดท้าย
              </div>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              พนักงานผู้รับเรื่อง (แอดมิน) / Processed by
            </label>
            <input
              type="text"
              value={processedBy}
              onChange={(e) => setProcessedBy(e.target.value)}
              placeholder="เช่น Tang"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ (พ.ศ.) / Date
            </label>
            <ThaiDatePicker value={signedDate} onChange={setSignedDate} minYearBE={2567} maxYearBE={2575} />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#EF5B2B] text-white font-bold text-sm hover:bg-[#D94B1F] disabled:opacity-60 shadow-sm cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving
            ? 'กำลังบันทึก...'
            : role === 'manager'
            ? 'บันทึกแบบฟอร์ม Amendment / Save Amendment'
            : 'บันทึกและส่งให้ผู้จัดการอนุมัติ / Save & Send for Approval'}
        </button>
      </div>
    </form>
  );
};
