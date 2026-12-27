import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, Save } from 'lucide-react';
import { api } from '../api';
import type { Member } from '../types';
import {
  PT_PACKAGES,
  PT_TERMS,
  addDaysIso,
  calcVat,
  formatBaht,
  formatThaiDate,
  todayIso,
} from '../types';
import { MemberPicker } from './MemberPicker';
import { SignaturePad } from './SignaturePad';

interface Props {
  preselectMemberId?: number | null;
  onSaved: (ptId: number) => void;
}

export const PtForm: React.FC<Props> = ({ preselectMemberId, onSaved }) => {
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [agreementNo, setAgreementNo] = useState('');

  const [trainer1Name, setTrainer1Name] = useState('');
  const [trainer1Grading, setTrainer1Grading] = useState('Personal');
  const [trainer2Name, setTrainer2Name] = useState('');
  const [trainer2Grading, setTrainer2Grading] = useState('');

  const [packageGroup, setPackageGroup] = useState<'new_member' | 'value' | 'freedom' | 'custom'>(
    'value'
  );
  const [packageName, setPackageName] = useState('VALUE 10');
  const [sessionsTotal, setSessionsTotal] = useState<number>(10);
  const [durationDays, setDurationDays] = useState<number>(45);

  const [purchaseDate, setPurchaseDate] = useState(todayIso());
  const [expiryDate, setExpiryDate] = useState(addDaysIso(todayIso(), 45));

  const [priceBeforeVat, setPriceBeforeVat] = useState<string>('8500');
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
  const [savedRes, setSavedRes] = useState<{ id: number; agreementNo: string } | null>(null);

  useEffect(() => {
    api
      .getNextCodes()
      .then((c) => setAgreementNo(c.ptAgreementNo))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (purchaseDate && durationDays > 0) {
      setExpiryDate(addDaysIso(purchaseDate, durationDays));
    }
  }, [purchaseDate, durationDays]);

  const selectPreset = (
    group: 'new_member' | 'value' | 'freedom',
    pkg: { name: string; sessions: number; days: number }
  ) => {
    setPackageGroup(group);
    setPackageName(pkg.name);
    setSessionsTotal(pkg.sessions);
    setDurationDays(pkg.days);
  };

  const priceNum = parseFloat(priceBeforeVat) || 0;
  const { vat: vatAmount, total: totalPrice } = calcVat(priceNum);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedMember) {
      setError('กรุณาเลือกสมาชิกก่อน / Please select a member first');
      return;
    }

    setSaving(true);
    try {
      const res = await api.createPtAgreement({
        agreement_no: agreementNo,
        member_id: selectedMember.id,
        trainer1_name: trainer1Name,
        trainer1_grading: trainer1Grading,
        trainer2_name: trainer2Name,
        trainer2_grading: trainer2Grading,
        package_group: packageGroup,
        package_name: packageName,
        sessions_total: sessionsTotal,
        duration_days: durationDays,
        purchase_date: purchaseDate,
        expiry_date: expiryDate,
        price_before_vat: priceNum,
        vat_amount: vatAmount,
        total_price: totalPrice,
        payment_status: paymentStatus,
        payment_date: paymentDate,
        consultant,
        reception_by: receptionBy,
        manager_name: managerName,
        member_signature: memberSignature || null,
        manager_signature: managerSignature || null,
        signed_date: signedDate,
      });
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
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onSaved(savedRes.id)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E85349] text-white font-semibold text-sm hover:bg-[#d64339] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            พิมพ์สัญญา PT / Print PDF
          </button>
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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E85349]/10 text-[#E85349] mb-1">
              PERSONAL TRAINING MEMBER AGREEMENT
            </span>
            <h1 className="text-xl font-bold text-slate-900">
              สัญญาซื้อแพ็กเกจครูฝึกส่วนตัว / Personal Training Agreement
            </h1>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500">
              เลขที่สัญญา / Agreement No.
            </label>
            <input
              type="text"
              value={agreementNo}
              onChange={(e) => setAgreementNo(e.target.value)}
              className="mt-1 w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-sm font-bold text-[#E85349]"
            />
          </div>
        </div>

        <MemberPicker
          selectedMember={selectedMember}
          onSelect={setSelectedMember}
          preselectId={preselectMemberId}
        />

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
              placeholder="Personal / Senior / Master"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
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

      {/* Package Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="bg-[#E85349] text-white text-sm font-bold px-3.5 py-1.5 rounded-lg">
          โปรแกรมของคุณคือ / SELECT PERSONAL TRAINING PACKAGE
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* New Member */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-rose-50 px-3.5 py-2 text-xs font-bold text-[#E85349] border-b border-slate-200">
              สมาชิกใหม่ / New Member
            </div>
            <div className="p-2.5 space-y-2">
              {PT_PACKAGES.new_member.map((pkg) => {
                const active = packageGroup === 'new_member' && packageName === pkg.name;
                return (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => selectPreset('new_member', pkg)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all ${
                      active
                        ? 'border-[#E85349] bg-[#E85349] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{pkg.name}</span>
                    <span>
                      {pkg.sessions} ครั้ง / {pkg.days} วัน
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Value Package */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-rose-50 px-3.5 py-2 text-xs font-bold text-[#E85349] border-b border-slate-200">
              สมาชิกปัจจุบัน — VALUE PACKAGE
            </div>
            <div className="p-2.5 grid grid-cols-2 gap-2">
              {PT_PACKAGES.value.map((pkg) => {
                const active = packageGroup === 'value' && packageName === pkg.name;
                return (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => selectPreset('value', pkg)}
                    className={`px-3 py-2.5 rounded-lg border text-center cursor-pointer transition-all ${
                      active
                        ? 'border-[#E85349] bg-[#E85349] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-sm">{pkg.sessions} ครั้ง</div>
                    <div className={`text-[11px] ${active ? 'text-rose-100' : 'text-slate-400'}`}>
                      {pkg.days} วัน / Days
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Freedom Package */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-rose-50 px-3.5 py-2 text-xs font-bold text-[#E85349] border-b border-slate-200">
              สมาชิกปัจจุบัน — FREEDOM PACKAGE
            </div>
            <div className="p-2.5 grid grid-cols-2 gap-2">
              {PT_PACKAGES.freedom.map((pkg) => {
                const active = packageGroup === 'freedom' && packageName === pkg.name;
                return (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => selectPreset('freedom', pkg)}
                    className={`px-3 py-2.5 rounded-lg border text-center cursor-pointer transition-all ${
                      active
                        ? 'border-[#E85349] bg-[#E85349] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-sm">{pkg.sessions} ครั้ง</div>
                    <div className={`text-[11px] ${active ? 'text-rose-100' : 'text-slate-400'}`}>
                      {pkg.days} วัน / Days
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Custom Hours / Sessions */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ชื่อแพ็กเกจ / Package Name
            </label>
            <input
              type="text"
              value={packageName}
              onChange={(e) => {
                setPackageGroup('custom');
                setPackageName(e.target.value);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold"
            />
          </div>
          <div className="w-36">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              จำนวนครั้ง/ชั่วโมง
            </label>
            <input
              type="number"
              min={1}
              value={sessionsTotal}
              onChange={(e) => {
                setPackageGroup('custom');
                setSessionsTotal(Math.max(1, parseInt(e.target.value, 10) || 1));
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold text-center"
            />
          </div>
          <div className="w-36">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ระยะเวลา (วัน)
            </label>
            <input
              type="number"
              min={1}
              value={durationDays}
              onChange={(e) => setDurationDays(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold text-center"
            />
          </div>
        </div>

        {/* Dates & Pricing */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ซื้อและเริ่มต้น / Start Date
            </label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="text-[11px] text-slate-400 mt-0.5">{formatThaiDate(purchaseDate)}</div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันหมดอายุ / Expiry Date
            </label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            />
            <div className="text-[11px] text-slate-400 mt-0.5">{formatThaiDate(expiryDate)}</div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ราคาก่อน VAT (บาท)
            </label>
            <input
              type="number"
              step="0.01"
              value={priceBeforeVat}
              onChange={(e) => setPriceBeforeVat(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              รวม VAT 7% (สุทธิ)
            </label>
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-sm font-mono font-bold text-[#E85349]">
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
              <option value="partial">ชำระบางส่วน / Partial</option>
              <option value="pending">รอชำระ / Pending</option>
            </select>
          </div>
        </div>
      </div>

      {/* Terms & Signatures */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div>
          <h3 className="text-sm font-bold text-[#E85349] mb-2">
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
          <SignaturePad
            label="ลายเซ็นผู้จัดการฟิตเนส / Fitness Manager Signature"
            value={managerSignature}
            onChange={setManagerSignature}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">วันที่ / Date</label>
            <input
              type="date"
              value={signedDate}
              onChange={(e) => setSignedDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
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
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ชำระเงิน / Payment Date
            </label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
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
          className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#E85349] text-white font-bold text-sm hover:bg-[#d64339] disabled:opacity-60 shadow-sm cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'กำลังบันทึก...' : 'บันทึกสัญญา PT / Save PT Agreement'}
        </button>
      </div>
    </form>
  );
};
