import React, { useEffect, useState } from 'react';
import {
  Dumbbell,
  FileEdit,
  LayoutDashboard,
  Lock,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from './api';
import type { UserRole } from './types';
import { EliteFitLogo } from './components/EliteFitLogo';
import { Dashboard } from './components/Dashboard';
import { MembershipForm } from './components/MembershipForm';
import { AmendmentForm } from './components/AmendmentForm';
import { PtForm } from './components/PtForm';
import { MembersDirectory } from './components/MembersDirectory';
import { ApprovalsQueue } from './components/ApprovalsQueue';
import { PrintPreview } from './components/PrintPreview';

type Tab = 'dashboard' | 'new-member' | 'amendment' | 'pt' | 'approvals' | 'members';

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [role, setRole] = useState<UserRole>('staff');
  const [managerModalOpen, setManagerModalOpen] = useState(false);
  const [managerPassword, setManagerPassword] = useState('');
  const [managerAuthError, setManagerAuthError] = useState('');
  const [pendingCount, setPendingCount] = useState<number>(0);

  const requestManagerMode = () => {
    if (role === 'manager') return;
    setManagerPassword('');
    setManagerAuthError('');
    setManagerModalOpen(true);
  };

  const handleManagerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (managerPassword === 'admin1234') {
      setRole('manager');
      setManagerModalOpen(false);
      setManagerPassword('');
      setManagerAuthError('');
    } else {
      setManagerAuthError('รหัสผ่านไม่ถูกต้อง / Incorrect password');
    }
  };
  const [preselectMemberId, setPreselectMemberId] = useState<number | null>(null);
  const [printTarget, setPrintTarget] = useState<{
    type: 'membership' | 'amendment' | 'pt';
    id: number;
  } | null>(null);

  const refreshPendingCount = () => {
    api
      .getDashboard()
      .then((d) => setPendingCount(d.stats.pendingApprovals || 0))
      .catch(() => {});
  };

  useEffect(() => {
    refreshPendingCount();
  }, [tab]);

  if (printTarget) {
    return (
      <PrintPreview
        type={printTarget.type}
        id={printTarget.id}
        onClose={() => setPrintTarget(null)}
      />
    );
  }

  const navItems: {
    id: Tab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'หน้าหลัก', icon: LayoutDashboard },
    { id: 'new-member', label: 'สมัครสมาชิก', icon: UserPlus },
    { id: 'amendment', label: 'ต่ออายุ/Amend', icon: FileEdit },
    { id: 'pt', label: 'สัญญา PT', icon: Dumbbell },
    { id: 'approvals', label: 'รออนุมัติ', icon: ShieldCheck, badge: pendingCount },
    { id: 'members', label: 'สมาชิก', icon: Users },
  ];

  const RoleSwitcher = () => (
    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
      <button
        type="button"
        onClick={() => setRole('staff')}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer transition-colors ${
          role === 'staff' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
        }`}
      >
        <UserCheck className="w-3.5 h-3.5" />
        Admin
      </button>
      <button
        type="button"
        onClick={requestManagerMode}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer transition-colors ${
          role === 'manager' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-500'
        }`}
      >
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        Manager
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 overflow-x-hidden">
      {/* Responsive Header: 2 clean rows on mobile, 1 row on desktop */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          {/* Top Row (Mobile: Logo + Role Switcher | Desktop: Logo + Nav + Role Switcher) */}
          <div className="h-14 md:h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setPreselectMemberId(null);
                setTab('dashboard');
              }}
              className="cursor-pointer shrink-0"
            >
              <EliteFitLogo compact />
            </button>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPreselectMemberId(null);
                      setTab(item.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EF5B2B] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                          active ? 'bg-white text-[#EF5B2B]' : 'bg-amber-500 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <RoleSwitcher />
          </div>

          {/* Mobile Nav Row (full-width scrollable pills, never clips logo) */}
          <nav className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-2.5 pt-1 -mx-3 px-3 border-t border-slate-100 no-scrollbar">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPreselectMemberId(null);
                    setTab(item.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EF5B2B] text-white shadow-xs'
                      : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                        active ? 'bg-white text-[#EF5B2B]' : 'bg-amber-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-3 sm:px-6 py-4 sm:py-6">
        {tab === 'dashboard' && (
          <Dashboard
            onNavigate={(next) => {
              setPreselectMemberId(null);
              setTab(next);
            }}
            onPrint={(type, id) => setPrintTarget({ type, id })}
          />
        )}

        {tab === 'new-member' && (
          <MembershipForm
            role={role}
            onSaved={(membershipId) => {
              refreshPendingCount();
              setPrintTarget({ type: 'membership', id: membershipId });
            }}
          />
        )}

        {tab === 'amendment' && (
          <AmendmentForm
            role={role}
            preselectMemberId={preselectMemberId}
            onSaved={(amendmentId) => {
              refreshPendingCount();
              setPrintTarget({ type: 'amendment', id: amendmentId });
            }}
          />
        )}

        {tab === 'pt' && (
          <PtForm
            role={role}
            preselectMemberId={preselectMemberId}
            onSaved={(ptId) => {
              refreshPendingCount();
              setPrintTarget({ type: 'pt', id: ptId });
            }}
            onPrintMembership={(membershipId) => {
              setPrintTarget({ type: 'membership', id: membershipId });
            }}
          />
        )}

        {tab === 'approvals' && (
          <ApprovalsQueue
            role={role}
            onSwitchToManager={requestManagerMode}
            onPrint={(type, id) => setPrintTarget({ type, id })}
            onUpdated={refreshPendingCount}
          />
        )}

        {tab === 'members' && (
          <MembersDirectory
            onOpenAmendment={(memberId) => {
              setPreselectMemberId(memberId);
              setTab('amendment');
            }}
            onOpenPt={(memberId) => {
              setPreselectMemberId(memberId);
              setTab('pt');
            }}
            onPrint={(type, id) => setPrintTarget({ type, id })}
          />
        )}
      </main>

      {/* Manager Password Modal */}
      {managerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleManagerLogin}
            className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">เข้าสู่โหมด Manager</h3>
                  <p className="text-[11px] text-slate-500">กรอกรหัสผ่านผู้จัดการฟิตเนส</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setManagerModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                รหัสผ่าน / Password
              </label>
              <input
                autoFocus
                type="password"
                value={managerPassword}
                onChange={(e) => {
                  setManagerPassword(e.target.value);
                  setManagerAuthError('');
                }}
                placeholder="กรอกรหัสผ่าน..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#EF5B2B]/30 focus:border-[#EF5B2B]"
              />
              {managerAuthError && (
                <p className="text-xs font-semibold text-rose-600 mt-1.5">{managerAuthError}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setManagerModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                ยืนยัน / Login
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
