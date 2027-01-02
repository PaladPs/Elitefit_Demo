import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, Printer } from 'lucide-react';
import { api } from '../api';
import type { Amendment, Member, Membership, PtAgreement } from '../types';
import {
  CONTACT_PREF_OPTIONS,
  PARQ_QUESTIONS,
  PT_PACKAGES,
  PT_TERMS,
  formatBaht,
  formatThaiDate,
  planLabel,
} from '../types';
import { EliteFitLogo } from './EliteFitLogo';

interface Props {
  type: 'membership' | 'amendment' | 'pt';
  id: number;
  onClose: () => void;
}

const Box: React.FC<{ checked?: boolean }> = ({ checked }) => (
  <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-slate-700 text-[10px] font-bold leading-none mr-1 align-middle">
    {checked ? '✓' : ''}
  </span>
);

export const PrintPreview: React.FC<Props> = ({ type, id, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [membershipData, setMembershipData] = useState<{
    membership: Membership;
    member: Member;
  } | null>(null);
  const [amendmentData, setAmendmentData] = useState<{
    amendment: Amendment;
    member: Member;
    membership: Membership | null;
  } | null>(null);
  const [ptData, setPtData] = useState<{ ptAgreement: PtAgreement; member: Member } | null>(null);

  useEffect(() => {
    setLoading(true);
    if (type === 'membership') {
      api
        .getMembershipForPrint(id)
        .then(setMembershipData)
        .finally(() => setLoading(false));
    } else if (type === 'amendment') {
      api
        .getAmendmentForPrint(id)
        .then(setAmendmentData)
        .finally(() => setLoading(false));
    } else {
      api
        .getPtForPrint(id)
        .then(setPtData)
        .finally(() => setLoading(false));
    }
  }, [type, id]);

  const isPendingApproval =
    (type === 'membership' && membershipData?.membership.approval_status === 'pending_approval') ||
    (type === 'amendment' && amendmentData?.amendment.approval_status === 'pending_approval') ||
    (type === 'pt' && ptData?.ptAgreement.approval_status === 'pending_approval');

  return (
    <div className="min-h-screen bg-slate-200/80 py-6 px-4">
      {/* Top Toolbar (hidden on print) */}
      <div className="no-print max-w-[210mm] mx-auto mb-4 flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          กลับหน้าหลัก / Back
        </button>
        {isPendingApproval ? (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-100 text-amber-900 font-bold text-xs sm:text-sm">
            <Lock className="w-4 h-4" />
            รออนุมัติจาก Manager — ไม่สามารถพิมพ์ PDF ได้จนกว่าจะอนุมัติ
          </div>
        ) : (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#EF5B2B] text-white font-bold text-sm hover:bg-[#D94B1F] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            พิมพ์ / บันทึกเป็น PDF (Print / Save PDF)
          </button>
        )}
      </div>

      {loading ? (
        <div className="max-w-[210mm] mx-auto bg-white p-12 text-center text-slate-400 rounded-xl">
          กำลังเตรียมเอกสาร PDF...
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
        <div className="print-sheet min-w-[680px] max-w-[210mm] mx-auto bg-white shadow-xl rounded-sm p-6 sm:p-8 text-[11px] leading-snug text-slate-900">
          {/* ── 1. MEMBERSHIP APPLICATION PDF ── */}
          {type === 'membership' && membershipData && (
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1.5 flex-1 pr-4">
                  <div className="flex flex-wrap gap-6 text-xs">
                    <div>
                      เลขที่สมาชิก:{' '}
                      <span className="font-mono font-bold text-blue-900 border-b border-dotted border-slate-400 px-2">
                        {membershipData.member.member_code}
                      </span>
                    </div>
                    <div>
                      ที่ปรึกษา:{' '}
                      <span className="font-semibold text-blue-900 border-b border-dotted border-slate-400 px-2">
                        {membershipData.membership.consultant || '-'}
                      </span>
                    </div>
                    <div>
                      เลขที่สัญญา:{' '}
                      <span className="font-mono font-bold text-slate-900 border-b border-dotted border-slate-400 px-2">
                        {membershipData.membership.contract_no}
                      </span>
                    </div>
                  </div>
                  <div className="bg-[#EF5B2B] text-white font-bold px-3 py-1 text-xs mt-2">
                    ข้อมูลผู้เป็นสมาชิกสถานให้บริการออกกำลังกาย / MEMBER INFORMATION
                  </div>
                </div>
                <EliteFitLogo stacked className="h-14" />
              </div>

              <div className="grid grid-cols-12 gap-y-1.5 gap-x-3 text-[11px]">
                <div className="col-span-5">
                  ชื่อ:{' '}
                  <span className="font-semibold text-blue-900 border-b border-slate-300 px-1">
                    {membershipData.member.first_name}
                  </span>{' '}
                  นามสกุล:{' '}
                  <span className="font-semibold text-blue-900 border-b border-slate-300 px-1">
                    {membershipData.member.last_name}
                  </span>
                </div>
                <div className="col-span-4">
                  วัน/เดือน/ปีเกิด:{' '}
                  <span className="font-semibold text-blue-900">
                    {formatThaiDate(membershipData.member.dob)}
                  </span>
                </div>
                <div className="col-span-3">
                  เพศ: <span className="font-semibold text-blue-900">{membershipData.member.gender || '-'}</span>
                </div>
                <div className="col-span-4">
                  บัตรประชาชน:{' '}
                  <span className="font-mono text-blue-900">{membershipData.member.national_id || '-'}</span>
                </div>
                <div className="col-span-4">
                  โทรศัพท์มือถือ:{' '}
                  <span className="font-mono text-blue-900">{membershipData.member.mobile || '-'}</span>
                </div>
                <div className="col-span-4">
                  โทรบ้าน/ที่ทำงาน:{' '}
                  <span className="font-mono text-blue-900">
                    {membershipData.member.home_work_phone || '-'}
                  </span>
                </div>
                <div className="col-span-12">
                  ที่อยู่: <span className="text-blue-900">{membershipData.member.address || '-'}</span>
                </div>
                <div className="col-span-4">
                  อีเมล: <span className="text-blue-900">{membershipData.member.email || '-'}</span>
                </div>
                <div className="col-span-4">
                  บุคคลติดต่อฉุกเฉิน:{' '}
                  <span className="text-blue-900">{membershipData.member.emergency_contact || '-'}</span>
                </div>
                <div className="col-span-4">
                  เบอร์ฉุกเฉิน:{' '}
                  <span className="font-mono text-blue-900">
                    {membershipData.member.emergency_phone || '-'}
                  </span>
                </div>
                <div className="col-span-12 pt-1 text-[10px]">
                  ช่องทางติดต่อกลับ:{' '}
                  {CONTACT_PREF_OPTIONS.map((o) => (
                    <span key={o.key} className="mr-3">
                      <Box checked={membershipData.member.contact_prefs.includes(o.key)} />
                      {o.label.split(' / ')[0]}
                    </span>
                  ))}
                </div>
              </div>

              {/* Membership Details */}
              <div className="bg-[#EF5B2B] text-white font-bold px-3 py-1 text-xs flex justify-between">
                <span>รายละเอียดการเป็นสมาชิก / MEMBERSHIP DETAILS</span>
                <span className="font-normal text-[10px]">* รวมภาษีมูลค่าเพิ่ม 7% แล้ว</span>
              </div>

              <div className="grid grid-cols-12 gap-3 border border-slate-300 p-3">
                <div className="col-span-6 space-y-1.5 border-r border-slate-200 pr-3">
                  <div className="font-bold text-xs border-b border-slate-200 pb-1">ประเภทสมาชิก</div>
                  <div>
                    <Box checked={membershipData.membership.plan_category === 'gym_only'} />
                    <strong>Gym Only</strong>{' '}
                    <span className="ml-2">
                      <Box
                        checked={
                          membershipData.membership.plan_category === 'gym_only' &&
                          membershipData.membership.duration_months === 3
                        }
                      />
                      3 เดือน{' '}
                      <Box
                        checked={
                          membershipData.membership.plan_category === 'gym_only' &&
                          membershipData.membership.duration_months === 6
                        }
                      />
                      6 เดือน{' '}
                      <Box
                        checked={
                          membershipData.membership.plan_category === 'gym_only' &&
                          membershipData.membership.duration_months === 12
                        }
                      />
                      12 เดือน
                    </span>
                  </div>
                  <div>
                    <Box checked={membershipData.membership.plan_category === 'gym_unlimited'} />
                    <strong>Gym Unlimited</strong>{' '}
                    <span className="ml-2">
                      <Box
                        checked={
                          membershipData.membership.plan_category === 'gym_unlimited' &&
                          membershipData.membership.duration_months === 3
                        }
                      />
                      3 เดือน{' '}
                      <Box
                        checked={
                          membershipData.membership.plan_category === 'gym_unlimited' &&
                          membershipData.membership.duration_months === 6
                        }
                      />
                      6 เดือน{' '}
                      <Box
                        checked={
                          membershipData.membership.plan_category === 'gym_unlimited' &&
                          membershipData.membership.duration_months === 12
                        }
                      />
                      12 เดือน
                    </span>
                  </div>
                  <div>
                    <Box checked={membershipData.membership.plan_category === 'full_access_plus_pt'} />
                    <strong>Full Access Plus PT</strong>{' '}
                    {membershipData.membership.plan_category === 'full_access_plus_pt' && (
                      <span className="text-blue-900 font-semibold">
                        ({membershipData.membership.duration_months
                          ? `${membershipData.membership.duration_months} เดือน`
                          : `${membershipData.membership.pass_sessions_total} ครั้ง`})
                      </span>
                    )}
                  </div>
                  <div>
                    <Box checked={membershipData.membership.plan_category === 'free_pt_member'} />
                    <strong>Free Gym Unlimited (PT Promo 0 ฿)</strong>{' '}
                    {membershipData.membership.plan_category === 'free_pt_member' && (
                      <span className="text-emerald-700 font-semibold">
                        ({membershipData.membership.duration_months} เดือน — ฟรีจาก PT {membershipData.membership.free_pt_hours} ชม.)
                      </span>
                    )}
                  </div>
                  <div>
                    <Box checked={membershipData.membership.plan_category === 'gym_pass'} />
                    <strong>Gym Pass</strong>{' '}
                    <span className="ml-2">
                      <Box
                        checked={
                          membershipData.membership.plan_category === 'gym_pass' &&
                          membershipData.membership.pass_sessions_total === 5
                        }
                      />
                      5 ครั้ง{' '}
                      <Box
                        checked={
                          membershipData.membership.plan_category === 'gym_pass' &&
                          membershipData.membership.pass_sessions_total === 10
                        }
                      />
                      10 ครั้ง
                    </span>
                  </div>
                  <div>
                    <Box checked={membershipData.membership.plan_category === 'corporate'} />
                    <strong>Corporate</strong>:{' '}
                    {membershipData.membership.corporate_name || '................................'}
                  </div>
                  {membershipData.membership.installment_note && (
                    <div className="pt-1 text-blue-900 font-medium">
                      หมายเหตุ: {membershipData.membership.installment_note}
                    </div>
                  )}
                </div>

                <div className="col-span-6 space-y-1">
                  <div className="font-bold text-xs border-b border-slate-200 pb-1">ค่าใช้จ่ายวันทำสัญญา</div>
                  <div className="flex justify-between">
                    <span>จำนวนถึงกำหนดชำระเดือนนี้ *</span>
                    <span className="font-mono">{formatBaht(membershipData.membership.prorated_fee)} บาท</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ค่าบริการรายเดือนต่อไป *</span>
                    <span className="font-mono">{formatBaht(membershipData.membership.monthly_fee)} บาท</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ค่าบริการเหมาจ่าย *</span>
                    <span className="font-mono">{formatBaht(membershipData.membership.lump_sum_fee)} บาท</span>
                  </div>
                  <div className="flex justify-between">
                    <span>โปรแกรม Health Check *</span>
                    <span className="font-mono">
                      {formatBaht(membershipData.membership.health_check_fee)} บาท
                    </span>
                  </div>
                  <div className="flex justify-between font-bold border-t border-slate-200 pt-1">
                    <span>ยอดรวมสัญญา (รวม VAT 7%)</span>
                    <span className="font-mono">
                      {formatBaht(membershipData.membership.total_contract_amount)} บาท
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-blue-900">
                    <span>จำนวนเงินที่ชำระในวันทำสัญญา *</span>
                    <span className="font-mono">
                      {formatBaht(membershipData.membership.paid_on_contract_date)} บาท
                    </span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span>วันเริ่มต้น - สิ้นสุดสมาชิกภาพ</span>
                    <span className="font-semibold text-blue-900">
                      {formatThaiDate(membershipData.membership.start_date, true)} -{' '}
                      {formatThaiDate(membershipData.membership.end_date, true)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment info */}
              <div className="bg-[#EF5B2B] text-white font-bold px-3 py-1 text-xs">
                แบบฟอร์มสำหรับชำระค่าสมาชิก / PAYMENT DETAILS
              </div>
              <div className="border border-slate-300 px-3 py-2 flex flex-wrap gap-5 text-[11px]">
                <div>
                  วิธีชำระเงิน: <strong className="uppercase">{membershipData.membership.payment_method}</strong>
                </div>
                {membershipData.membership.card_brand && (
                  <>
                    <div>
                      ประเภทบัตร: <strong>{membershipData.membership.card_brand}</strong>
                    </div>
                    <div>
                      ผู้ถือบัตร: <strong>{membershipData.membership.cardholder_name || '-'}</strong>
                    </div>
                    <div>
                      เลขท้าย 4 หลัก: <strong className="font-mono">XXXX-{membershipData.membership.card_last4}</strong>
                    </div>
                    <div>
                      หมดอายุ: <strong className="font-mono">{membershipData.membership.card_expiry || '-'}</strong>
                    </div>
                  </>
                )}
              </div>

              {/* PAR-Q */}
              <div className="bg-[#EF5B2B] text-white font-bold px-3 py-1 text-xs">
                การประเมินสุขภาพทางด้านร่างกายเบื้องต้น / HEALTH SCREENING (PAR-Q)
              </div>
              <div className="space-y-1 text-[10px]">
                {PARQ_QUESTIONS.map((q, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <div className="shrink-0 w-24">
                      <Box checked={membershipData.member.parq_answers[idx] === true} />
                      ใช่{' '}
                      <Box checked={membershipData.member.parq_answers[idx] === false} />
                      ไม่ใช่
                    </div>
                    <div>{q}</div>
                  </div>
                ))}
              </div>

              {/* Consent & Signatures */}
              <div className="pt-2 border-t border-slate-300">
                <div className="text-[10px] mb-2">
                  <strong className="text-[#EF5B2B]">คำยินยอมสมาชิก :</strong>{' '}
                  ผม/ดิฉันได้รับทราบและยอมรับถึงรายละเอียดของข้อกำหนดและเงื่อนไขทั้งหมดข้างต้นเป็นที่เรียบร้อยแล้ว
                </div>
                <div className="grid grid-cols-12 gap-4 items-end">
                  <div className="col-span-5 border border-slate-400 p-2 h-24 flex flex-col justify-between">
                    {membershipData.membership.member_signature ? (
                      <img
                        src={membershipData.membership.member_signature}
                        alt="Member Signature"
                        className="h-14 object-contain mx-auto"
                      />
                    ) : (
                      <div className="h-14" />
                    )}
                    <div className="text-center text-[10px] text-slate-500">ลายเซ็นสมาชิก / Member Signature</div>
                  </div>
                  <div className="col-span-7 space-y-1.5 text-[11px]">
                    <div className="flex justify-between">
                      <span>วันที่: {formatThaiDate(membershipData.membership.signed_date, true)}</span>
                      <span>ที่ปรึกษา: {membershipData.membership.consultant || '-'}</span>
                    </div>
                    <div>ให้ข้อมูลและต้อนรับโดย: {membershipData.membership.reception_by || '-'}</div>
                    <div className="flex items-end gap-2">
                      <span>ผู้จัดการฟิตเนส:</span>
                      {membershipData.membership.manager_signature ? (
                        <img
                          src={membershipData.membership.manager_signature}
                          alt="Manager Signature"
                          className="h-10 object-contain"
                        />
                      ) : (
                        <span>{membershipData.membership.manager_name || '______________________'}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── 2. MEMBERSHIP AMENDMENT PDF ── */}
          {type === 'amendment' && amendmentData && (
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 pr-4 space-y-2">
                  <div className="flex flex-wrap gap-6 text-xs">
                    <div>
                      ชื่อสมาชิก:{' '}
                      <span className="font-bold text-blue-900 border-b border-slate-400 px-2">
                        {amendmentData.member.first_name} {amendmentData.member.last_name}
                      </span>
                    </div>
                    <div>
                      หมายเลขสมาชิก:{' '}
                      <span className="font-mono font-bold text-blue-900 border-b border-slate-400 px-2">
                        {amendmentData.member.member_code}
                      </span>
                    </div>
                  </div>
                  <div className="bg-[#EF5B2B] text-white font-bold px-3 py-1.5 text-sm">
                    MEMBERSHIP AMENDMENT FORM
                  </div>
                </div>
                <EliteFitLogo stacked className="h-14" />
              </div>

              <div className="space-y-3">
                <div className="font-bold text-xs text-slate-700">รูปแบบที่ขอแก้ไข / AMENDMENT TYPE</div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <Box checked={amendmentData.amendment.amendment_type === 'upgrade'} />
                    ยกระดับสถานภาพ / Upgrade
                  </div>
                  <div>
                    <Box checked={amendmentData.amendment.amendment_type === 'change_plan'} />
                    การเปลี่ยนประเภทสมาชิก / Change Membership Plan
                  </div>
                  <div className="col-span-2">
                    <Box
                      checked={['freeze', 'recommit', 'other'].includes(
                        amendmentData.amendment.amendment_type
                      )}
                    />
                    อื่นๆ / Other:{' '}
                    <span className="font-semibold text-blue-900 border-b border-slate-400 px-2">
                      {amendmentData.amendment.other_label || '-'}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="font-bold text-xs text-slate-700 mb-1">
                    รายละเอียดที่ขอแก้ไขเปลี่ยนแปลง / Amendment details
                  </div>
                  <div className="border border-slate-300 rounded p-4 min-h-[160px] whitespace-pre-wrap text-sm text-blue-900 leading-relaxed">
                    {amendmentData.amendment.details || amendmentData.amendment.other_label || '-'}
                    {amendmentData.amendment.total_amount > 0 && (
                      <div className="mt-4 pt-2 border-t border-slate-200 text-xs text-slate-700 space-y-1">
                        <div>
                          ค่าบริการก่อน VAT: {formatBaht(amendmentData.amendment.fee_before_vat)} ฿ | VAT 7%:{' '}
                          {formatBaht(amendmentData.amendment.vat_amount)} ฿ | <strong>รวมสุทธิ: {formatBaht(amendmentData.amendment.total_amount)} ฿</strong>
                        </div>
                        {amendmentData.amendment.installment_note && (
                          <div className="text-blue-900 font-semibold">
                            การผ่อนชำระ: {amendmentData.amendment.installment_note}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-12 gap-4 pt-6 items-end">
                <div className="col-span-5 border border-slate-400 p-2 h-24 flex flex-col justify-between">
                  {amendmentData.amendment.member_signature ? (
                    <img
                      src={amendmentData.amendment.member_signature}
                      alt="Member Signature"
                      className="h-14 object-contain mx-auto"
                    />
                  ) : (
                    <div className="h-14" />
                  )}
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>ลายเซ็นสมาชิก</span>
                    <span>วันที่ {formatThaiDate(amendmentData.amendment.signed_date, true)}</span>
                  </div>
                </div>
                <div className="col-span-7 space-y-2 text-xs">
                  <div>
                    พนักงานผู้รับเรื่อง / Processed by:{' '}
                    <strong className="text-blue-900">{amendmentData.amendment.processed_by || '-'}</strong>
                  </div>
                  <div className="flex items-end gap-2">
                    <span>ลายเซ็นผู้จัดการ / General Manager's Signature:</span>
                    {amendmentData.amendment.manager_signature ? (
                      <img
                        src={amendmentData.amendment.manager_signature}
                        alt="Manager Signature"
                        className="h-10 object-contain"
                      />
                    ) : (
                      <span>_____________________</span>
                    )}
                  </div>
                  <div>
                    วันที่ / Date:{' '}
                    <strong className="text-blue-900">
                      {formatThaiDate(amendmentData.amendment.signed_date, true)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── 3. PERSONAL TRAINING AGREEMENT PDF ── */}
          {type === 'pt' && ptData && (
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 pr-4 space-y-1 text-xs">
                  <div>
                    ชื่อสมาชิก:{' '}
                    <strong className="text-blue-900">
                      {ptData.member.first_name} {ptData.member.last_name}
                    </strong>
                  </div>
                  <div className="flex gap-6">
                    <div>
                      หมายเลขสมาชิก: <strong className="font-mono text-blue-900">{ptData.member.member_code}</strong>
                    </div>
                    <div>
                      หมายเลขโทรศัพท์มือถือ: <strong className="font-mono text-blue-900">{ptData.member.mobile || '-'}</strong>
                    </div>
                  </div>
                  <div className="flex gap-6">
                    <div>
                      ชื่อครูฝึกส่วนตัวของคุณ: <strong className="text-blue-900">{ptData.ptAgreement.trainer1_name || '-'}</strong>
                    </div>
                    <div>
                      GRADING: <strong className="text-blue-900">{ptData.ptAgreement.trainer1_grading || '-'}</strong>
                    </div>
                  </div>
                  {ptData.ptAgreement.trainer2_name && (
                    <div className="flex gap-6">
                      <div>
                        ชื่อครูฝึกส่วนตัว 2: <strong className="text-blue-900">{ptData.ptAgreement.trainer2_name}</strong>
                      </div>
                      <div>
                        GRADING: <strong className="text-blue-900">{ptData.ptAgreement.trainer2_grading || '-'}</strong>
                      </div>
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <EliteFitLogo stacked className="h-14" />
                  <div className="font-mono font-bold text-sm mt-1">
                    № {ptData.ptAgreement.agreement_no}
                  </div>
                </div>
              </div>

              <div className="bg-[#EF5B2B] text-white font-bold px-3 py-1.5 text-sm">
                PERSONAL TRAINING MEMBER AGREEMENT
              </div>

              {/* Package Tables */}
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-5 space-y-2">
                  <table className="w-full border-collapse border border-slate-400 text-[10px] text-center">
                    <thead>
                      <tr className="bg-rose-50 text-[#EF5B2B]">
                        <th colSpan={3} className="border border-slate-400 py-1 font-bold">
                          สมาชิกใหม่
                        </th>
                      </tr>
                      <tr className="bg-slate-50">
                        <th className="border border-slate-400 py-1">โปรแกรม</th>
                        <th className="border border-slate-400 py-1">จำนวนครั้ง</th>
                        <th className="border border-slate-400 py-1">ระยะเวลา(วัน)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {PT_PACKAGES.new_member.map((pkg) => {
                        const sel =
                          ptData.ptAgreement.packages && ptData.ptAgreement.packages.length > 0
                            ? ptData.ptAgreement.packages.some((x) => x.name === pkg.name)
                            : ptData.ptAgreement.package_name === pkg.name;
                        return (
                          <tr key={pkg.name} className={sel ? 'bg-blue-50 font-bold text-blue-900' : ''}>
                            <td className="border border-slate-400 py-1 text-left px-2">
                              {sel ? '● ' : ''}
                              {pkg.name}
                            </td>
                            <td className="border border-slate-400 py-1">{pkg.sessions}</td>
                            <td className="border border-slate-400 py-1">{pkg.days}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  <div className="space-y-1 text-xs pt-1">
                    <div>
                      วันที่ซื้อและเริ่มต้นแพ็กเกจ:{' '}
                      <strong className="text-blue-900">{formatThaiDate(ptData.ptAgreement.purchase_date, true)}</strong>
                    </div>
                    <div>
                      วันหมดอายุและทำการฝึกวันสุดท้าย:{' '}
                      <strong className="text-blue-900">{formatThaiDate(ptData.ptAgreement.expiry_date, true)}</strong>
                    </div>
                    <div>
                      ราคา:{' '}
                      <strong className="text-blue-900">
                        {formatBaht(ptData.ptAgreement.price_before_vat)} + VAT 7% ={' '}
                        {formatBaht(ptData.ptAgreement.total_price)} บาท
                      </strong>
                    </div>
                    <div>
                      สถานะ:{' '}
                      <strong className="text-emerald-700">
                        {ptData.ptAgreement.payment_status === 'paid'
                          ? `ชำระเรียบร้อย (${formatThaiDate(ptData.ptAgreement.payment_date, true)})`
                          : ptData.ptAgreement.payment_status}
                      </strong>
                    </div>
                    {ptData.ptAgreement.installment_note && (
                      <div className="text-blue-900">
                        การผ่อนชำระ: <strong>{ptData.ptAgreement.installment_note}</strong>
                      </div>
                    )}
                    {ptData.ptAgreement.promo_note && (
                      <div className="text-rose-700">
                        โน้ต/โปรโมชั่น: <strong>{ptData.ptAgreement.promo_note}</strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className="col-span-7">
                  <table className="w-full border-collapse border border-slate-400 text-[10px] text-center">
                    <thead>
                      <tr className="bg-rose-50 text-[#EF5B2B]">
                        <th colSpan={4} className="border border-slate-400 py-1 font-bold">
                          สมาชิกปัจจุบัน
                        </th>
                      </tr>
                      <tr className="bg-slate-50">
                        <th colSpan={2} className="border border-slate-400 py-1">
                          VALUE PACKAGE
                        </th>
                        <th colSpan={2} className="border border-slate-400 py-1">
                          FREEDOM PACKAGE
                        </th>
                      </tr>
                      <tr className="bg-slate-50">
                        <th className="border border-slate-400 py-1">จำนวนครั้ง</th>
                        <th className="border border-slate-400 py-1">ระยะเวลา(วัน)</th>
                        <th className="border border-slate-400 py-1">จำนวนครั้ง</th>
                        <th className="border border-slate-400 py-1">ระยะเวลา(วัน)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[0, 1, 2, 3].map((i) => {
                        const v = PT_PACKAGES.value[i];
                        const f = PT_PACKAGES.freedom[i];
                        const pkgs = ptData.ptAgreement.packages;
                        const selV =
                          pkgs && pkgs.length > 0
                            ? pkgs.some((x) => x.name === v.name)
                            : ptData.ptAgreement.package_name === v.name;
                        const selF =
                          pkgs && pkgs.length > 0
                            ? pkgs.some((x) => x.name === f.name)
                            : ptData.ptAgreement.package_name === f.name;
                        return (
                          <tr key={i}>
                            <td
                              className={`border border-slate-400 py-1 ${
                                selV ? 'bg-blue-100 font-bold text-blue-900' : ''
                              }`}
                            >
                              {selV ? `(${v.sessions})` : v.sessions}
                            </td>
                            <td
                              className={`border border-slate-400 py-1 ${
                                selV ? 'bg-blue-100 font-bold text-blue-900' : ''
                              }`}
                            >
                              {selV ? `(${v.days})` : v.days}
                            </td>
                            <td
                              className={`border border-slate-400 py-1 ${
                                selF ? 'bg-blue-100 font-bold text-blue-900' : ''
                              }`}
                            >
                              {selF ? `(${f.sessions})` : f.sessions}
                            </td>
                            <td
                              className={`border border-slate-400 py-1 ${
                                selF ? 'bg-blue-100 font-bold text-blue-900' : ''
                              }`}
                            >
                              {selF ? `(${f.days})` : f.days}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {ptData.ptAgreement.packages && ptData.ptAgreement.packages.length > 1 ? (
                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-[10px] text-blue-900 space-y-0.5">
                      <div className="font-bold">
                        แพ็กเกจที่เลือกทั้งหมด ({ptData.ptAgreement.packages.length} รายการ — รวม{' '}
                        {ptData.ptAgreement.sessions_total} ครั้ง / {ptData.ptAgreement.duration_days} วัน):
                      </div>
                      {ptData.ptAgreement.packages.map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            • {item.name} ({item.sessions} ครั้ง / {item.days} วัน)
                          </span>
                          <span className="font-mono">{formatBaht(item.priceBeforeVat)} ฿</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    ptData.ptAgreement.package_group === 'custom' && (
                      <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs font-bold text-blue-900">
                        แพ็กเกจที่เลือก (Custom): {ptData.ptAgreement.package_name} —{' '}
                        {ptData.ptAgreement.sessions_total} ครั้ง/ชั่วโมง (ระยะเวลา{' '}
                        {ptData.ptAgreement.duration_days} วัน)
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Terms */}
              <div className="pt-1">
                <div className="font-bold text-xs text-[#EF5B2B] mb-1">
                  เรื่องสำคัญเกี่ยวกับโปรแกรมครูฝึกส่วนตัวของคุณ
                </div>
                <ol className="list-decimal pl-4 space-y-1 text-[10px] text-slate-700 leading-snug">
                  {PT_TERMS.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ol>
              </div>

              {/* Signatures */}
              <div className="pt-2 border-t border-slate-300">
                <div className="text-[10px] mb-2">
                  <strong>คำยินยอมสมาชิก :</strong>{' '}
                  ผม/ดิฉันได้รับทราบและยอมรับถึงรายละเอียดของข้อกำหนดและเงื่อนไขทั้งหมดข้างต้นเป็นที่เรียบร้อยแล้ว
                </div>
                <div className="grid grid-cols-12 gap-4 items-end">
                  <div className="col-span-5 border border-slate-400 p-2 h-24 flex flex-col justify-between">
                    {ptData.ptAgreement.member_signature ? (
                      <img
                        src={ptData.ptAgreement.member_signature}
                        alt="Member Signature"
                        className="h-14 object-contain mx-auto"
                      />
                    ) : (
                      <div className="h-14" />
                    )}
                    <div className="text-center text-[10px] text-slate-500">ลายเซ็นสมาชิก</div>
                  </div>
                  <div className="col-span-7 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span>วันที่: {formatThaiDate(ptData.ptAgreement.signed_date, true)}</span>
                      <span>ที่ปรึกษา: {ptData.ptAgreement.consultant || '-'}</span>
                    </div>
                    <div>ให้ข้อมูลและต้อนรับโดย: {ptData.ptAgreement.reception_by || '-'}</div>
                    <div className="flex items-end gap-2">
                      <span>ผู้จัดการฟิตเนส:</span>
                      {ptData.ptAgreement.manager_signature ? (
                        <img
                          src={ptData.ptAgreement.manager_signature}
                          alt="Manager Signature"
                          className="h-10 object-contain"
                        />
                      ) : (
                        <span>{ptData.ptAgreement.manager_name || '______________________'}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        </div>
      )}
    </div>
  );
};
