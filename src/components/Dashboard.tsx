import React, { useEffect, useState } from 'react';
import {
  Dumbbell,
  FileEdit,
  Printer,
  Ticket,
  UserPlus,
  Users,
  Activity,
} from 'lucide-react';
import { api } from '../api';
import type { Amendment, Membership, PtAgreement } from '../types';
import { amendmentLabel, formatBaht, formatThaiDate, planLabel } from '../types';

interface Props {
  onNavigate: (tab: 'new-member' | 'amendment' | 'pt' | 'members') => void;
  onPrint: (type: 'membership' | 'amendment' | 'pt', id: number) => void;
}

export const Dashboard: React.FC<Props> = ({ onNavigate, onPrint }) => {
  const [data, setData] = useState<{
    stats: {
      totalMembers: number;
      activeMemberships: number;
      activePasses: number;
      activePt: number;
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
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Hero / Quick Actions */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              ELITEFIT Front-Desk Form System
            </h1>
            <p className="text-slate-300 text-sm mt-1">
              ระบบกรอกแบบฟอร์มสมาชิกออนไลน์ — ใบสมัครสมาชิก, แบบฟอร์มต่ออายุ/พักสมาชิก (Amendment), และสัญญา Personal Training
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('new-member')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E85349] hover:bg-[#d64339] text-white font-semibold text-sm transition-colors cursor-pointer"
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'สมาชิกทั้งหมด / Total Members',
            value: stats.totalMembers,
            icon: Users,
            color: 'bg-rose-50 text-[#E85349]',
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
        {/* Recent Applications */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-slate-900">ใบสมัครล่าสุด / Recent Applications</h2>
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="text-xs font-semibold text-[#E85349] hover:underline cursor-pointer"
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
                    <div className="text-xs text-slate-500">
                      {ms.member_code} • {planLabel(ms.plan_category)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPrint('membership', ms.id)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
                    title="พิมพ์ PDF"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Amendments */}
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
                  <button
                    type="button"
                    onClick={() => onPrint('amendment', a.id)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
                    title="พิมพ์ PDF"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent PT */}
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
                  <button
                    type="button"
                    onClick={() => onPrint('pt', p.id)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
                    title="พิมพ์ PDF"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
