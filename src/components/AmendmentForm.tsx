import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, Save } from 'lucide-react';
import { api } from '../api';
import type { CoachTier, Member, Membership, UserRole } from '../types';
import {
  CLASS_PASS_PRICES,
  CORPORATE_PLANS,
  FULL_ACCESS_PT_OPTIONS,
  GYM_MONTHLY_RATES,
  PT_PACKAGES,
  PT_PRICE_SHEET,
  addDaysIso,
  addMonthsIso,
  calcVat,
  formatBaht,
  formatThaiDate,
  getMembershipInstallmentOptions,
  getPtInstallmentOptions,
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

type RecommitPlan =
  | 'gym_only'
  | 'gym_unlimited'
  | 'full_access_plus_pt'
  | 'gym_pass'
  | 'corporate'
  | 'personal_training';

export const AmendmentForm: React.FC<Props> = ({ role, preselectMemberId, onSaved }) => {
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [selectedMembershipId, setSelectedMembershipId] = useState<number | null>(null);

  const [amendmentType, setAmendmentType] = useState<'recommit' | 'freeze' | 'upgrade' | 'other'>(
    'recommit'
  );
  const [otherLabel, setOtherLabel] = useState('');

  // Recommit fields (ALL plans including PT!)
  const [effectiveDate, setEffectiveDate] = useState(todayIso());
  const [newPlanCategory, setNewPlanCategory] = useState<RecommitPlan>('gym_unlimited');
  const [newDurationMonths, setNewDurationMonths] = useState<number>(3);
  const [fullAccessId, setFullAccessId] = useState<string>('3m');
  const [passSessions, setPassSessions] = useState<number>(5);
  const [corporatePlanId, setCorporatePlanId] = useState<string>('unnamed');
  const [corporateCountInput, setCorporateCountInput] = useState<string>('10');
  const [ptCoachTier, setPtCoachTier] = useState<CoachTier>('personal_trainer');
  const [ptGroup, setPtGroup] = useState<'value' | 'freedom'>('value');
  const [ptSessions, setPtSessions] = useState<number>(10);

  // Upgrade fields: custom months × 300 Baht + VAT 7%
  const [upgradeMonthsInput, setUpgradeMonthsInput] = useState<string>('3');
  const upgradeMonths = Math.max(0, parseInt(upgradeMonthsInput, 10) || 0);

  // Freeze: supports both Custom Days (e.g. 20 days) and Months (1/2/3 months)
  const [freezeMode, setFreezeMode] = useState<'days' | 'months'>('days');
  const [freezeDaysInput, setFreezeDaysInput] = useState<string>('20');
  const [freezeMonths, setFreezeMonths] = useState<number>(1);
  const [freezeStartDate, setFreezeStartDate] = useState(todayIso());
  const [freezeEndDate, setFreezeEndDate] = useState(addDaysIso(todayIso(), 20));
  const [previousEndDate, setPreviousEndDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');

  const freezeDays = Math.max(0, parseInt(freezeDaysInput, 10) || 0);

  // Fees (auto-linked, still editable!)
  const [feeBeforeVat, setFeeBeforeVat] = useState<string>('');
  const [priceIncludesVat, setPriceIncludesVat] = useState<boolean>(false);
  const [installmentCount, setInstallmentCount] = useState<number>(1);
  const [installmentNote, setInstallmentNote] = useState<string>('');
  const [paidDate, setPaidDate] = useState(todayIso());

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

  // Auto-calculate dates, default labels, AND auto-link pricing
  useEffect(() => {
    setPriceIncludesVat(false);

    if (amendmentType === 'freeze') {
      if (freezeMode === 'days') {
        const resumeDate = freezeDays > 0 ? addDaysIso(freezeStartDate, freezeDays) : freezeStartDate;
        const lastFrozenDay =
          freezeDays > 0 ? addDaysIso(freezeStartDate, freezeDays - 1) : freezeStartDate;
        setFreezeEndDate(resumeDate);
        if (previousEndDate) {
          setNewEndDate(freezeDays > 0 ? addDaysIso(previousEndDate, freezeDays) : previousEndDate);
        }
        setOtherLabel(
          `Freeze Membership ${freezeDays} Days (${formatThaiDate(freezeStartDate, true)} - ${formatThaiDate(lastFrozenDay, true)})`
        );
      } else {
        const resumeDate = addMonthsIso(freezeStartDate, freezeMonths);
        const lastFrozenDay = addDaysIso(resumeDate, -1);
        setFreezeEndDate(resumeDate);
        if (previousEndDate) {
          setNewEndDate(addMonthsIso(previousEndDate, freezeMonths));
        }
        setOtherLabel(
          `Freeze Membership ${freezeMonths} Month (${formatThaiDate(freezeStartDate, true)} - ${formatThaiDate(lastFrozenDay, true)})`
        );
      }
      const monthsBilled =
        freezeMode === 'days' ? Math.max(1, Math.ceil((freezeDays || 1) / 30)) : freezeMonths;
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
      } else if (newPlanCategory === 'gym_pass') {
        const priceIncl = CLASS_PASS_PRICES[passSessions] || 0;
        setPriceIncludesVat(true);
        setFeeBeforeVat(String(priceIncl));
        setNewEndDate(addMonthsIso(effectiveDate, 3));
        setOtherLabel(`Recommit Class Pass ${passSessions} ครั้ง`);
      } else if (newPlanCategory === 'corporate') {
        const cp = CORPORATE_PLANS.find((c) => c.id === corporatePlanId) || CORPORATE_PLANS[0];
        const count = Math.max(0, parseInt(corporateCountInput, 10) || 0);
        setFeeBeforeVat(String(cp.ratePerPerson * count));
        setNewEndDate(addMonthsIso(effectiveDate, 12));
        setOtherLabel(`Recommit ${cp.label} (${count} คน)`);
      } else if (newPlanCategory === 'personal_training') {
        const price = PT_PRICE_SHEET[ptCoachTier][ptGroup][ptSessions] || 0;
        const pkgInfo = PT_PACKAGES[ptGroup].find((p) => p.sessions === ptSessions);
        const days = pkgInfo?.days || 45;
        setFeeBeforeVat(String(price));
        setNewEndDate(addDaysIso(effectiveDate, days));
        setOtherLabel(
          `Recommit PT ${PT_PRICE_SHEET[ptCoachTier].label} ${ptGroup.toUpperCase()} ${ptSessions} ครั้ง (${days} วัน)`
        );
      }
    } else if (amendmentType === 'upgrade') {
      // Upgrade: 300 Baht/month + VAT 7%, auto-calculate new expiry from effectiveDate + upgradeMonths
      const upgradeFee = upgradeMonths * 300;
      setFeeBeforeVat(String(upgradeFee));
      if (effectiveDate && upgradeMonths > 0) {
        setNewEndDate(addMonthsIso(effectiveDate, upgradeMonths));
      }
      setOtherLabel(`Upgrade Membership ${upgradeMonths} Month(s) (300 ฿/เดือน)`);
    } else if (amendmentType === 'other') {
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
    passSessions,
    corporatePlanId,
    corporateCountInput,
    ptCoachTier,
    ptGroup,
    ptSessions,
    upgradeMonths,
  ]);

  const rawFee = parseFloat(feeBeforeVat) || 0;
  const feeNum = priceIncludesVat ? Math.round((rawFee / 1.07) * 100) / 100 : rawFee;
  const { vat: vatAmount, total: totalAmount } = priceIncludesVat
    ? { vat: Math.round((rawFee - feeNum) * 100) / 100, total: rawFee }
    : calcVat(feeNum);

  const allowedInstallments =
    amendmentType === 'recommit'
      ? newPlanCategory === 'personal_training'
        ? getPtInstallmentOptions(ptSessions)
        : getMembershipInstallmentOptions(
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
  }, [amendmentType, newPlanCategory, newDurationMonths, fullAccessId, ptSessions]);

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
      const durText = freezeMode === 'days' ? `${freezeDays} Days` : `${freezeMonths} Month(s)`;
      const lastFrozenDay = freezeEndDate ? addDaysIso(freezeEndDate, -1) : freezeStartDate;
      setDetails(
        `Freeze Membership ${durText} (${formatThaiDate(freezeStartDate, true)} - ${formatThaiDate(lastFrozenDay, true)})\n` +
          `Resume Date (วันกลับมาเริ่มใช้งาน): ${formatThaiDate(freezeEndDate, true)}\n` +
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
    } else if (amendmentType === 'upgrade') {
      setDetails(
        `Upgrade Membership ${upgradeMonths} Month(s) (300 Baht/Month)\n` +
          `Eff: ${formatThaiDate(effectiveDate, true)}   New Exp: ${formatThaiDate(newEndDate, true)}\n` +
          `Charge ${formatBaht(feeNum)} Baht + VAT 7% = ${formatBaht(totalAmount)} Baht`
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
          amendmentType === 'recommit'
            ? newPlanCategory
            : amendmentType === 'upgrade'
            ? 'gym_unlimited'
            : null,
        new_duration_months:
          amendmentType === 'recommit'
            ? newPlanCategory === 'full_access_plus_pt'
              ? fullAccessOpt?.months ?? null
              : newPlanCategory === 'gym_pass' || newPlanCategory === 'personal_training'
              ? null
              : newDurationMonths
            : amendmentType === 'upgrade'
            ? upgradeMonths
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
          {savedRes.approvalStatus === 'pending_approval' ? (
            <div className="w-full text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              🔒 เอกสารอยู่ระหว่างรอ Manager อนุมัติ — จะพิมพ์/Export PDF ได้หลังจาก Manager กด Approve แล้ว
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSaved(savedRes.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EF5B2B] text-white font-semibold text-sm hover:bg-[#D94B1F] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              พิมพ์แบบฟอร์ม / Print PDF
            </button>
          )}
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

      {/* Amendment Type (4 options — Change Plan removed) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="bg-[#EF5B2B] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg">
          รูปแบบที่ขอแก้ไข / AMENDMENT TYPE
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {(
            [
              { id: 'recommit', title: 'ต่ออายุสมาชิก (Recommit)', sub: 'ครบทุกประเภท รวม PT + ผ่อนชำระ' },
              { id: 'freeze', title: 'พักสมาชิก (Freeze)', sub: 'ระบุจำนวนวัน หรือ เดือน + ยืดวันหมดอายุ' },
              { id: 'upgrade', title: 'ยกระดับสถานภาพ (Upgrade)', sub: 'ระบุจำนวนเดือน (300 ฿/เดือน + VAT)' },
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

        {/* 1. RECOMMIT (ALL PLANS INCLUDING PT) */}
        {amendmentType === 'recommit' && (
          <div className="space-y-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  ประเภทสมาชิกที่ต่ออายุ / Plan (ครบทุกประเภท)
                </label>
                <select
                  value={newPlanCategory}
                  onChange={(e) => setNewPlanCategory(e.target.value as RecommitPlan)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold"
                >
                  <option value="gym_only">Gym Only (990 – 1,190 ฿/เดือน)</option>
                  <option value="gym_unlimited">Gym Unlimited (1,290 – 1,490 ฿/เดือน)</option>
                  <option value="full_access_plus_pt">Full Access Plus PT (1/3/6/12M หรือ 10/20 ครั้ง)</option>
                  <option value="gym_pass">Class Pass (5 ครั้ง 1,500 ฿ • 10 ครั้ง 2,500 ฿ รวม VAT)</option>
                  <option value="corporate">Corporate (ไม่ระบุชื่อ 1,500 / ระบุชื่อ 1,100 ฿/คน)</option>
                  <option value="personal_training">Personal Training (PT — Value / Freedom)</option>
                </select>
              </div>

              {(newPlanCategory === 'gym_only' || newPlanCategory === 'gym_unlimited') && (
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

              {newPlanCategory === 'full_access_plus_pt' && (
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
              )}

              {newPlanCategory === 'gym_pass' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    จำนวนครั้ง Class Pass (รวม VAT 7% แล้ว)
                  </label>
                  <select
                    value={passSessions}
                    onChange={(e) => setPassSessions(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value={5}>5 ครั้ง — 1,500 บาท (รวม VAT)</option>
                    <option value={10}>10 ครั้ง — 2,500 บาท (รวม VAT)</option>
                  </select>
                </div>
              )}

              {newPlanCategory === 'corporate' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">ประเภท Corporate</label>
                    <select
                      value={corporatePlanId}
                      onChange={(e) => setCorporatePlanId(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                    >
                      {CORPORATE_PLANS.map((cp) => (
                        <option key={cp.id} value={cp.id}>
                          {cp.label} ({cp.ratePerPerson.toLocaleString()}/คน)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">จำนวนคน</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={corporateCountInput}
                      onChange={(e) =>
                        setCorporateCountInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold"
                    />
                  </div>
                </div>
              )}

              {newPlanCategory === 'personal_training' && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">ระดับโค้ช</label>
                    <select
                      value={ptCoachTier}
                      onChange={(e) => setPtCoachTier(e.target.value as CoachTier)}
                      className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      <option value="personal_trainer">Personal Trainer</option>
                      <option value="master_coach">Master Coach</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">แพ็กเกจ</label>
                    <select
                      value={ptGroup}
                      onChange={(e) => setPtGroup(e.target.value as 'value' | 'freedom')}
                      className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      <option value="value">Value</option>
                      <option value="freedom">Freedom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">จำนวนครั้ง</label>
                    <select
                      value={ptSessions}
                      onChange={(e) => setPtSessions(Number(e.target.value))}
                      className="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                    >
                      {[10, 20, 30, 50].map((s) => (
                        <option key={s} value={s}>
                          {s} ครั้ง
                        </option>
                      ))}
                    </select>
                  </div>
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

        {/* 2. UPGRADE (Months × 300 Baht + VAT 7%, auto-calculated New Expiry) */}
        {amendmentType === 'upgrade' && (
          <div className="space-y-4 p-4 rounded-xl bg-amber-50/70 border border-amber-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-amber-900 mb-1">
                  จำนวนเดือนที่ Upgrade (เดือนละ 300 ฿ + VAT 7%)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={upgradeMonthsInput}
                  onChange={(e) =>
                    setUpgradeMonthsInput(e.target.value.replace(/\D/g, '').slice(0, 2))
                  }
                  placeholder="พิมพ์จำนวนเดือน เช่น 3"
                  className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm font-bold text-amber-900"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {[1, 2, 3, 6, 12].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setUpgradeMonthsInput(String(m))}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                        upgradeMonthsInput === String(m)
                          ? 'bg-amber-600 border-amber-600 text-white'
                          : 'bg-white border-amber-200 text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      {m} เดือน
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-900 mb-1">
                  วันที่มีผล (พ.ศ.) / Effective Date
                </label>
                <ThaiDatePicker value={effectiveDate} onChange={setEffectiveDate} minYearBE={2567} maxYearBE={2575} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-900 mb-1">
                  วันหมดอายุใหม่ (คำนวณอัตโนมัติ) / New Expiry
                </label>
                <ThaiDatePicker value={newEndDate} onChange={setNewEndDate} minYearBE={2567} maxYearBE={2576} />
              </div>
            </div>

            <div className="text-xs text-amber-900 bg-white rounded-lg px-3 py-2 border border-amber-200">
              คำนวณอัตโนมัติ: <strong>{upgradeMonths} เดือน × 300 ฿</strong> ={' '}
              <strong className="font-mono">{(upgradeMonths * 300).toLocaleString()} ฿</strong> + VAT 7% ={' '}
              <strong className="font-mono text-[#EF5B2B]">{formatBaht(totalAmount)} ฿</strong>
            </div>
          </div>
        )}

        {/* 3. FREEZE (Custom Days OR Months) */}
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
                    type="text"
                    inputMode="numeric"
                    value={freezeDaysInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                      setFreezeDaysInput(digits);
                    }}
                    placeholder="พิมพ์จำนวนวัน เช่น 20"
                    className="w-full px-3 py-2 rounded-lg border border-sky-300 bg-white text-sm font-bold text-sky-900"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {[7, 15, 20, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setFreezeDaysInput(String(d))}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                          freezeDaysInput === String(d)
                            ? 'bg-sky-600 border-sky-600 text-white'
                            : 'bg-white border-sky-200 text-sky-800 hover:bg-sky-100'
                        }`}
                      >
                        {d} วัน
                      </button>
                    ))}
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
                  วันกลับมาเริ่มใช้งาน (พ.ศ.) / Resume Date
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

        {/* Recommit Installments */}
        {amendmentType === 'recommit' && allowedInstallments.length > 1 && (
          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-indigo-900">
                รูปแบบการชำระเงิน / เลือกผ่อนชำระต่ออายุ (Installment)
              </div>
              <div className="text-[11px] text-indigo-700">
                {newPlanCategory === 'personal_training'
                  ? 'PT 20 ชม. ผ่อน 2 งวด • 30 ชม. ผ่อน 3 งวด • 50 ชม. ผ่อน 4 งวด'
                  : '3 เดือน ผ่อนได้ 2 งวด • 6 เดือน ผ่อนได้ 3 งวด • 12 เดือน ผ่อนได้ 6 งวด'}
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

        {/* Fee & VAT row — auto-linked and editable */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {priceIncludesVat ? 'ราคารวม VAT (แก้ไขได้)' : 'ค่าบริการก่อน VAT (บาท — แก้ไขได้)'}
            </label>
            <input
              type="number"
              step="0.01"
              value={feeBeforeVat}
              onChange={(e) => setFeeBeforeVat(e.target.value)}
              placeholder="0.00"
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
              {(amendmentType === 'freeze' ||
                amendmentType === 'recommit' ||
                amendmentType === 'upgrade') && (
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
              placeholder="ระบุรายละเอียดการต่ออายุ, พักสมาชิก, อัปเกรด, ค่าบริการ, วันหมดอายุใหม่..."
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
