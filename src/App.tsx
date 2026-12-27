import React, { useState } from 'react';
import { Dumbbell, FileEdit, LayoutDashboard, UserPlus, Users } from 'lucide-react';
import { EliteFitLogo } from './components/EliteFitLogo';
import { Dashboard } from './components/Dashboard';
import { MembershipForm } from './components/MembershipForm';
import { AmendmentForm } from './components/AmendmentForm';
import { PtForm } from './components/PtForm';
import { MembersDirectory } from './components/MembersDirectory';
import { PrintPreview } from './components/PrintPreview';

type Tab = 'dashboard' | 'new-member' | 'amendment' | 'pt' | 'members';

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [preselectMemberId, setPreselectMemberId] = useState<number | null>(null);
  const [printTarget, setPrintTarget] = useState<{
    type: 'membership' | 'amendment' | 'pt';
    id: number;
  } | null>(null);

  if (printTarget) {
    return (
      <PrintPreview
        type={printTarget.type}
        id={printTarget.id}
        onClose={() => setPrintTarget(null)}
      />
    );
  }

  const navItems: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'หน้าหลัก', icon: LayoutDashboard },
    { id: 'new-member', label: 'สมัครสมาชิกใหม่', icon: UserPlus },
    { id: 'amendment', label: 'ต่ออายุ / Amendment', icon: FileEdit },
    { id: 'pt', label: 'สัญญา PT', icon: Dumbbell },
    { id: 'members', label: 'รายชื่อสมาชิก', icon: Users },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setPreselectMemberId(null);
              setTab('dashboard');
            }}
            className="cursor-pointer"
          >
            <EliteFitLogo compact />
          </button>

          <nav className="flex items-center gap-1 overflow-x-auto">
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
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E85349] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-6 py-6">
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
            onSaved={(membershipId) => setPrintTarget({ type: 'membership', id: membershipId })}
          />
        )}

        {tab === 'amendment' && (
          <AmendmentForm
            preselectMemberId={preselectMemberId}
            onSaved={(amendmentId) => setPrintTarget({ type: 'amendment', id: amendmentId })}
          />
        )}

        {tab === 'pt' && (
          <PtForm
            preselectMemberId={preselectMemberId}
            onSaved={(ptId) => setPrintTarget({ type: 'pt', id: ptId })}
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
    </div>
  );
}
