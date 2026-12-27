import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, Save, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import {
  CONTACT_PREF_OPTIONS,
  PARQ_QUESTIONS,
  addMonthsIso,
  calcVat,
  formatBaht,
  formatThaiDate,
  todayIso,
} from '../types';
import { SignaturePad } from './SignaturePad';

interface Props {
  onSaved: (membershipId: number) => void;
}

export const MembershipForm: React.FC<Props> = ({ onSaved }) => {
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
  const [planCategory, setPlanCategory] = useState<
    'gym_only' | 'gym_unlimited' | 'gym_pass' | 'corporate'
  >('gym_only');
  const [durationMonths, setDurationMonths] = useState<number>(3);
  const [passSessionsTotal, setPassSessionsTotal] = useState<number>(5);
  const [corporateType, setCorporateType] = useState('');
  const [corporateName, setCorporateName] = useState('');

  // Fees & Dates
  const [proratedFee, setProratedFee] = useState<string>('');
  const [monthlyFee, setMonthlyFee] = useState<string>('');
  const [lumpSumFee, setLumpSumFee] = useState<string>('');
  const [healthCheckFee, setHealthCheckFee] = useState<string>('');
  const [priceIncludesVat, setPriceIncludesVat] = useState<boolean>(false);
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

  useEffect(() => {
    if (planCategory !== 'gym_pass' && startDate && durationMonths) {
      setEndDate(addMonthsIso(startDate, durationMonths));
    }
  }, [startDate, durationMonths, planCategory]);

  // Calculate subtotal, VAT 7%, total
  const rawSum =
    (parseFloat(proratedFee) || 0) +
    (parseFloat(lumpSumFee) || 0) +
    (parseFloat(healthCheckFee) || 0) +
    (parseFloat(lumpSumFee) ? 0 : parseFloat(monthlyFee) || 0);

  const subtotal = priceIncludesVat ? Math.round((rawSum / 1.07) * 100) / 100 : rawSum;
  const { vat: vatAmount, total: totalContractAmount } = priceIncludesVat
    ? { vat: Math.round((rawSum - subtotal) * 100) / 100, total: rawSum }
    : calcVat(subtotal);

  const toggleContactPref = (key: string) => {
    setContactPrefs((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const setParq = (idx: number, val: boolean) => {
    setParqAnswers((prev) => prev.map((v, i) => (i === idx ? val : v)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!firstName.trim() || !lastName.trim()) {
      setError('กรุณากรอกชื่อและนามสกุลสมาชิก / Please enter first and last name');
      return;
    }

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
          duration_months: planCategory === 'gym_pass' ? null : durationMonths,
          pass_sessions_total: planCategory === 'gym_pass' ? passSessionsTotal : null,
          corporate_type: planCategory === 'corporate' ? corporateType : null,
          corporate_name: planCategory === 'corporate' ? corporateName : null,
          prorated_fee: parseFloat(proratedFee) || 0,
          monthly_fee: parseFloat(monthlyFee) || 0,
          lump_sum_fee: parseFloat(lumpSumFee) || 0,
          health_check_fee: parseFloat(healthCheckFee) || 0,
          subtotal,
          vat_amount: vatAmount,
          total_contract_amount: totalContractAmount,
          paid_on_contract_date: parseFloat(paidOnContractDate) || totalContractAmount,
          installment_note: installmentNote,
          start_date: startDate,
          end_date: planCategory === 'gym_pass' ? endDate || null : endDate,
          first_billing_day: firstBillingDay ? parseInt(firstBillingDay, 10) : null,
          payment_method: paymentMethod,
          card_brand: cardBrand || null,
          cardholder_name: cardholderName || null,
          card_last4: cardLast4 || null,
          card_expiry: cardExpiry || null,
          member_signature: memberSignature || null,
          manager_signature: managerSignature || null,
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
          <p className="text-sm text-slate-500 mt-1">
            Membership application saved successfully.
          </p>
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
          <button
            type="button"
            onClick={() => onSaved(savedResult.membershipId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E85349] text-white font-semibold text-sm hover:bg-[#d64339] transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            พิมพ์ใบสมัคร / Print PDF
          </button>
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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E85349]/10 text-[#E85349] mb-1">
              NEW MEMBERSHIP APPLICATION
            </span>
            <h1 className="text-xl font-bold text-slate-900">
              ใบสมัครสมาชิกฟิตเนส / Membership Application Form
            </h1>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500">
                เลขที่สมาชิก / Member ID
              </label>
              <input
                type="text"
                value={memberCode}
                onChange={(e) => setMemberCode(e.target.value)}
                className="mt-1 w-32 px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-sm font-semibold text-[#E85349]"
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
                className="mt-1 w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-sm font-semibold"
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
                className="mt-1 w-32 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Section 1: Member Info */}
        <div className="mt-5">
          <div className="bg-[#E85349] text-white text-sm font-bold px-3.5 py-1.5 rounded-lg mb-4">
            1. ข้อมูลผู้เป็นสมาชิกสถานให้บริการออกกำลังกาย / Member Information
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#E85349]/30 focus:border-[#E85349] outline-none"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#E85349]/30 focus:border-[#E85349] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                วัน/เดือน/ปีเกิด / Date of Birth
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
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

            <div className="md:col-span-4">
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
                      ? 'bg-rose-50 border-[#E85349] text-[#E85349]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={contactPrefs.includes(opt.key)}
                    onChange={() => toggleContactPref(opt.key)}
                    className="accent-[#E85349]"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Membership Plan & Fees */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="bg-[#E85349] text-white text-sm font-bold px-3.5 py-1.5 rounded-lg mb-4 flex items-center justify-between">
          <span>2. รายละเอียดการเป็นสมาชิก / Membership Details</span>
          <span className="text-xs font-normal opacity-90">* VAT 7%</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Plan Type */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              ประเภทสมาชิก / Membership Type
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'gym_only', title: 'Gym Only', sub: 'สัญญา 3 / 6 / 12 เดือน' },
                  { id: 'gym_unlimited', title: 'Gym Unlimited', sub: 'สัญญา 3 / 6 / 12 เดือน' },
                  { id: 'gym_pass', title: 'Gym Pass', sub: 'รายครั้ง 5 หรือ 10 ครั้ง' },
                  { id: 'corporate', title: 'Corporate', sub: 'สมาชิกนิติบุคคล / องค์กร' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlanCategory(p.id)}
                  className={`text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                    planCategory === p.id
                      ? 'border-[#E85349] bg-rose-50/70'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="font-bold text-sm text-slate-900">{p.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{p.sub}</div>
                </button>
              ))}
            </div>

            {planCategory === 'gym_pass' ? (
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <label className="block text-xs font-bold text-amber-900">
                  เลือกจำนวนครั้ง / Select Gym Pass Visits
                </label>
                <div className="flex gap-3">
                  {[5, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPassSessionsTotal(n)}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-sm border-2 transition-all cursor-pointer ${
                        passSessionsTotal === n
                          ? 'border-[#E85349] bg-[#E85349] text-white'
                          : 'border-amber-300 bg-white text-amber-900'
                      }`}
                    >
                      {n} ครั้ง / {n} Visits
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  ระยะเวลาสัญญา / Contract Duration
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[3, 6, 12].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDurationMonths(m)}
                      className={`py-2.5 rounded-xl font-bold text-sm border-2 transition-all cursor-pointer ${
                        durationMonths === m
                          ? 'border-[#E85349] bg-[#E85349] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {m} เดือน / {m}M
                    </button>
                  ))}
                </div>
              </div>
            )}

            {planCategory === 'corporate' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Corporate ประเภท
                  </label>
                  <input
                    type="text"
                    value={corporateType}
                    onChange={(e) => setCorporateType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  วันเริ่มต้นสมาชิกภาพ / Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <div className="text-[11px] text-slate-400 mt-0.5">
                  พ.ศ.: {formatThaiDate(startDate)}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  วันสิ้นสุดสมาชิกภาพ / End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <div className="text-[11px] text-slate-400 mt-0.5">
                  พ.ศ.: {formatThaiDate(endDate)}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Fees & VAT */}
          <div className="space-y-3 bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                ค่าใช้จ่ายวันทำสัญญา / Contract Fees (THB)
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={priceIncludesVat}
                  onChange={(e) => setPriceIncludesVat(e.target.checked)}
                  className="accent-[#E85349]"
                />
                ราคานี้รวม VAT 7% แล้ว
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  ค่าบริการเหมาจ่าย / Lump Sum (บาท)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={lumpSumFee}
                  onChange={(e) => setLumpSumFee(e.target.value)}
                  placeholder="เช่น 3570"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  ค่าบริการรายเดือนต่อไป / Monthly (บาท)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  ถึงกำหนดชำระเดือนนี้ / Prorated (บาท)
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
                <span className="font-mono text-[#E85349]">{formatBaht(totalContractAmount)} ฿</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ชำระจริงในวันทำสัญญา (บาท)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={paidOnContractDate}
                  onChange={(e) => setPaidOnContractDate(e.target.value)}
                  placeholder={totalContractAmount ? String(totalContractAmount) : '0.00'}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  วันเรียกเก็บเงินทุกวันที่ (ถ้ามี)
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={firstBillingDay}
                  onChange={(e) => setFirstBillingDay(e.target.value)}
                  placeholder="เช่น 13"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">
                หมายเหตุการแบ่งชำระ / Installment Note
              </label>
              <input
                type="text"
                value={installmentNote}
                onChange={(e) => setInstallmentNote(e.target.value)}
                placeholder="เช่น แบ่งชำระ 2 งวด งวดที่ 1 = 1,909.95, งวดที่ 2 = 1,909.95"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Payment / Credit Card Auto-Debit (PCI-Safe) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="bg-[#E85349] text-white text-sm font-bold px-3.5 py-1.5 rounded-lg">
          3. การชำระเงิน / ชำระรายเดือนผ่านบัตรเครดิต (Payment & Optional Auto-Debit)
        </div>

        <div className="flex flex-wrap gap-2.5">
          {[
            { id: 'transfer', label: 'โอนเงิน / QR Transfer' },
            { id: 'cash', label: 'เงินสด / Cash' },
            { id: 'credit_card', label: 'บัตรเครดิต / Credit Card' },
            { id: 'auto_debit', label: 'หักบัตรเครดิตรายเดือนอัตโนมัติ / Auto-Debit' },
          ].map((pm) => (
            <button
              key={pm.id}
              type="button"
              onClick={() => setPaymentMethod(pm.id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                paymentMethod === pm.id
                  ? 'border-[#E85349] bg-rose-50 text-[#E85349]'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {pm.label}
            </button>
          ))}
        </div>

        {(paymentMethod === 'credit_card' || paymentMethod === 'auto_debit') && (
          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                เพื่อความปลอดภัย (PCI-DSS) ระบบจะบันทึกเฉพาะ <strong>เลขท้าย 4 หลัก</strong> และชื่อเจ้าของบัตรเท่านั้น ไม่เก็บหมายเลขบัตรเต็มลงฐานข้อมูล
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  ประเภทบัตร / Card Type
                </label>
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
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  ชื่อเจ้าของบัตร / Cardholder Name
                </label>
                <input
                  type="text"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  เลขท้าย 4 หลัก / Last 4 Digits
                </label>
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
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  วันหมดอายุ / Expiry (MM/YY)
                </label>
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

      {/* Section 4: PAR-Q Health Screening */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
        <div className="bg-[#E85349] text-white text-sm font-bold px-3.5 py-1.5 rounded-lg">
          4. การประเมินสุขภาพทางด้านร่างกายเบื้องต้น / Health Screening (PAR-Q)
        </div>
        <p className="text-xs text-slate-500">
          กรุณาอ่านคำถามทั้งหมดอย่างละเอียด และตอบตามความเป็นจริง (Please answer truthfully)
        </p>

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
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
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
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
          <strong className="text-[#E85349]">คำยินยอมสมาชิก :</strong>{' '}
          ผม/ดิฉันได้รับทราบและยอมรับถึงรายละเอียดของข้อกำหนดและเงื่อนไขทั้งหมดข้างต้นเป็นที่เรียบร้อยแล้ว
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SignaturePad
            label="ลายเซ็นสมาชิก / Member Signature"
            value={memberSignature}
            onChange={setMemberSignature}
          />
          <SignaturePad
            label="ลายเซ็นผู้จัดการฟิตเนส / Fitness Manager Signature"
            value={managerSignature}
            onChange={setManagerSignature}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ลงนาม / Date
            </label>
            <input
              type="date"
              value={signedDate}
              onChange={(e) => setSignedDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ให้ข้อมูลและต้อนรับโดย / Reception
            </label>
            <input
              type="text"
              value={receptionBy}
              onChange={(e) => setReceptionBy(e.target.value)}
              placeholder="ชื่อพนักงาน"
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
          className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#E85349] text-white font-bold text-sm hover:bg-[#d64339] disabled:opacity-60 shadow-sm transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'กำลังบันทึก...' : 'บันทึกใบสมัครสมาชิก / Save Application'}
        </button>
      </div>
    </form>
  );
};
