import React, { useEffect, useState } from 'react';
import {
  Activity,
  Clock,
  Dumbbell,
  FileEdit,
  Printer,
  Ticket,
  UserPlus,
  Users,
} from 'lucide-react';
import { api } from '../api';
import type { Amendment, Membership, PtAgreement } from '../types';
import { amendmentLabel, formatBaht, formatThaiDate, planLabel } from '../types';

interface Props {
  onNavigate: (tab: 'new-member' | 'amendment' | 'pt' | 'approvals' | 'members') => void;
  onPrint: (type: 'membership' | 'amendment' | 'pt', id: number) => void;
}

export const Dashboard: React.FC<Props> = ({ onNavigate, onPrint }) => {
  const [data, setData] = useState<{
    stats: {
      totalMembers: number;
      activeMemberships: number;
      activePasses: number;
      activePt: number;
      pendingApprovals: number;
    };
    recentMemberships: Membership[];
    recentAmendments: Amendment[];
    recentPt: PtAgreement[];
  } | null>(null);

  useEffect(() => {
    api.getDashboard().then(setData).catch(() => {});
  }, []);

  const stats = data?.stats || {
    totalMembers: 0,
    activeMemberships: 0,
    activePasses: 0,
    activePt: 0,
    pendingApprovals: 0,
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Hero / Quick Actions */}
      <div className="bg-gradient-to-br from-[#2F2A29] via-[#433B39] to-[#2F2A29] rounded-2xl p-4 sm:p-6 text-white shadow-sm border border-[#5A504E]/30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              ELITEFIT Front-Desk Form System
            </h1>
            <p className="text-slate-300 text-sm mt-1">
              ระบบกรอกแบบฟอร์มสมาชิกออนไลน์ — ใบสมัครสมาชิก, แบบฟอร์มต่ออายุ/พักสมาชิก (Amendment), สัญญา PT และระบบอนุมัติผู้จัดการ
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('new-member')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EF5B2B] hover:bg-[#D94B1F] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              สมัครสมาชิกใหม่
            </button>
            <button
              type="button"
              onClick={() => onNavigate('amendment')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <FileEdit className="w-4 h-4" />
              ต่ออายุ / Amendment
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pt')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <Dumbbell className="w-4 h-4" />
              สัญญา PT
            </button>
          </div>
        </div>
      </div>

      {/* Pending Approvals Banner */}
      {stats.pendingApprovals > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-amber-950">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <strong>มี {stats.pendingApprovals} รายการ Pending Final Approval</strong>
              <div className="text-xs text-amber-800">
                รอผู้จัดการฟิตเนสตรวจสอบ แก้ไข และลงนามอนุมัติขั้นสุดท้าย
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('approvals')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            เปิดหน้ารออนุมัติ / Review Approvals
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'สมาชิกทั้งหมด / Total Members',
            value: stats.totalMembers,
            icon: Users,
            color: 'bg-rose-50 text-[#EF5B2B]',
          },
          {
            label: 'สมาชิกที่ใช้งานอยู่ / Active',
            value: stats.activeMemberships,
            icon: Activity,
            color: 'bg-emerald-50 text-emerald-600',
          },
          {
            label: 'Gym Pass คงเหลือ / Active Passes',
            value: stats.activePasses,
            icon: Ticket,
            color: 'bg-amber-50 text-amber-600',
          },
          {
            label: 'แพ็กเกจ PT คงเหลือ / Active PT',
            value: stats.activePt,
            icon: Dumbbell,
            color: 'bg-indigo-50 text-indigo-600',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4"
          >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
              <card.icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-extrabold text-slate-900">{card.value}</div>
              <div className="text-xs text-slate-500">{card.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900">ใบสมัครล่าสุด / Recent Applications</h2>
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="text-xs font-semibold text-[#EF5B2B] hover:underline cursor-pointer"
            >
              ดูทั้งหมด
            </button>
          </div>
          {!data?.recentMemberships.length ? (
            <p className="text-xs text-slate-400 py-4 text-center">ยังไม่มีรายการ</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentMemberships.map((ms) => (
                <div key={ms.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">
                      {ms.first_name} {ms.last_name}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <span>
                        {ms.member_code} • {planLabel(ms.plan_category)}
                      </span>
                      {ms.approval_status === 'pending_approval' && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                  {ms.approval_status === 'pending_approval' ? (
                    <span
                      title="รออนุมัติจาก Manager ก่อนพิมพ์ PDF"
                      className="p-1.5 rounded-lg text-slate-300 cursor-not-allowed shrink-0"
                    >
                      <Clock className="w-4 h-4" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPrint('membership', ms.id)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
                      title="พิมพ์ PDF"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-sm text-slate-900">รายการ Amendment ล่าสุด</h2>
          {!data?.recentAmendments.length ? (
            <p className="text-xs text-slate-400 py-4 text-center">ยังไม่มีรายการ</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentAmendments.map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">
                      {a.first_name} {a.last_name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {amendmentLabel(a.amendment_type, a.other_label)} •{' '}
                      {formatThaiDate(a.signed_date, true)}
                    </div>
                  </div>
                  {a.approval_status === 'pending_approval' ? (
                    <span
                      title="รออนุมัติจาก Manager ก่อนพิมพ์ PDF"
                      className="p-1.5 rounded-lg text-slate-300 cursor-not-allowed shrink-0"
                    >
                      <Clock className="w-4 h-4" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPrint('amendment', a.id)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
                      title="พิมพ์ PDF"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="font-bold text-sm text-slate-900">สัญญา PT ล่าสุด / Recent PT</h2>
          {!data?.recentPt.length ? (
            <p className="text-xs text-slate-400 py-4 text-center">ยังไม่มีรายการ</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentPt.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">
                      {p.first_name} {p.last_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {p.package_name} ({p.sessions_total} ครั้ง) • {formatBaht(p.total_price)} ฿
                    </div>
                  </div>
                  {p.approval_status === 'pending_approval' ? (
                    <span
                      title="รออนุมัติจาก Manager ก่อนพิมพ์ PDF"
                      className="p-1.5 rounded-lg text-slate-300 cursor-not-allowed shrink-0"
                    >
                      <Clock className="w-4 h-4" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPrint('pt', p.id)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
                      title="พิมพ์ PDF"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
