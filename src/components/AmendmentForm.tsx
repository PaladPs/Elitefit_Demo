import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, Save } from 'lucide-react';
import { api } from '../api';
import type { Member, Membership } from '../types';
import { addMonthsIso, calcVat, formatBaht, formatThaiDate, planLabel, todayIso } from '../types';
import { MemberPicker } from './MemberPicker';
import { SignaturePad } from './SignaturePad';

interface Props {
  preselectMemberId?: number | null;
  onSaved: (amendmentId: number) => void;
}

export const AmendmentForm: React.FC<Props> = ({ preselectMemberId, onSaved }) => {
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [selectedMembershipId, setSelectedMembershipId] = useState<number | null>(null);

  const [amendmentType, setAmendmentType] = useState<
    'recommit' | 'freeze' | 'upgrade' | 'change_plan' | 'payment_update' | 'other'
  >('recommit');
  const [otherLabel, setOtherLabel] = useState('');

  // Dates & Plan
  const [effectiveDate, setEffectiveDate] = useState(todayIso());
  const [newPlanCategory, setNewPlanCategory] = useState('gym_unlimited');
  const [newDurationMonths, setNewDurationMonths] = useState<number>(3);
  const [freezeMonths, setFreezeMonths] = useState<number>(1);
  const [freezeStartDate, setFreezeStartDate] = useState(todayIso());
  const [freezeEndDate, setFreezeEndDate] = useState(addMonthsIso(todayIso(), 1));
  const [previousEndDate, setPreviousEndDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');

  // Fees
  const [feeBeforeVat, setFeeBeforeVat] = useState<string>('');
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
  const [savedId, setSavedId] = useState<number | null>(null);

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

  // Auto-calculate dates & default label when type changes
  useEffect(() => {
    if (amendmentType === 'freeze') {
      const fEnd = addMonthsIso(freezeStartDate, freezeMonths);
      setFreezeEndDate(fEnd);
      if (previousEndDate) {
        setNewEndDate(addMonthsIso(previousEndDate, freezeMonths));
      }
      setOtherLabel(
        `Freeze Membership ${freezeMonths} Month (${formatThaiDate(freezeStartDate, true)} - ${formatThaiDate(fEnd, true)})`
      );
      if (!feeBeforeVat) setFeeBeforeVat('200');
    } else if (amendmentType === 'recommit') {
      const exp = addMonthsIso(effectiveDate, newDurationMonths);
      setNewEndDate(exp);
      setOtherLabel(`Recommit ${planLabel(newPlanCategory)} ${newDurationMonths} Month(s)`);
    } else if (amendmentType === 'upgrade' || amendmentType === 'change_plan') {
      setOtherLabel('');
    }
  }, [
    amendmentType,
    freezeStartDate,
    freezeMonths,
    previousEndDate,
    effectiveDate,
    newPlanCategory,
    newDurationMonths,
  ]);

  const feeNum = parseFloat(feeBeforeVat) || 0;
  const { vat: vatAmount, total: totalAmount } = calcVat(feeNum);

  const autoFillDetails = () => {
    if (amendmentType === 'freeze') {
      setDetails(
        `Freeze Membership ${freezeMonths} Month (${formatThaiDate(freezeStartDate, true)} - ${formatThaiDate(freezeEndDate, true)})\n` +
          `Charge ${formatBaht(feeNum)} Baht + VAT 7% = ${formatBaht(totalAmount)} Baht\n` +
          `Membership Expiration Date from ${formatThaiDate(previousEndDate, true)} to ${formatThaiDate(newEndDate, true)}`
      );
    } else if (amendmentType === 'recommit') {
      setDetails(
        `Recommit ${planLabel(newPlanCategory)} ${newDurationMonths} Month(s). Eff: ${formatThaiDate(effectiveDate, true)}\n` +
          `Start contract on: ${formatThaiDate(effectiveDate, true)}   Exp: ${formatThaiDate(newEndDate, true)}\n` +
          `Already Paid on: ${formatThaiDate(paidDate, true)}   ${formatBaht(totalAmount)} บาท (incl. VAT 7%)`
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
            ? newDurationMonths
            : null,
        freeze_start_date: amendmentType === 'freeze' ? freezeStartDate : null,
        freeze_end_date: amendmentType === 'freeze' ? freezeEndDate : null,
        previous_end_date: previousEndDate || null,
        new_end_date: newEndDate || null,
        fee_before_vat: feeNum,
        vat_amount: vatAmount,
        total_amount: totalAmount,
        paid_date: paidDate || null,
        card_brand: cardBrand || null,
        cardholder_name: cardholderName || null,
        card_last4: cardLast4 || null,
        card_expiry: cardExpiry || null,
        monthly_charge_amount: parseFloat(monthlyChargeAmount) || 0,
        details: details || otherLabel,
        processed_by: processedBy,
        member_signature: memberSignature || null,
        manager_signature: managerSignature || null,
        signed_date: signedDate,
      });
      setSavedId(res.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save amendment');
    } finally {
      setSaving(false);
    }
  };

  if (savedId) {
    return (
      <div className="max-w-xl mx-auto my-10 bg-white rounded-2xl border border-emerald-200 p-8 text-center shadow-sm space-y-5">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            บันทึกแบบฟอร์ม Amendment เรียบร้อยแล้ว!
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Membership amendment saved and contract dates updated automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onSaved(savedId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E85349] text-white font-semibold text-sm hover:bg-[#d64339] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            พิมพ์แบบฟอร์ม / Print PDF
          </button>
          <button
            type="button"
            onClick={() => {
              setSavedId(null);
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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E85349]/10 text-[#E85349] mb-1">
            MEMBERSHIP AMENDMENT FORM
          </span>
          <h1 className="text-xl font-bold text-slate-900">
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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="bg-[#E85349] text-white text-sm font-bold px-3.5 py-1.5 rounded-lg">
          รูปแบบที่ขอแก้ไข / AMENDMENT TYPE
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {(
            [
              { id: 'recommit', title: 'ต่ออายุสมาชิก (Recommit)', sub: 'ต่อสัญญาเมื่อครบกำหนด' },
              { id: 'freeze', title: 'พักสมาชิก (Freeze)', sub: 'หยุดพักชั่วคราว + ยืดวันหมดอายุ' },
              { id: 'upgrade', title: 'ยกระดับสถานภาพ (Upgrade)', sub: 'อัปเกรดประเภทสมาชิก' },
              { id: 'change_plan', title: 'เปลี่ยนประเภท (Change Plan)', sub: 'เปลี่ยนแพ็กเกจสมาชิก' },
              { id: 'payment_update', title: 'อัพเดตการชำระเงิน', sub: 'Change/Update payment detail' },
              { id: 'other', title: 'อื่นๆ (Other)', sub: 'ระบุรายละเอียดเพิ่มเติม' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setAmendmentType(t.id)}
              className={`text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                amendmentType === t.id
                  ? 'border-[#E85349] bg-rose-50/70'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="font-bold text-sm text-slate-900">{t.title}</div>
              <div className="text-xs text-slate-500 mt-0.5">{t.sub}</div>
            </button>
          ))}
        </div>

        {/* Dynamic fields per Amendment Type */}
        {(amendmentType === 'recommit' ||
          amendmentType === 'upgrade' ||
          amendmentType === 'change_plan') && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ประเภทสมาชิกใหม่ / Plan
              </label>
              <select
                value={newPlanCategory}
                onChange={(e) => setNewPlanCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="gym_only">Gym Only</option>
                <option value="gym_unlimited">Gym Unlimited</option>
                <option value="corporate">Corporate</option>
              </select>
            </div>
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
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                วันที่มีผล / Effective Date
              </label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                วันหมดอายุใหม่ / New Expiry
              </label>
              <input
                type="date"
                value={newEndDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>
          </div>
        )}

        {amendmentType === 'freeze' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-xl bg-sky-50/70 border border-sky-200">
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
            <div>
              <label className="block text-xs font-semibold text-sky-900 mb-1">
                เริ่มพักวันที่ / Freeze Start
              </label>
              <input
                type="date"
                value={freezeStartDate}
                onChange={(e) => setFreezeStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-sky-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-sky-900 mb-1">
                สิ้นสุดการพัก / Freeze End
              </label>
              <input
                type="date"
                value={freezeEndDate}
                onChange={(e) => setFreezeEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-sky-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-sky-900 mb-1">
                วันหมดอายุใหม่ (ขยายอัตโนมัติ)
              </label>
              <input
                type="date"
                value={newEndDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-sky-300 bg-white text-sm font-semibold"
              />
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ชื่อผู้ถือบัตร / Cardholder
              </label>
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

        {/* Fee & VAT row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ค่าธรรมเนียม/ค่าต่ออายุ ก่อน VAT (บาท)
            </label>
            <input
              type="number"
              step="0.01"
              value={feeBeforeVat}
              onChange={(e) => setFeeBeforeVat(e.target.value)}
              placeholder="เช่น 200 หรือ 1800"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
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
              ยอดรวมสุทธิ / Total (บาท)
            </label>
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-sm font-mono font-bold text-[#E85349]">
              {formatBaht(totalAmount)} ฿
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              วันที่ชำระเงิน / Paid Date
            </label>
            <input
              type="date"
              value={paidDate}
              onChange={(e) => setPaidDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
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
              placeholder="เช่น Freeze Membership 1 Month หรือ Recommit Gym Unlimited 3 Months"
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
                  className="text-xs font-semibold text-[#E85349] hover:underline cursor-pointer"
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
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SignaturePad
            label="ลายเซ็นสมาชิก / Member Signature"
            value={memberSignature}
            onChange={setMemberSignature}
          />
          <SignaturePad
            label="ลายเซ็นผู้จัดการ / General Manager's Signature"
            value={managerSignature}
            onChange={setManagerSignature}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              พนักงานผู้รับเรื่อง / Processed by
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
              วันที่ / Date
            </label>
            <input
              type="date"
              value={signedDate}
              onChange={(e) => setSignedDate(e.target.value)}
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
          {saving ? 'กำลังบันทึก...' : 'บันทึกแบบฟอร์ม Amendment / Save Amendment'}
        </button>
      </div>
    </form>
  );
};
