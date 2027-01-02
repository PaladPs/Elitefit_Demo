import React, { useEffect, useState } from 'react';
import {
  Dumbbell,
  FileEdit,
  Minus,
  Plus,
  Printer,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { Member, MemberDetail } from '../types';
import { amendmentLabel, formatBaht, formatThaiDate, planLabel } from '../types';

interface Props {
  onOpenAmendment: (memberId: number) => void;
  onOpenPt: (memberId: number) => void;
  onPrint: (type: 'membership' | 'amendment' | 'pt', id: number) => void;
}

export const MembersDirectory: React.FC<Props> = ({ onOpenAmendment, onOpenPt, onPrint }) => {
  const [query, setQuery] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState<MemberDetail | null>(null);

  const loadMembers = (q = query) => {
    setLoading(true);
    api
      .getMembers(q)
      .then(setMembers)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(() => loadMembers(query), 150);
    return () => clearTimeout(t);
  }, [query]);

  const openDetail = async (id: number) => {
    const d = await api.getMemberDetail(id);
    setSelectedDetail(d);
  };

  const handleUsePass = async (msId: number, delta: number) => {
    await api.useGymPass(msId, delta);
    if (selectedDetail) openDetail(selectedDetail.id);
    loadMembers();
  };

  const handleUsePt = async (ptId: number, delta: number) => {
    await api.usePtSession(ptId, delta);
    if (selectedDetail) openDetail(selectedDetail.id);
    loadMembers();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('ยืนยันการลบข้อมูลสมาชิกนี้และเอกสารทั้งหมด? / Confirm delete member?')) return;
    await api.deleteMember(id);
    setSelectedDetail(null);
    loadMembers();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            รายชื่อสมาชิกทั้งหมด / Members Directory
          </h1>
          <p className="text-sm text-slate-500">
            ค้นหาประวัติสมาชิก, ตัดสิทธิ์ Gym Pass / PT, ต่ออายุ (Amendment), และพิมพ์แบบฟอร์ม PDF
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหารหัส, ชื่อ, เบอร์โทร..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#EF5B2B]/30 focus:border-[#EF5B2B]"
          />
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {loading && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
            กำลังโหลดข้อมูล...
          </div>
        )}
        {!loading && members.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
            ยังไม่มีข้อมูลสมาชิก — คลิก "สมัครสมาชิก" เพื่อเริ่มต้น
          </div>
        )}
        {members.map((m) => (
          <div
            key={m.id}
            onClick={() => openDetail(m.id)}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 active:bg-rose-50/40 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900 text-sm">
                  {m.first_name} {m.last_name}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono font-bold text-[#EF5B2B]">{m.member_code}</span> •{' '}
                  {m.mobile || '-'}
                </div>
              </div>
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                  m.latest_status === 'active'
                    ? 'bg-emerald-50 text-emerald-700'
                    : m.latest_status === 'frozen'
                    ? 'bg-sky-50 text-sky-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {m.latest_status || 'active'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2">
              <span className="font-semibold text-slate-700">{planLabel(m.latest_plan)}</span>
              <span className="text-slate-500">
                {m.latest_plan === 'gym_pass' && m.latest_pass_total
                  ? `ใช้ไป ${m.latest_pass_used || 0}/${m.latest_pass_total} ครั้ง`
                  : `หมดอายุ ${formatThaiDate(m.latest_end_date, true)}`}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-0.5" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => openDetail(m.id)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                ดูประวัติ / PDF
              </button>
              <button
                type="button"
                onClick={() => onOpenAmendment(m.id)}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700"
              >
                <FileEdit className="w-3.5 h-3.5" />
                Amend
              </button>
              <button
                type="button"
                onClick={() => onOpenPt(m.id)}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-rose-50 text-xs font-semibold text-[#EF5B2B]"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                +PT
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">รหัสสมาชิก / ID</th>
                <th className="px-4 py-3">ชื่อ-นามสกุล / Member</th>
                <th className="px-4 py-3">แพ็กเกจล่าสุด / Plan</th>
                <th className="px-4 py-3">วันหมดอายุ / Pass</th>
                <th className="px-4 py-3">สถานะ</th>
                <th className="px-4 py-3 text-right">จัดการ / Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    กำลังโหลดข้อมูล...
                  </td>
                </tr>
              )}
              {!loading && members.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    ยังไม่มีข้อมูลสมาชิก — คลิก "สมัครสมาชิกใหม่" เพื่อเริ่มต้น
                  </td>
                </tr>
              )}
              {members.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => openDetail(m.id)}
                  className="hover:bg-rose-50/40 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-mono font-bold text-[#EF5B2B]">{m.member_code}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">
                      {m.first_name} {m.last_name}
                    </div>
                    <div className="text-xs text-slate-500">{m.mobile || '-'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{planLabel(m.latest_plan)}</div>
                    <div className="text-xs text-slate-400">
                      PT: {m.pt_count || 0} • Amend: {m.amendment_count || 0}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {m.latest_plan === 'gym_pass' && m.latest_pass_total ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-semibold text-xs border border-amber-200">
                        ใช้ไป {m.latest_pass_used || 0} / {m.latest_pass_total} ครั้ง
                      </span>
                    ) : (
                      formatThaiDate(m.latest_end_date)
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        m.latest_status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : m.latest_status === 'frozen'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {m.latest_status || 'active'}
                    </span>
                  </td>
                  <td
                    className="px-4 py-3 text-right space-x-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenAmendment(m.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      title="ต่ออายุ / พักสมาชิก"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      Amend
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPt(m.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-[#EF5B2B] cursor-pointer"
                      title="ซื้อแพ็กเกจ PT"
                    >
                      <Dumbbell className="w-3.5 h-3.5" />
                      +PT
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Member Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-50 text-[#EF5B2B] flex items-center justify-center">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-lg text-slate-900">
                    {selectedDetail.first_name} {selectedDetail.last_name}
                    <span className="ml-2 font-mono text-xs bg-rose-50 text-[#EF5B2B] px-2 py-0.5 rounded">
                      {selectedDetail.member_code}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    โทร: {selectedDetail.mobile || '-'} • บัตร ปชช: {selectedDetail.national_id || '-'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedDetail.id;
                    setSelectedDetail(null);
                    onOpenAmendment(id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  ทำรายการต่ออายุ / พักสมาชิก (Amendment)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedDetail.id;
                    setSelectedDetail(null);
                    onOpenPt(id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EF5B2B] text-white text-xs font-semibold hover:bg-[#D94B1F] cursor-pointer"
                >
                  <Dumbbell className="w-3.5 h-3.5" />
                  ซื้อแพ็กเกจ PT (Personal Training)
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(selectedDetail.id)}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  ลบสมาชิก
                </button>
              </div>

              {/* Memberships */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  สัญญาสมัครสมาชิก / Memberships ({selectedDetail.memberships.length})
                </h3>
                <div className="space-y-2.5">
                  {selectedDetail.memberships.map((ms) => (
                    <div
                      key={ms.id}
                      className="rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          #{ms.contract_no} • {planLabel(ms.plan_category)}{' '}
                          {ms.duration_months ? `(${ms.duration_months} เดือน)` : ''}
                          {ms.pass_sessions_total ? `(${ms.pass_sessions_total} ครั้ง)` : ''}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          เริ่ม {formatThaiDate(ms.start_date)} — สิ้นสุด {formatThaiDate(ms.end_date)} •
                          ยอดรวม {formatBaht(ms.total_contract_amount)} ฿
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {ms.plan_category === 'gym_pass' && ms.pass_sessions_total && (
                          <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                            <button
                              type="button"
                              onClick={() => handleUsePass(ms.id, -1)}
                              className="p-1 hover:bg-amber-200/60 rounded cursor-pointer"
                            >
                              <Minus className="w-3 h-3 text-amber-900" />
                            </button>
                            <span className="text-xs font-bold text-amber-900 px-1">
                              {ms.pass_sessions_used}/{ms.pass_sessions_total}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUsePass(ms.id, 1)}
                              className="p-1 hover:bg-amber-200/60 rounded cursor-pointer"
                            >
                              <Plus className="w-3 h-3 text-amber-900" />
                            </button>
                          </div>
                        )}
                        {ms.approval_status === 'pending_approval' ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                            🔒 รออนุมัติ (ล็อก PDF)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onPrint('membership', ms.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            พิมพ์ PDF
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Amendments */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  ประวัติ Amendment / ต่ออายุ / พักสมาชิก ({selectedDetail.amendments.length})
                </h3>
                {selectedDetail.amendments.length === 0 ? (
                  <p className="text-xs text-slate-400">ยังไม่มีประวัติ Amendment</p>
                ) : (
                  <div className="space-y-2">
                    {selectedDetail.amendments.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-semibold text-sm text-slate-900">
                            {amendmentLabel(a.amendment_type, a.other_label)}
                          </div>
                          <div className="text-xs text-slate-500">
                            วันที่ {formatThaiDate(a.signed_date)} • ยอดชำระ {formatBaht(a.total_amount)} ฿
                          </div>
                        </div>
                        {a.approval_status === 'pending_approval' ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                            🔒 รออนุมัติ (ล็อก PDF)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onPrint('amendment', a.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            พิมพ์ PDF
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* PT Agreements */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  แพ็กเกจ Personal Training ({selectedDetail.ptAgreements.length})
                </h3>
                {selectedDetail.ptAgreements.length === 0 ? (
                  <p className="text-xs text-slate-400">ยังไม่มีแพ็กเกจ PT</p>
                ) : (
                  <div className="space-y-2">
                    {selectedDetail.ptAgreements.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-semibold text-sm text-slate-900">
                            #{p.agreement_no} • {p.package_name} ({p.sessions_total} ครั้ง / {p.duration_days} วัน)
                          </div>
                          <div className="text-xs text-slate-500">
                            เทรนเนอร์: {p.trainer1_name || '-'} • หมดอายุ {formatThaiDate(p.expiry_date)} •{' '}
                            {formatBaht(p.total_price)} ฿
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1">
                            <button
                              type="button"
                              onClick={() => handleUsePt(p.id, -1)}
                              className="p-1 hover:bg-emerald-200/60 rounded cursor-pointer"
                            >
                              <Minus className="w-3 h-3 text-emerald-900" />
                            </button>
                            <span className="text-xs font-bold text-emerald-900 px-1">
                              {p.sessions_used}/{p.sessions_total}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUsePt(p.id, 1)}
                              className="p-1 hover:bg-emerald-200/60 rounded cursor-pointer"
                            >
                              <Plus className="w-3 h-3 text-emerald-900" />
                            </button>
                          </div>
                          {p.approval_status === 'pending_approval' ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                              🔒 รออนุมัติ (ล็อก PDF)
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onPrint('pt', p.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              พิมพ์ PDF
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
