import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Gift, Plus, Printer, Save, Trash2, UserPlus, Users, X } from 'lucide-react';
import { api } from '../api';
import type { CoachTier, Member, PtPackageItem, UserRole } from '../types';
import {
  PT_PACKAGES,
  PT_PRICE_SHEET,
  PT_TERMS,
  addDaysIso,
  calcVat,
  formatBaht,
  getPtInstallmentOptions,
  todayIso,
} from '../types';
import { MemberPicker } from './MemberPicker';
import { SignaturePad } from './SignaturePad';
import { ThaiDatePicker } from './ThaiDatePicker';

interface Props {
  role: UserRole;
  preselectMemberId?: number | null;
  onSaved: (ptId: number) => void;
  onPrintMembership?: (membershipId: number) => void;
}

export const PtForm: React.FC<Props> = ({ role, preselectMemberId, onSaved, onPrintMembership }) => {
  const [memberMode, setMemberMode] = useState<'existing' | 'new'>('existing');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [agreementNo, setAgreementNo] = useState('');

  // New walk-in member fields (for first-time PT purchase without Member ID yet)
  const [newMemberCode, setNewMemberCode] = useState('');
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newNationalId, setNewNationalId] = useState('');
  const [newGender, setNewGender] = useState('ชาย');
  const [newDob, setNewDob] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [includeFreeMember, setIncludeFreeMember] = useState(true);

  // Coach Tier Pop-up (Personal Trainer vs Master Coach)
  const [coachTier, setCoachTier] = useState<CoachTier>('personal_trainer');
  const [tierPopupOpen, setTierPopupOpen] = useState(true);

  const [trainer1Name, setTrainer1Name] = useState('');
  const [trainer1Grading, setTrainer1Grading] = useState('Personal Trainer');
  const [trainer2Name, setTrainer2Name] = useState('');
  const [trainer2Grading, setTrainer2Grading] = useState('');

  // Multi-package selection!
  const [selectedPackages, setSelectedPackages] = useState<PtPackageItem[]>([
    { group: 'value', name: 'VALUE 10', sessions: 10, days: 45, priceBeforeVat: 8500 },
  ]);

  // Custom package mini-builder
  const [customName, setCustomName] = useState('');
  const [customSessions, setCustomSessions] = useState('10');
  const [customDays, setCustomDays] = useState('45');
  const [customPrice, setCustomPrice] = useState('');

  const [durationDays, setDurationDays] = useState<number>(45);
  const [purchaseDate, setPurchaseDate] = useState(todayIso());
  const [expiryDate, setExpiryDate] = useState(addDaysIso(todayIso(), 45));

  const [priceBeforeVat, setPriceBeforeVat] = useState<string>('8500');
  const [installmentCount, setInstallmentCount] = useState<number>(1);
  const [installmentNote, setInstallmentNote] = useState('');
  const [promoNote, setPromoNote] = useState('');

  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending' | 'partial'>('paid');
  const [paymentDate, setPaymentDate] = useState(todayIso());

  const [consultant, setConsultant] = useState('');
  const [receptionBy, setReceptionBy] = useState('');
  const [managerName, setManagerName] = useState('');
  const [memberSignature, setMemberSignature] = useState('');
  const [managerSignature, setManagerSignature] = useState('');
  const [signedDate, setSignedDate] = useState(todayIso());

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedRes, setSavedRes] = useState<{
    id: number;
    agreementNo: string;
    approvalStatus: string;
    memberCode?: string | null;
    membershipId?: number | null;
    contractNo?: string | null;
  } | null>(null);

  useEffect(() => {
    api
      .getNextCodes()
      .then((c) => {
        setAgreementNo(c.ptAgreementNo);
        setNewMemberCode(c.memberCode);
      })
      .catch(() => {});
  }, []);

  // Re-price Value/Freedom items whenever Coach Tier switches
  useEffect(() => {
    setTrainer1Grading(coachTier === 'master_coach' ? 'Master Coach' : 'Personal Trainer');
    setSelectedPackages((prev) =>
      prev.map((item) => {
        if (item.group === 'value') {
          const p = PT_PRICE_SHEET[coachTier].value[item.sessions];
          return p !== undefined ? { ...item, priceBeforeVat: p } : item;
        }
        if (item.group === 'freedom') {
          const p = PT_PRICE_SHEET[coachTier].freedom[item.sessions];
          return p !== undefined ? { ...item, priceBeforeVat: p } : item;
        }
        return item;
      })
    );
  }, [coachTier]);

  // Derived totals from selectedPackages
  const sessionsTotal = selectedPackages.reduce((acc, p) => acc + p.sessions, 0);
  const computedDays = selectedPackages.reduce((acc, p) => acc + p.days, 0);
  const computedPrice = selectedPackages.reduce((acc, p) => acc + p.priceBeforeVat, 0);
  const combinedPackageName = selectedPackages.map((p) => p.name).join(' + ');

  // Sync durationDays and priceBeforeVat whenever selectedPackages changes
  useEffect(() => {
    if (computedDays > 0) setDurationDays(computedDays);
    setPriceBeforeVat(String(computedPrice));
  }, [computedDays, computedPrice]);

  useEffect(() => {
    if (purchaseDate && durationDays > 0) {
      setExpiryDate(addDaysIso(purchaseDate, durationDays));
    }
  }, [purchaseDate, durationDays]);

  // Determine main PT hours for installments & free Gym Unlimited (uses largest value/freedom/custom item, or total)
  const mainPtSessions = Math.max(
    0,
    ...selectedPackages
      .filter((p) => p.group !== 'new_member')
      .map((p) => p.sessions)
  );
  const eligibleHours = mainPtSessions > 0 ? mainPtSessions : sessionsTotal;

  const allowedInstallments = getPtInstallmentOptions(eligibleHours);
  useEffect(() => {
    if (!allowedInstallments.includes(installmentCount)) {
      setInstallmentCount(1);
    }
  }, [eligibleHours]);

  const priceNum = parseFloat(priceBeforeVat) || 0;
  const { vat: vatAmount, total: totalPrice } = calcVat(priceNum);

  useEffect(() => {
    if (installmentCount > 1 && totalPrice > 0) {
      const per = Math.round((totalPrice / installmentCount) * 100) / 100;
      setInstallmentNote(`แบ่งชำระ ${installmentCount} งวด (งวดละ ${formatBaht(per)} บาท รวม VAT 7%)`);
    } else {
      setInstallmentNote('');
    }
  }, [installmentCount, totalPrice]);

  const togglePreset = (
    group: 'new_member' | 'value' | 'freedom',
    pkg: { name: string; sessions: number; days: number }
  ) => {
    setSelectedPackages((prev) => {
      const exists = prev.some((x) => x.group === group && x.name === pkg.name);
      if (exists) {
        return prev.filter((x) => !(x.group === group && x.name === pkg.name));
      }
      const price =
        group === 'new_member'
          ? PT_PRICE_SHEET.new_member[pkg.name] || 0
          : group === 'value'
          ? PT_PRICE_SHEET[coachTier].value[pkg.sessions] || 0
          : PT_PRICE_SHEET[coachTier].freedom[pkg.sessions] || 0;

      // VALUE & FREEDOM packages are single-select (replace any previous value/freedom choice),
      // while New Member (Health Check / PT Start Up) can still be combined alongside them!
      const base =
        group === 'value' || group === 'freedom'
          ? prev.filter((x) => x.group !== 'value' && x.group !== 'freedom')
          : prev;

      return [
        ...base,
        {
          group,
          name: pkg.name,
          sessions: pkg.sessions,
          days: pkg.days,
          priceBeforeVat: price,
        },
      ];
    });
  };

  const addCustomPackage = () => {
    const s = parseInt(customSessions, 10) || 0;
    const d = parseInt(customDays, 10) || 30;
    const p = parseFloat(customPrice) || 0;
    if (s <= 0) return;
    const label = customName.trim() || `CUSTOM ${s} ชม.`;
    setSelectedPackages((prev) => [
      ...prev,
      { group: 'custom', name: label, sessions: s, days: d, priceBeforeVat: p },
    ]);
    setCustomName('');
    setCustomPrice('');
  };

  const removePackageAt = (idx: number) => {
    setSelectedPackages((prev) => prev.filter((_, i) => i !== idx));
  };

  const autoFreeMonths =
    eligibleHours >= 50 ? 5 : eligibleHours >= 30 ? 3 : eligibleHours >= 20 ? 2 : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (memberMode === 'existing' && !selectedMember) {
      setError('กรุณาเลือกสมาชิกก่อน หรือสลับเป็น "ลูกค้าใหม่ (ยังไม่มีรหัส)"');
      return;
    }
    if (memberMode === 'new' && (!newFirstName.trim() || !newLastName.trim())) {
      setError('กรุณากรอกชื่อและนามสกุลลูกค้าใหม่ / Please enter first and last name');
      return;
    }
    if (selectedPackages.length === 0) {
      setError('กรุณาเลือกแพ็กเกจอย่างน้อย 1 รายการ / Please select at least one package');
      return;
    }

    const approvalStatus = role === 'manager' && managerSignature ? 'approved' : 'pending_approval';
    const primaryGroup =
      selectedPackages.length === 1 ? selectedPackages[0].group : 'custom';

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        agreement_no: agreementNo,
        coach_tier: coachTier,
        trainer1_name: trainer1Name,
        trainer1_grading: trainer1Grading,
        trainer2_name: trainer2Name,
        trainer2_grading: trainer2Grading,
        package_group: primaryGroup,
        package_name: combinedPackageName,
        packages: selectedPackages,
        sessions_total: sessionsTotal,
        duration_days: durationDays,
        purchase_date: purchaseDate,
        expiry_date: expiryDate,
        price_before_vat: priceNum,
        vat_amount: vatAmount,
        total_price: totalPrice,
        installment_count: installmentCount,
        installment_note: installmentNote,
        promo_note: promoNote,
        payment_status: paymentStatus,
        payment_date: paymentDate,
        consultant,
        reception_by: receptionBy,
        manager_name: managerName,
        approval_status: approvalStatus,
        member_signature: memberSignature || null,
        manager_signature: role === 'manager' ? managerSignature || null : null,
        signed_date: signedDate,
      };

      if (memberMode === 'existing' && selectedMember) {
        payload.member_id = selectedMember.id;
      } else {
        payload.new_member = {
          member_code: newMemberCode,
          first_name: newFirstName,
          last_name: newLastName,
          mobile: newMobile,
          national_id: newNationalId,
          gender: newGender,
          dob: newDob || null,
          address: newAddress,
        };
        payload.free_membership_months = includeFreeMember ? autoFreeMonths : 0;
      }

      const res = await api.createPtAgreement(payload);
      setSavedRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save PT agreement');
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
            บันทึกสัญญา Personal Training เรียบร้อยแล้ว!
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Agreement No. <span className="font-mono font-bold">#{savedRes.agreementNo}</span>
            {savedRes.memberCode && (
              <>
                {' '}• เปิดรหัสสมาชิกใหม่{' '}
                <span className="font-mono font-bold text-[#EF5B2B]">{savedRes.memberCode}</span>
              </>
            )}
          </p>
          {savedRes.contractNo && (
            <div className="mt-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              🎁 สร้างสัญญาฟรีสมาชิก Gym Unlimited (#{savedRes.contractNo} — 0 บาท) ให้อัตโนมัติแล้ว!
            </div>
          )}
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
            <>
              <button
                type="button"
                onClick={() => onSaved(savedRes.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EF5B2B] text-white font-semibold text-sm hover:bg-[#D94B1F] cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                พิมพ์สัญญา PT / Print PT PDF
              </button>
              {savedRes.membershipId && onPrintMembership && (
                <button
                  type="button"
                  onClick={() => onPrintMembership(savedRes.membershipId!)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  พิมพ์ใบสมัครฟรีสมาชิก (0 ฿)
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
          >
            สร้างสัญญาใหม่ / New PT Agreement
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header & Member */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EF5B2B]/10 text-[#EF5B2B] mb-1">
              PERSONAL TRAINING MEMBER AGREEMENT
            </span>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              สัญญาซื้อแพ็กเกจครูฝึกส่วนตัว / Personal Training Agreement
            </h1>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-2.5 w-full lg:w-auto">
            <button
              type="button"
              onClick={() => setTierPopupOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
            >
              <Award className="w-4 h-4 text-[#EF5B2B]" />
              {coachTier === 'master_coach' ? 'Master Coach' : 'Personal Trainer'} (เปลี่ยน/ดูราคา)
            </button>
            <div className="w-full sm:w-28">
              <label className="block text-[11px] font-semibold text-slate-500">
                เลขที่สัญญา / No.
              </label>
              <input
                type="text"
                value={agreementNo}
                onChange={(e) => setAgreementNo(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 sm:py-1.5 rounded-lg border border-slate-300 font-mono text-sm font-bold text-[#EF5B2B]"
              />
            </div>
          </div>
        </div>

        {/* Existing Member vs New First-Time PT Customer Toggle */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMemberMode('existing')}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                memberMode === 'existing'
                  ? 'border-[#EF5B2B] bg-rose-50/70 text-[#EF5B2B]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              สมาชิกเดิม (มีรหัสสมาชิกแล้ว)
            </button>
            <button
              type="button"
              onClick={() => setMemberMode('new')}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                memberMode === 'new'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              ลูกค้าใหม่ (ซื้อ PT ครั้งแรก ยังไม่มีรหัส)
            </button>
          </div>

          {memberMode === 'existing' ? (
            <MemberPicker
              selectedMember={selectedMember}
              onSelect={setSelectedMember}
              preselectId={preselectMemberId}
            />
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-emerald-900">
                  เปิดรหัสสมาชิกใหม่พร้อมซื้อแพ็กเกจ PT / Register New Walk-in Member
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500">รหัสสมาชิกใหม่:</span>
                  <input
                    type="text"
                    value={newMemberCode}
                    onChange={(e) => setNewMemberCode(e.target.value)}
                    className="w-28 px-2 py-1 rounded-lg border border-emerald-300 bg-white font-mono font-bold text-[#EF5B2B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    ชื่อ / First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    นามสกุล / Last Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    เบอร์มือถือ / Mobile
                  </label>
                  <input
                    type="tel"
                    value={newMobile}
                    onChange={(e) => setNewMobile(e.target.value)}
                    placeholder="08X-XXX-XXXX"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    บัตรประชาชน / National ID
                  </label>
                  <input
                    type="text"
                    value={newNationalId}
                    onChange={(e) => setNewNationalId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">เพศ</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="ชาย">ชาย / Male</option>
                    <option value="หญิง">หญิง / Female</option>
                    <option value="อื่นๆ">อื่นๆ / Other</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    วันเกิด (พ.ศ.) / Date of Birth
                  </label>
                  <ThaiDatePicker value={newDob} onChange={setNewDob} minYearBE={2480} maxYearBE={2570} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ที่อยู่</label>
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="ที่อยู่ลูกค้า"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  />
                </div>
              </div>

              {autoFreeMonths > 0 && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-100/80 border border-emerald-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeFreeMember}
                    onChange={(e) => setIncludeFreeMember(e.target.checked)}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div className="text-xs text-emerald-950">
                    <div className="font-bold flex items-center gap-1.5">
                      <Gift className="w-4 h-4 text-emerald-700" />
                      แถมฟรีสมาชิก Gym Unlimited {autoFreeMonths} เดือน (ราคา 0 บาท) อัตโนมัติ!
                    </div>
                    <div className="text-emerald-800 mt-0.5">
                      สำหรับลูกค้าใหม่ซื้อ PT {eligibleHours} ชั่วโมงครั้งแรก (20 ชม. = 2 เดือน • 30 ชม. = 3 เดือน • 50 ชม. = 5 เดือน)
                    </div>
                  </div>
                </label>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ชื่อครูฝึกส่วนตัว 1 / Trainer 1
            </label>
            <input
              type="text"
              value={trainer1Name}
              onChange={(e) => setTrainer1Name(e.target.value)}
              placeholder="ชื่อเทรนเนอร์"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">GRADING 1</label>
            <input
              type="text"
              value={trainer1Grading}
              onChange={(e) => setTrainer1Grading(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ชื่อครูฝึกส่วนตัว 2 (ถ้ามี)
            </label>
            <input
              type="text"
              value={trainer2Name}
              onChange={(e) => setTrainer2Name(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">GRADING 2</label>
            <input
              type="text"
              value={trainer2Grading}
              onChange={(e) => setTrainer2Grading(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Multi-Package Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="bg-[#EF5B2B] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg flex flex-wrap items-center justify-between gap-2">
          <span>
            เลือกแพ็กเกจ (เลือกได้หลายแพ็กพร้อมกันในสัญญาเดียว) — {coachTier === 'master_coach' ? 'MASTER COACH' : 'PERSONAL TRAINER'}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setCoachTier('personal_trainer')}
              className={`px-2.5 py-0.5 rounded text-xs font-bold cursor-pointer ${
                coachTier === 'personal_trainer' ? 'bg-white text-[#EF5B2B]' : 'bg-white/20 text-white'
              }`}
            >
              Personal Trainer
            </button>
            <button
              type="button"
              onClick={() => setCoachTier('master_coach')}
              className={`px-2.5 py-0.5 rounded text-xs font-bold cursor-pointer ${
                coachTier === 'master_coach' ? 'bg-white text-[#EF5B2B]' : 'bg-white/20 text-white'
              }`}
            >
              Master Coach
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* New Member */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-rose-50 px-3.5 py-2 text-xs font-bold text-[#EF5B2B] border-b border-slate-200">
              สมาชิกใหม่ / New Member (คลิกเพิ่ม/เอาออก)
            </div>
            <div className="p-2.5 space-y-2">
              {PT_PACKAGES.new_member.map((pkg) => {
                const active = selectedPackages.some(
                  (x) => x.group === 'new_member' && x.name === pkg.name
                );
                const price = PT_PRICE_SHEET.new_member[pkg.name];
                return (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => togglePreset('new_member', pkg)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                      active
                        ? 'border-[#EF5B2B] bg-[#EF5B2B] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      {active ? '✓ ' : '+ '}
                      {pkg.name} ({pkg.sessions} ครั้ง / {pkg.days} วัน)
                    </span>
                    <span className="font-mono font-bold">{price.toLocaleString()} ฿</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Value Package */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-rose-50 px-3.5 py-2 text-xs font-bold text-[#EF5B2B] border-b border-slate-200">
              VALUE PACKAGE ({coachTier === 'master_coach' ? 'Master' : 'PT'})
            </div>
            <div className="p-2.5 grid grid-cols-2 gap-2">
              {PT_PACKAGES.value.map((pkg) => {
                const active = selectedPackages.some(
                  (x) => x.group === 'value' && x.name === pkg.name
                );
                const price = PT_PRICE_SHEET[coachTier].value[pkg.sessions];
                return (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => togglePreset('value', pkg)}
                    className={`px-3 py-2.5 rounded-lg border text-center cursor-pointer transition-all ${
                      active
                        ? 'border-[#EF5B2B] bg-[#EF5B2B] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-sm">
                      {active ? '✓ ' : ''}
                      {pkg.sessions} ครั้ง
                    </div>
                    <div className={`text-[11px] font-mono ${active ? 'text-rose-100' : 'text-[#EF5B2B] font-semibold'}`}>
                      {price.toLocaleString()} ฿
                    </div>
                    <div className={`text-[10px] ${active ? 'text-rose-100' : 'text-slate-400'}`}>
                      {pkg.days} วัน
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Freedom Package */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-rose-50 px-3.5 py-2 text-xs font-bold text-[#EF5B2B] border-b border-slate-200">
              FREEDOM PACKAGE ({coachTier === 'master_coach' ? 'Master' : 'PT'})
            </div>
            <div className="p-2.5 grid grid-cols-2 gap-2">
              {PT_PACKAGES.freedom.map((pkg) => {
                const active = selectedPackages.some(
                  (x) => x.group === 'freedom' && x.name === pkg.name
                );
                const price = PT_PRICE_SHEET[coachTier].freedom[pkg.sessions];
                return (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => togglePreset('freedom', pkg)}
                    className={`px-3 py-2.5 rounded-lg border text-center cursor-pointer transition-all ${
                      active
                        ? 'border-[#EF5B2B] bg-[#EF5B2B] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-sm">
                      {active ? '✓ ' : ''}
                      {pkg.sessions} ครั้ง
                    </div>
                    <div className={`text-[11px] font-mono ${active ? 'text-rose-100' : 'text-[#EF5B2B] font-semibold'}`}>
                      {price.toLocaleString()} ฿
                    </div>
                    <div className={`text-[10px] ${active ? 'text-rose-100' : 'text-slate-400'}`}>
                      {pkg.days} วัน
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Packages Cart Summary */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-700">
              รายการแพ็กเกจที่เลือกในสัญญานี้ ({selectedPackages.length} รายการ)
            </div>
            <div className="text-xs font-bold text-[#EF5B2B]">
              รวม {sessionsTotal} ครั้ง • ระยะเวลา {durationDays} วัน • ก่อน VAT {formatBaht(computedPrice)} ฿
            </div>
          </div>

          {selectedPackages.length === 0 ? (
            <div className="text-xs text-slate-400 text-center py-3 bg-white rounded-lg border border-dashed border-slate-300">
              ยังไม่ได้เลือกแพ็กเกจ — คลิกเลือกแพ็กเกจด้านบนได้หลายรายการพร้อมกัน
            </div>
          ) : (
            <div className="space-y-1.5">
              {selectedPackages.map((item, idx) => (
                <div
                  key={`${item.group}-${item.name}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <div className="font-bold text-slate-800">
                    {idx + 1}. {item.name}
                    <span className="ml-2 font-normal text-slate-500">
                      ({item.sessions} ครั้ง / {item.days} วัน)
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-slate-800">
                      {formatBaht(item.priceBeforeVat)} ฿
                    </span>
                    <button
                      type="button"
                      onClick={() => removePackageAt(idx)}
                      className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="ลบรายการนี้"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add Custom Package Row */}
          <div className="pt-2 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
            <div className="col-span-2 sm:col-span-4">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                เพิ่มแพ็กเกจกำหนดเอง (ถ้ามี)
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="ชื่อแพ็กเกจ เช่น Promo 15 ชม."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">ครั้ง/ชม.</label>
              <input
                type="text"
                inputMode="numeric"
                value={customSessions}
                onChange={(e) => setCustomSessions(e.target.value.replace(/\D/g, ''))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-center"
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">วัน</label>
              <input
                type="text"
                inputMode="numeric"
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value.replace(/\D/g, ''))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-center"
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">ราคาก่อน VAT</label>
              <input
                type="number"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder="0"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <button
                type="button"
                onClick={addCustomPackage}
                className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                เพิ่ม
              </button>
            </div>
          </div>

          {/* Editable Total Duration + Promo Note */}
          <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ระยะเวลารวม (วัน — แก้ไขได้)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={String(durationDays)}
                onChange={(e) =>
                  setDurationDays(Math.max(0, parseInt(e.target.value.replace(/\D/g, ''), 10) || 0))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold text-center"
              />
            </div>
            <div className="sm:col-span-9">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                โน้ต / โปรโมชั่น (เช่น แถมเพิ่ม 2 ชม.)
              </label>
              <input
                type="text"
                value={promoNote}
                onChange={(e) => setPromoNote(e.target.value)}
                placeholder="ระบุโน้ตโปรโมชั่น หรือชั่วโมงแถมพิเศษ..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
          </div>
        </div>

        {/* Installment Selector for 20/30/50 hours */}
        {allowedInstallments.length > 1 && (
          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-indigo-900">
                สิทธิ์การผ่อนชำระแพ็กเกจ PT ({eligibleHours} ชั่วโมง)
              </div>
              <div className="text-[11px] text-indigo-700">
                20 ชม. ผ่อนได้ 2 งวด • 30 ชม. ผ่อนได้ 3 งวด • 50 ชม. ผ่อนได้ 4 งวด
              </div>
            </div>
            <div className="flex gap-2">
              {allowedInstallments.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setInstallmentCount(n)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    installmentCount === n
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white border-indigo-200 text-indigo-900'
                  }`}
                >
                  {n === 1 ? 'ชำระเต็มจำนวน' : `ผ่อน ${n} งวด`}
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

        {/* Dates & Pricing */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ซื้อและเริ่มต้น (พ.ศ.) / Start Date
            </label>
            <ThaiDatePicker value={purchaseDate} onChange={setPurchaseDate} minYearBE={2567} maxYearBE={2575} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันหมดอายุ (พ.ศ.) / Expiry Date
            </label>
            <ThaiDatePicker value={expiryDate} onChange={setExpiryDate} minYearBE={2567} maxYearBE={2576} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ราคาก่อน VAT (บาท — แก้ไขได้)
            </label>
            <input
              type="number"
              step="0.01"
              value={priceBeforeVat}
              onChange={(e) => setPriceBeforeVat(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">VAT 7%</label>
            <div className="px-3 py-2 rounded-xl bg-slate-100 text-sm font-mono text-slate-700">
              {formatBaht(vatAmount)} ฿
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              รวม VAT 7% (สุทธิ)
            </label>
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-sm font-mono font-bold text-[#EF5B2B]">
              {formatBaht(totalPrice)} ฿
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              สถานะการชำระเงิน
            </label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as 'paid' | 'pending' | 'partial')}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            >
              <option value="paid">ชำระเรียบร้อย / Paid</option>
              <option value="partial">ผ่อนชำระ/ชำระบางส่วน / Partial</option>
              <option value="pending">รอชำระ / Pending</option>
            </select>
          </div>
        </div>
      </div>

      {/* Terms & Signatures */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div>
          <h3 className="text-sm font-bold text-[#EF5B2B] mb-2">
            เรื่องสำคัญเกี่ยวกับโปรแกรมครูฝึกส่วนตัวของคุณ / Important Terms
          </h3>
          <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
            {PT_TERMS.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <SignaturePad
            label="ลายเซ็นสมาชิก / Member Signature"
            value={memberSignature}
            onChange={setMemberSignature}
          />
          {role === 'manager' ? (
            <SignaturePad
              label="ลายเซ็นผู้จัดการฟิตเนส / Fitness Manager Signature"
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

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ลงนาม (พ.ศ.) / Date
            </label>
            <ThaiDatePicker value={signedDate} onChange={setSignedDate} minYearBE={2567} maxYearBE={2575} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ที่ปรึกษา / Consultant
            </label>
            <input
              type="text"
              value={consultant}
              onChange={(e) => setConsultant(e.target.value)}
              placeholder="Staff"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ให้ข้อมูลและต้อนรับโดย
            </label>
            <input
              type="text"
              value={receptionBy}
              onChange={(e) => setReceptionBy(e.target.value)}
              placeholder="เช่น Tang"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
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
            ? 'บันทึกสัญญา PT / Save PT Agreement'
            : 'บันทึกและส่งให้ผู้จัดการอนุมัติ / Save & Send for Approval'}
        </button>
      </div>

      {/* Coach Tier Pop-up Modal (Personal Trainer vs Master Coach) */}
      {tierPopupOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  เลือกประเภทโค้ช / Select Coach Level (Personal Trainer vs Master Coach)
                </h3>
                <p className="text-xs text-slate-500">
                  ระบบจะลิงก์ราคามาตรฐานตามระดับโค้ชและจำนวนครั้งให้อัตโนมัติ (* ราคายังไม่รวม VAT 7%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTierPopupOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['personal_trainer', 'master_coach'] as const).map((tier) => {
                const info = PT_PRICE_SHEET[tier];
                const selected = coachTier === tier;
                return (
                  <div
                    key={tier}
                    onClick={() => {
                      setCoachTier(tier);
                      setTierPopupOpen(false);
                    }}
                    className={`rounded-2xl border-2 p-4 cursor-pointer transition-all ${
                      selected
                        ? 'border-[#EF5B2B] bg-rose-50/40 shadow-sm'
                        : 'border-slate-200 hover:border-[#EF5B2B]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-extrabold text-base text-slate-900">{info.label}</span>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#EF5B2B] text-white">
                        เลือก {info.label}
                      </span>
                    </div>
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-600">
                          <th className="py-1.5 px-2 text-left rounded-l">Session</th>
                          <th className="py-1.5 px-2 text-right">Value</th>
                          <th className="py-1.5 px-2 text-right rounded-r">Freedom</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {[10, 20, 30, 50].map((s) => (
                          <tr key={s}>
                            <td className="py-1.5 px-2 font-sans font-semibold text-slate-800">
                              {s} ครั้ง
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              {info.value[s].toLocaleString()}.-
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              {info.freedom[s].toLocaleString()}.-
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
              <span>
                <strong>Program New Member:</strong> Health Check (3 Sessions) = <strong>1,600.-</strong> | PT Start Up (5 Sessions) = <strong>3,000.-</strong>
              </span>
              <span className="text-slate-400">* VAT 7% not included</span>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
