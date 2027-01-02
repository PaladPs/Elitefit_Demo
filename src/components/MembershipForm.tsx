import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, Save, ShieldAlert, Tag, X } from 'lucide-react';
import { api } from '../api';
import {
  CLASS_PASS_PRICES,
  CONTACT_PREF_OPTIONS,
  CORPORATE_PLANS,
  FREE_PT_MEMBER_OPTIONS,
  FULL_ACCESS_PT_OPTIONS,
  GYM_MONTHLY_RATES,
  PARQ_QUESTIONS,
  addMonthsIso,
  calcVat,
  formatBaht,
  getMembershipInstallmentOptions,
  planLabel,
  todayIso,
} from '../types';
import type { PlanCategory, UserRole } from '../types';
import { SignaturePad } from './SignaturePad';
import { ThaiDatePicker } from './ThaiDatePicker';

interface Props {
  role: UserRole;
  onSaved: (membershipId: number) => void;
}

export const MembershipForm: React.FC<Props> = ({ role, onSaved }) => {
  const [memberCode, setMemberCode] = useState('');
  const [contractNo, setContractNo] = useState('');
  const [consultant, setConsultant] = useState('');
  const [receptionBy, setReceptionBy] = useState('');
  const [managerName, setManagerName] = useState('');

  // Member personal info
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('ชาย');
  const [nationalId, setNationalId] = useState('');
  const [mobile, setMobile] = useState('');
  const [homeWorkPhone, setHomeWorkPhone] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [contactPrefs, setContactPrefs] = useState<string[]>(['mobile']);

  // Plan details
  const [planCategory, setPlanCategory] = useState<PlanCategory>('gym_only');
  const [durationMonths, setDurationMonths] = useState<number>(3);
  const [passSessionsTotal, setPassSessionsTotal] = useState<number>(5);
  const [fullAccessId, setFullAccessId] = useState<string>('3m');
  const [corporatePlanId, setCorporatePlanId] = useState<string>('unnamed');
  const [corporateCountInput, setCorporateCountInput] = useState<string>('10');
  const [corporateName, setCorporateName] = useState('');
  const [freePtHours, setFreePtHours] = useState<number>(20);
  const [pricePopupOpen, setPricePopupOpen] = useState(false);

  const corporateCount = Math.max(0, parseInt(corporateCountInput, 10) || 0);

  // Fees & Installments & Dates
  const [proratedFee, setProratedFee] = useState<string>('');
  const [monthlyFee, setMonthlyFee] = useState<string>('');
  const [lumpSumFee, setLumpSumFee] = useState<string>('3570');
  const [healthCheckFee, setHealthCheckFee] = useState<string>('');
  const [priceIncludesVat, setPriceIncludesVat] = useState<boolean>(false);
  const [installmentCount, setInstallmentCount] = useState<number>(1);
  const [paidOnContractDate, setPaidOnContractDate] = useState<string>('');
  const [installmentNote, setInstallmentNote] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState(addMonthsIso(todayIso(), 3));
  const [firstBillingDay, setFirstBillingDay] = useState<string>('');

  // Payment / Auto-debit
  const [paymentMethod, setPaymentMethod] = useState('transfer');
  const [cardBrand, setCardBrand] = useState('');
  const [cardholderName, setCardholderName] = useState('');
  const [cardLast4, setCardLast4] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');

  // PAR-Q
  const [parqAnswers, setParqAnswers] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ]);

  // Signatures
  const [memberSignature, setMemberSignature] = useState('');
  const [managerSignature, setManagerSignature] = useState('');
  const [signedDate, setSignedDate] = useState(todayIso());

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedResult, setSavedResult] = useState<{
    membershipId: number;
    memberCode: string;
    contractNo: string;
    approvalStatus: string;
  } | null>(null);

  useEffect(() => {
    api
      .getNextCodes()
      .then((c) => {
        setMemberCode(c.memberCode);
        setContractNo(c.contractNo);
      })
      .catch(() => {});
  }, []);

  // Auto-link official pricing whenever plan/duration changes
  useEffect(() => {
    setPriceIncludesVat(false);
    if (planCategory === 'gym_only' || planCategory === 'gym_unlimited') {
      const rate = GYM_MONTHLY_RATES[planCategory][durationMonths] || 0;
      const totalBeforeVat = rate * durationMonths;
      setLumpSumFee(String(totalBeforeVat));
      setMonthlyFee(String(rate));
      if (startDate) setEndDate(addMonthsIso(startDate, durationMonths));
    } else if (planCategory === 'full_access_plus_pt') {
      const opt = FULL_ACCESS_PT_OPTIONS.find((o) => o.id === fullAccessId) || FULL_ACCESS_PT_OPTIONS[0];
      setLumpSumFee(String(opt.priceBeforeVat));
      setMonthlyFee('');
      if (opt.months && startDate) {
        setEndDate(addMonthsIso(startDate, opt.months));
      }
    } else if (planCategory === 'free_pt_member') {
      const opt = FREE_PT_MEMBER_OPTIONS.find((o) => o.hours === freePtHours) || FREE_PT_MEMBER_OPTIONS[0];
      setDurationMonths(opt.freeMonths);
      setLumpSumFee('0');
      setMonthlyFee('0');
      setProratedFee('0');
      setHealthCheckFee('0');
      setInstallmentCount(1);
      if (startDate) setEndDate(addMonthsIso(startDate, opt.freeMonths));
    } else if (planCategory === 'corporate') {
      const cp = CORPORATE_PLANS.find((c) => c.id === corporatePlanId) || CORPORATE_PLANS[0];
      const count = Math.max(0, parseInt(corporateCountInput, 10) || 0);
      const totalPerMonth = cp.ratePerPerson * count;
      setDurationMonths(12);
      setMonthlyFee(String(totalPerMonth));
      setLumpSumFee(String(totalPerMonth));
      if (startDate) setEndDate(addMonthsIso(startDate, 12));
    } else if (planCategory === 'gym_pass') {
      const passPrice = CLASS_PASS_PRICES[passSessionsTotal] || 0;
      setPriceIncludesVat(true);
      setMonthlyFee('');
      setLumpSumFee(String(passPrice));
    }
  }, [
    planCategory,
    durationMonths,
    fullAccessId,
    freePtHours,
    corporatePlanId,
    corporateCountInput,
    passSessionsTotal,
    startDate,
  ]);

  // Reset installment count if not allowed for current plan
  const allowedInstallments = getMembershipInstallmentOptions(
    planCategory,
    planCategory === 'full_access_plus_pt'
      ? FULL_ACCESS_PT_OPTIONS.find((o) => o.id === fullAccessId)?.months ?? null
      : durationMonths,
    fullAccessId
  );

  useEffect(() => {
    if (!allowedInstallments.includes(installmentCount)) {
      setInstallmentCount(1);
    }
  }, [planCategory, durationMonths, fullAccessId]);

  // Calculate subtotal, VAT 7%, total
  const rawSum =
    planCategory === 'free_pt_member'
      ? 0
      : (parseFloat(proratedFee) || 0) +
        (parseFloat(lumpSumFee) || 0) +
        (parseFloat(healthCheckFee) || 0) +
        (parseFloat(lumpSumFee) ? 0 : parseFloat(monthlyFee) || 0);

  const subtotal = priceIncludesVat ? Math.round((rawSum / 1.07) * 100) / 100 : rawSum;
  const { vat: vatAmount, total: totalContractAmount } = priceIncludesVat
    ? { vat: Math.round((rawSum - subtotal) * 100) / 100, total: rawSum }
    : calcVat(subtotal);

  // Auto-update paidOnContractDate & installmentNote when installmentCount or total changes
  useEffect(() => {
    if (planCategory === 'free_pt_member') {
      setPaidOnContractDate('0');
      const opt = FREE_PT_MEMBER_OPTIONS.find((o) => o.hours === freePtHours);
      setInstallmentNote(opt ? `ฟรีสมาชิก ${opt.freeMonths} เดือน จากการซื้อ PT ครั้งแรก ${opt.hours} ชม. (0 บาท)` : '');
      return;
    }
    if (installmentCount > 1 && totalContractAmount > 0) {
      const perInstallment = Math.round((totalContractAmount / installmentCount) * 100) / 100;
      setPaidOnContractDate(String(perInstallment));
      setInstallmentNote(
        `แบ่งชำระ ${installmentCount} งวด (งวดละ ${formatBaht(perInstallment)} บาท รวม VAT 7%)`
      );
    } else {
      setPaidOnContractDate(totalContractAmount ? String(totalContractAmount) : '0');
      setInstallmentNote('');
    }
  }, [installmentCount, totalContractAmount, planCategory, freePtHours]);

  const toggleContactPref = (key: string) => {
    setContactPrefs((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const setParq = (idx: number, val: boolean) => {
    setParqAnswers((prev) => prev.map((v, i) => (i === idx ? val : v)));
  };

  const selectPlanCard = (id: PlanCategory) => {
    setPlanCategory(id);
    setPricePopupOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!firstName.trim() || !lastName.trim()) {
      setError('กรุณากรอกชื่อและนามสกุลสมาชิก / Please enter first and last name');
      return;
    }

    const fullAccessOpt = FULL_ACCESS_PT_OPTIONS.find((o) => o.id === fullAccessId);
    const effectiveMonths =
      planCategory === 'gym_pass'
        ? null
        : planCategory === 'full_access_plus_pt'
        ? fullAccessOpt?.months ?? null
        : durationMonths;
    const effectivePassTotal =
      planCategory === 'gym_pass'
        ? passSessionsTotal
        : planCategory === 'full_access_plus_pt'
        ? fullAccessOpt?.times ?? null
        : null;

    const approvalStatus = role === 'manager' && managerSignature ? 'approved' : 'pending_approval';

    setSaving(true);
    try {
      const res = await api.createMemberApplication({
        member: {
          member_code: memberCode,
          first_name: firstName,
          last_name: lastName,
          dob: dob || null,
          gender,
          national_id: nationalId,
          mobile,
          home_work_phone: homeWorkPhone,
          address,
          email,
          emergency_contact: emergencyContact,
          emergency_phone: emergencyPhone,
          contact_prefs: contactPrefs,
          parq_answers: parqAnswers,
        },
        membership: {
          contract_no: contractNo,
          consultant,
          reception_by: receptionBy,
          manager_name: managerName,
          plan_category: planCategory,
          duration_months: effectiveMonths,
          pass_sessions_total: effectivePassTotal,
          corporate_type:
            planCategory === 'corporate'
              ? `${CORPORATE_PLANS.find((c) => c.id === corporatePlanId)?.label || ''} (${corporateCount} คน × ${(
                  CORPORATE_PLANS.find((c) => c.id === corporatePlanId)?.ratePerPerson || 0
                ).toLocaleString()} ฿)`
              : null,
          corporate_name: planCategory === 'corporate' ? corporateName : null,
          free_pt_hours: planCategory === 'free_pt_member' ? freePtHours : null,
          prorated_fee: parseFloat(proratedFee) || 0,
          monthly_fee: parseFloat(monthlyFee) || 0,
          lump_sum_fee: parseFloat(lumpSumFee) || 0,
          health_check_fee: parseFloat(healthCheckFee) || 0,
          subtotal,
          vat_amount: vatAmount,
          total_contract_amount: totalContractAmount,
          paid_on_contract_date: parseFloat(paidOnContractDate) || 0,
          installment_count: installmentCount,
          installment_note: installmentNote,
          start_date: startDate,
          end_date: endDate || null,
          first_billing_day: firstBillingDay ? parseInt(firstBillingDay, 10) : null,
          payment_method: paymentMethod,
          card_brand: cardBrand || null,
          cardholder_name: cardholderName || null,
          card_last4: cardLast4 || null,
          card_expiry: cardExpiry || null,
          approval_status: approvalStatus,
          member_signature: memberSignature || null,
          manager_signature: role === 'manager' ? managerSignature || null : null,
          signed_date: signedDate,
        },
      });
      setSavedResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save application');
    } finally {
      setSaving(false);
    }
  };

  if (savedResult) {
    return (
      <div className="max-w-xl mx-auto my-10 bg-white rounded-2xl border border-emerald-200 p-8 text-center shadow-sm space-y-5">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            บันทึกใบสมัครสมาชิกเรียบร้อยแล้ว!
          </h2>
          <div className="mt-2">
            {savedResult.approvalStatus === 'pending_approval' ? (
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
        <div className="bg-slate-50 rounded-xl p-4 text-sm grid grid-cols-2 gap-3 text-left">
          <div>
            <div className="text-xs text-slate-400">เลขที่สมาชิก / Member ID</div>
            <div className="font-mono font-bold text-slate-800">{savedResult.memberCode}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">เลขที่สัญญา / Contract No.</div>
            <div className="font-mono font-bold text-slate-800">{savedResult.contractNo}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {savedResult.approvalStatus === 'pending_approval' ? (
            <div className="w-full text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              🔒 เอกสารอยู่ระหว่างรอ Manager อนุมัติ — จะพิมพ์/Export PDF ได้หลังจาก Manager กด Approve แล้ว
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSaved(savedResult.membershipId)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EF5B2B] text-white font-semibold text-sm hover:bg-[#D94B1F] transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              พิมพ์ใบสมัคร / Print PDF
            </button>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
          >
            สมัครสมาชิกรายใหม่ / New Form
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EF5B2B]/10 text-[#EF5B2B] mb-1">
              NEW MEMBERSHIP APPLICATION
            </span>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              ใบสมัครสมาชิกฟิตเนส / Membership Application Form
            </h1>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-sm w-full lg:w-auto">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500">
                เลขที่สมาชิก / Member ID
              </label>
              <input
                type="text"
                value={memberCode}
                onChange={(e) => setMemberCode(e.target.value)}
                className="mt-1 w-full lg:w-32 px-2.5 py-2 sm:py-1.5 rounded-lg border border-slate-300 font-mono text-sm font-semibold text-[#EF5B2B]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500">
                เลขที่สัญญา / Contract No.
              </label>
              <input
                type="text"
                value={contractNo}
                onChange={(e) => setContractNo(e.target.value)}
                className="mt-1 w-full lg:w-28 px-2.5 py-2 sm:py-1.5 rounded-lg border border-slate-300 font-mono text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500">
                ที่ปรึกษา / Consultant
              </label>
              <input
                type="text"
                value={consultant}
                onChange={(e) => setConsultant(e.target.value)}
                placeholder="เช่น Tang"
                className="mt-1 w-full lg:w-32 px-2.5 py-2 sm:py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Section 1: Member Info */}
        <div className="mt-5">
          <div className="bg-[#EF5B2B] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg mb-4">
            1. ข้อมูลผู้สมัครสมาชิก / Member Information
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ชื่อ / First Name <span className="text-rose-500">*</span>
              </label>
              <input
                required
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#EF5B2B]/30 focus:border-[#EF5B2B] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                นามสกุล / Last Name <span className="text-rose-500">*</span>
              </label>
              <input
                required
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#EF5B2B]/30 focus:border-[#EF5B2B] outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                วัน/เดือน/ปีเกิด (พ.ศ.) / Date of Birth (Thai BE)
              </label>
              <ThaiDatePicker value={dob} onChange={setDob} minYearBE={2480} maxYearBE={2570} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                เพศ / Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="ชาย">ชาย / Male</option>
                <option value="หญิง">หญิง / Female</option>
                <option value="อื่นๆ">อื่นๆ / Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                บัตรประจำตัวประชาชน / National ID
              </label>
              <input
                type="text"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="13 หลัก / 13 digits"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                โทรศัพท์มือถือ / Mobile Phone
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="08X-XXX-XXXX"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                โทรศัพท์บ้าน/ที่ทำงาน / Home/Work
              </label>
              <input
                type="tel"
                value={homeWorkPhone}
                onChange={(e) => setHomeWorkPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ที่อยู่ / Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="บ้านเลขที่ หมู่ ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                อีเมล / Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                บุคคลที่สามารถติดต่อได้ฉุกเฉิน / Emergency Contact
              </label>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                เบอร์โทรฉุกเฉิน / Emergency Phone
              </label>
              <input
                type="tel"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-600 mb-2">
              ช่องทางที่ประสงค์ให้ติดต่อกลับ / Preferred Contact Channels:
            </div>
            <div className="flex flex-wrap gap-3">
              {CONTACT_PREF_OPTIONS.map((opt) => (
                <label
                  key={opt.key}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    contactPrefs.includes(opt.key)
                      ? 'bg-rose-50 border-[#EF5B2B] text-[#EF5B2B]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={contactPrefs.includes(opt.key)}
                    onChange={() => toggleContactPref(opt.key)}
                    className="accent-[#EF5B2B]"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Membership Plan & Fees */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
        <div className="bg-[#EF5B2B] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg mb-4 flex flex-wrap items-center justify-between gap-2">
          <span>2. รายละเอียดการเป็นสมาชิก / Membership Details</span>
          <button
            type="button"
            onClick={() => setPricePopupOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/20 hover:bg-white/30 text-xs font-semibold cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5" />
            ดูตารางราคา / Price Sheet
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Plan Type */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              ประเภทสมาชิก / Membership Type (คลิกเพื่อดูราคาอัตโนมัติ)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'gym_only', title: 'Gym Only', sub: '990 – 1,190 ฿/เดือน' },
                  { id: 'gym_unlimited', title: 'Gym Unlimited', sub: '1,290 – 1,490 ฿/เดือน' },
                  { id: 'full_access_plus_pt', title: 'Full Access Plus PT', sub: '1/3/6/12 เดือน หรือ 10/20 ครั้ง' },
                  { id: 'free_pt_member', title: 'ฟรีสมาชิก (ซื้อ PT ครั้งแรก)', sub: '20/30/50 ชม. → ฟรี 2/3/5 เดือน (0 ฿)' },
                  { id: 'gym_pass', title: 'Class Pass', sub: '5 ครั้ง 1,500 ฿ • 10 ครั้ง 2,500 ฿ (รวม VAT)' },
                  { id: 'corporate', title: 'Corporate (1 ปี)', sub: 'ไม่ระบุชื่อ 1,500 • ระบุชื่อ 1,100 ฿/คน' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPlanCard(p.id)}
                  className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer ${
                    planCategory === p.id
                      ? 'border-[#EF5B2B] bg-rose-50/70'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="font-bold text-sm text-slate-900">{p.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{p.sub}</div>
                </button>
              ))}
            </div>

            {/* Sub-options based on selected plan */}
            {(planCategory === 'gym_only' || planCategory === 'gym_unlimited') && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  ระยะเวลาสัญญา / Contract Duration (ก่อน VAT 7%)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[3, 6, 12].map((m) => {
                    const rate = GYM_MONTHLY_RATES[planCategory][m];
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDurationMonths(m)}
                        className={`py-2.5 px-2 rounded-xl border-2 flex flex-col items-center justify-center min-h-[58px] transition-all cursor-pointer ${
                          durationMonths === m
                            ? 'border-[#EF5B2B] bg-[#EF5B2B] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="font-bold text-xs sm:text-sm whitespace-nowrap">{m} เดือน</div>
                        <div className={`text-[11px] whitespace-nowrap ${durationMonths === m ? 'text-rose-100' : 'text-slate-500'}`}>
                          {rate.toLocaleString()}/ด.
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {planCategory === 'full_access_plus_pt' && (
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <label className="block text-xs font-bold text-indigo-900">
                  เลือกแพ็กเกจ Full Access Plus PT
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {FULL_ACCESS_PT_OPTIONS.map((opt) => {
                    const { total } = calcVat(opt.priceBeforeVat);
                    const active = fullAccessId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFullAccessId(opt.id)}
                        className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#EF5B2B] bg-[#EF5B2B] text-white'
                            : 'border-indigo-200 bg-white text-slate-800'
                        }`}
                      >
                        <div className="font-bold text-xs">{opt.label}</div>
                        <div className={`text-[11px] ${active ? 'text-rose-100' : 'text-slate-500'}`}>
                          {opt.priceBeforeVat.toLocaleString()} + VAT = {total.toLocaleString()} ฿
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {planCategory === 'free_pt_member' && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <label className="block text-xs font-bold text-emerald-900">
                  ฟรีเมมเบอร์ Gym Unlimited (สำหรับลูกค้าซื้อ PT ครั้งแรก — ราคา 0 บาท)
                </label>
                <div className="space-y-2">
                  {FREE_PT_MEMBER_OPTIONS.map((opt) => (
                    <button
                      key={opt.hours}
                      type="button"
                      onClick={() => setFreePtHours(opt.hours)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border-2 text-xs font-bold transition-all cursor-pointer ${
                        freePtHours === opt.hours
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-emerald-200 bg-white text-emerald-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {planCategory === 'gym_pass' && (
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <label className="block text-xs font-bold text-amber-900">
                  เลือกจำนวนครั้ง Class Pass (ราคารวม VAT 7% แล้ว)
                </label>
                <div className="flex gap-3">
                  {[5, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPassSessionsTotal(n)}
                      className={`flex-1 py-2.5 px-2 rounded-xl font-bold text-sm border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
                        passSessionsTotal === n
                          ? 'border-[#EF5B2B] bg-[#EF5B2B] text-white'
                          : 'border-amber-300 bg-white text-amber-900'
                      }`}
                    >
                      <span>{n} ครั้ง</span>
                      <span
                        className={`text-xs font-mono ${
                          passSessionsTotal === n ? 'text-rose-100' : 'text-amber-700'
                        }`}
                      >
                        {CLASS_PASS_PRICES[n].toLocaleString()} ฿ (รวม VAT)
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {planCategory === 'corporate' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 gap-2">
                  {CORPORATE_PLANS.map((cp) => (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => setCorporatePlanId(cp.id)}
                      className={`text-left px-3 py-2.5 rounded-xl border-2 text-xs font-semibold cursor-pointer ${
                        corporatePlanId === cp.id
                          ? 'border-[#EF5B2B] bg-[#EF5B2B] text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {cp.label} — คนละ {cp.ratePerPerson.toLocaleString()} บาท + VAT 7%
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      จำนวนคน / Number of Members (คน)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={corporateCountInput}
                      onChange={(e) =>
                        setCorporateCountInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      placeholder="เช่น 10"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#EF5B2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      ชื่อองค์กร / Company Name
                    </label>
                    <input
                      type="text"
                      value={corporateName}
                      onChange={(e) => setCorporateName(e.target.value)}
                      placeholder="ชื่อบริษัท / องค์กร"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>
                <div className="text-xs text-slate-600 bg-white rounded-lg px-3 py-2 border border-slate-200">
                  คำนวณอัตโนมัติ: <strong>{corporateCount} คน</strong> ×{' '}
                  <strong>
                    {(
                      CORPORATE_PLANS.find((c) => c.id === corporatePlanId)?.ratePerPerson || 0
                    ).toLocaleString()}{' '}
                    ฿
                  </strong>{' '}
                  ={' '}
                  <strong className="text-[#EF5B2B] font-mono">
                    {(
                      corporateCount *
                      (CORPORATE_PLANS.find((c) => c.id === corporatePlanId)?.ratePerPerson || 0)
                    ).toLocaleString()}{' '}
                    ฿ + VAT 7%
                  </strong>
                </div>
              </div>
            )}

            {/* Thai BE Start / End Date */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  วันเริ่มต้นสมาชิกภาพ (พ.ศ.) / Start Date
                </label>
                <ThaiDatePicker value={startDate} onChange={setStartDate} minYearBE={2567} maxYearBE={2575} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  วันสิ้นสุดสมาชิกภาพ (พ.ศ.) / End Date
                </label>
                <ThaiDatePicker value={endDate} onChange={setEndDate} minYearBE={2567} maxYearBE={2576} />
              </div>
            </div>
          </div>

          {/* Right: Fees, Installments & VAT */}
          <div className="space-y-3 bg-slate-50 rounded-xl p-3.5 sm:p-4 border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                ค่าใช้จ่ายวันทำสัญญา / Contract Fees (แก้ไขได้)
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={priceIncludesVat}
                  onChange={(e) => setPriceIncludesVat(e.target.checked)}
                  className="accent-[#EF5B2B]"
                />
                รวม VAT 7% แล้ว
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  ค่าบริการเหมาจ่าย / Lump Sum (บาท)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={lumpSumFee}
                  onChange={(e) => setLumpSumFee(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  อัตราต่อเดือน / Monthly Rate (บาท)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  ถึงกำหนดชำระเดือนนี้ / Prorated
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={proratedFee}
                  onChange={(e) => setProratedFee(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  โปรแกรม Health Check (บาท)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={healthCheckFee}
                  onChange={(e) => setHealthCheckFee(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
            </div>

            {/* Installment selector */}
            {allowedInstallments.length > 1 && (
              <div className="bg-white rounded-xl p-3 border border-indigo-200 space-y-2">
                <div className="text-xs font-bold text-indigo-900">
                  รูปแบบการชำระเงิน / เลือกผ่อนชำระ (Installment)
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
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {n === 1 ? 'ชำระเต็มจำนวน (1 งวด)' : `ผ่อนชำระ ${n} งวด`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-1 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>ยอดก่อน VAT / Subtotal</span>
                <span className="font-mono">{formatBaht(subtotal)} ฿</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>ภาษีมูลค่าเพิ่ม / VAT 7%</span>
                <span className="font-mono">{formatBaht(vatAmount)} ฿</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 text-base pt-1 border-t border-slate-100">
                <span>ยอดรวมสัญญา / Total (incl. VAT)</span>
                <span className="font-mono text-[#EF5B2B]">{formatBaht(totalContractAmount)} ฿</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ชำระจริงวันทำสัญญา (งวดที่ 1)
              </label>
              <input
                type="number"
                step="0.01"
                value={paidOnContractDate}
                onChange={(e) => setPaidOnContractDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">
                หมายเหตุการแบ่งชำระ / Installment Note
              </label>
              <input
                type="text"
                value={installmentNote}
                onChange={(e) => setInstallmentNote(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Payment */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="bg-[#EF5B2B] text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-lg">
          3. รูปแบบการชำระเงิน / Payment Method
        </div>

        <div className="flex flex-wrap gap-2.5">
          {[
            { id: 'transfer', label: 'โอนเงิน / QR Transfer' },
            { id: 'cash', label: 'เงินสด / Cash' },
            { id: 'credit_card', label: 'บัตรเครดิต / Credit Card' },
          ].map((pm) => (
            <button
              key={pm.id}
              type="button"
              onClick={() => setPaymentMethod(pm.id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                paymentMethod === pm.id
                  ? 'border-[#EF5B2B] bg-rose-50 text-[#EF5B2B]'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {pm.label}
            </button>
          ))}
        </div>

        {paymentMethod === 'credit_card' && (
          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                เพื่อความปลอดภัย (PCI-DSS) ระบบจะบันทึกเฉพาะ <strong>เลขท้าย 4 หลัก</strong> และชื่อเจ้าของบัตรเท่านั้น
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ประเภทบัตร</label>
                <select
                  value={cardBrand}
                  onChange={(e) => setCardBrand(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="">-- เลือก --</option>
                  <option value="VISA">VISA</option>
                  <option value="Master">MasterCard</option>
                  <option value="Amex">AMEX</option>
                  <option value="Diners">Diners</option>
                  <option value="Other">อื่นๆ / Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อเจ้าของบัตร</label>
                <input
                  type="text"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">เลขท้าย 4 หลัก</label>
                <input
                  type="text"
                  maxLength={4}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="1234"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">วันหมดอายุ (MM/YY)</label>
                <input
                  type="text"
                  maxLength={5}
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  placeholder="MM/YY"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 4: PAR-Q */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-3">
        <div className="bg-[#EF5B2B] text-white text-sm font-bold px-3.5 py-1.5 rounded-lg">
          4. การประเมินสุขภาพทางด้านร่างกายเบื้องต้น / Health Screening (PAR-Q)
        </div>
        <div className="divide-y divide-slate-100">
          {PARQ_QUESTIONS.map((q, idx) => (
            <div
              key={idx}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="text-sm text-slate-700">
                <span className="font-semibold text-slate-400 mr-2">{idx + 1}.</span>
                {q}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setParq(idx, true)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    parqAnswers[idx]
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  ใช่ / Yes
                </button>
                <button
                  type="button"
                  onClick={() => setParq(idx, false)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    !parqAnswers[idx]
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  ไม่ใช่ / No
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 5: Consent & Signatures */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
          <strong className="text-[#EF5B2B]">คำยินยอมสมาชิก :</strong>{' '}
          ผม/ดิฉันได้รับทราบและยอมรับถึงรายละเอียดของข้อกำหนดและเงื่อนไขทั้งหมดข้างต้นเป็นที่เรียบร้อยแล้ว
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
              <div className="text-sm font-bold text-amber-900">
                ⏳ Pending Final Approval
              </div>
              <div className="text-xs text-amber-800">
                เมื่อแอดมินบันทึกแล้ว เอกสารจะส่งไปที่หน้า <strong>"รออนุมัติ (Manager Approval)"</strong> เพื่อให้ผู้จัดการฟิตเนสตรวจสอบ แก้ไข และเซ็นอนุมัติขั้นสุดท้าย
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ลงนาม (พ.ศ.) / Date
            </label>
            <ThaiDatePicker value={signedDate} onChange={setSignedDate} minYearBE={2567} maxYearBE={2575} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ให้ข้อมูลและต้อนรับโดย (แอดมิน)
            </label>
            <input
              type="text"
              value={receptionBy}
              onChange={(e) => setReceptionBy(e.target.value)}
              placeholder="ชื่อแอดมินผู้รับเรื่อง"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ชื่อผู้จัดการฟิตเนส / Fitness Manager
            </label>
            <input
              type="text"
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              placeholder="ชื่อผู้จัดการ"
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

      <div className="flex justify-end gap-3">
        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#EF5B2B] text-white font-bold text-sm hover:bg-[#D94B1F] disabled:opacity-60 shadow-sm transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving
            ? 'กำลังบันทึก...'
            : role === 'manager'
            ? 'บันทึกใบสมัคร / Save Application'
            : 'บันทึกและส่งให้ผู้จัดการอนุมัติ / Save & Send for Approval'}
        </button>
      </div>

      {/* Price Sheet Pop-up Modal */}
      {pricePopupOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  ตารางราคาสมาชิก ELITEFIT — {planLabel(planCategory)}
                </h3>
                <p className="text-xs text-slate-500">
                  คลิกที่แพ็กเกจเพื่อดึงราคาเข้าแบบฟอร์มอัตโนมัติ (* ราคายังไม่รวม VAT 7%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPricePopupOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(planCategory === 'gym_only' || planCategory === 'gym_unlimited') && (
              <div className="space-y-2">
                {[3, 6, 12].map((m) => {
                  const rate = GYM_MONTHLY_RATES[planCategory][m];
                  const sub = rate * m;
                  const { total } = calcVat(sub);
                  const maxInst = m === 3 ? 2 : m === 6 ? 3 : 6;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setDurationMonths(m);
                        setPricePopupOpen(false);
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-slate-200 hover:border-[#EF5B2B] hover:bg-rose-50/40 transition-all cursor-pointer text-left"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {planLabel(planCategory)} — {m} เดือน
                        </div>
                        <div className="text-xs text-slate-500">
                          {rate.toLocaleString()} บาท/เดือน • ผ่อนได้สูงสุด {maxInst} งวด
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-[#EF5B2B]">
                          {sub.toLocaleString()} ฿ + VAT 7%
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          รวม {formatBaht(total)} ฿
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {planCategory === 'full_access_plus_pt' && (
              <div className="space-y-2">
                {FULL_ACCESS_PT_OPTIONS.map((opt) => {
                  const { total } = calcVat(opt.priceBeforeVat);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setFullAccessId(opt.id);
                        setPricePopupOpen(false);
                      }}
                      className="w-full flex items-center justify-between p-3.5 rounded-xl border-2 border-slate-200 hover:border-[#EF5B2B] hover:bg-rose-50/40 transition-all cursor-pointer text-left"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          Gym Full Access Plus PT — {opt.label}
                        </div>
                        <div className="text-xs text-slate-500">
                          {opt.maxInstallments > 1
                            ? `แบ่งชำระได้ ${opt.maxInstallments} งวด`
                            : 'ชำระเต็มจำนวน'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-[#EF5B2B]">
                          {opt.priceBeforeVat.toLocaleString()} + VAT 7%
                        </div>
                        <div className="text-xs font-mono text-slate-500">
                          = {formatBaht(total)} ฿
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {planCategory === 'free_pt_member' && (
              <div className="space-y-2">
                {FREE_PT_MEMBER_OPTIONS.map((opt) => (
                  <button
                    key={opt.hours}
                    type="button"
                    onClick={() => {
                      setFreePtHours(opt.hours);
                      setPricePopupOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50 transition-all cursor-pointer text-left"
                  >
                    <div>
                      <div className="font-bold text-emerald-950">{opt.label}</div>
                      <div className="text-xs text-emerald-700">
                        สำหรับลูกค้าซื้อแพ็ก Personal Training ครั้งแรก (เปิดรหัสสมาชิกฟรี)
                      </div>
                    </div>
                    <div className="font-mono font-bold text-emerald-700 text-lg">0.00 ฿</div>
                  </button>
                ))}
              </div>
            )}

            {planCategory === 'gym_pass' && (
              <div className="space-y-2">
                {[5, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setPassSessionsTotal(n);
                      setPricePopupOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-amber-200 hover:border-[#EF5B2B] hover:bg-amber-50/40 transition-all cursor-pointer text-left"
                  >
                    <div>
                      <div className="font-bold text-slate-900">Class Pass — {n} ครั้ง</div>
                      <div className="text-xs text-slate-500">ราคารวม VAT 7% เรียบร้อยแล้ว</div>
                    </div>
                    <div className="font-mono font-bold text-[#EF5B2B] text-base">
                      {CLASS_PASS_PRICES[n].toLocaleString()}.00 ฿
                    </div>
                  </button>
                ))}
              </div>
            )}

            {planCategory === 'corporate' && (
              <div className="space-y-2">
                {CORPORATE_PLANS.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => {
                      setCorporatePlanId(cp.id);
                      setPricePopupOpen(false);
                    }}
                    className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-slate-200 hover:border-[#EF5B2B] transition-all cursor-pointer text-left"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{cp.label}</div>
                      <div className="text-xs text-slate-500">ระบุจำนวนคนในหน้าฟอร์มเพื่อคำนวณยอดรวม</div>
                    </div>
                    <div className="font-mono font-bold text-[#EF5B2B]">
                      {cp.ratePerPerson.toLocaleString()} ฿ / คน + VAT 7%
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </form>
  );
};
