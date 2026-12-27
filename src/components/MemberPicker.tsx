import React, { useEffect, useState } from 'react';
import { Search, UserCheck } from 'lucide-react';
import { api } from '../api';
import type { Member } from '../types';
import { formatThaiDate, planLabel } from '../types';

interface Props {
  selectedMember: Member | null;
  onSelect: (member: Member) => void;
  preselectId?: number | null;
}

export const MemberPicker: React.FC<Props> = ({ selectedMember, onSelect, preselectId }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Member[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getMembers(query)
      .then((rows) => {
        if (!active) return;
        setResults(rows);
        if (preselectId && !selectedMember) {
          const found = rows.find((r) => r.id === preselectId);
          if (found) onSelect(found);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [query, preselectId]);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700">
        ค้นหาสมาชิก / Search Member <span className="text-rose-500">*</span>
      </label>
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="พิมพ์รหัสสมาชิก, ชื่อ-นามสกุล, หรือเบอร์โทร (Search by ID, Name, Phone)..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#E85349]/30 focus:border-[#E85349]"
        />
        {open && results.length > 0 && (
          <div className="absolute z-20 mt-1 w-full max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl divide-y divide-slate-100">
            {results.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelect(m);
                  setOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-rose-50/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div>
                  <div className="font-semibold text-sm text-slate-900">
                    {m.first_name} {m.last_name}{' '}
                    <span className="text-xs font-mono text-[#E85349] bg-rose-50 px-1.5 py-0.5 rounded ml-1">
                      {m.member_code}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {m.mobile || 'ไม่ระบุเบอร์โทร'} • {planLabel(m.latest_plan)}
                    {m.latest_end_date ? ` (หมดอายุ ${formatThaiDate(m.latest_end_date, true)})` : ''}
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-400">เลือก</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedMember && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-emerald-950">
                {selectedMember.first_name} {selectedMember.last_name}
                <span className="ml-2 font-mono text-xs bg-white px-2 py-0.5 rounded border border-emerald-200 text-emerald-800">
                  {selectedMember.member_code}
                </span>
              </div>
              <div className="text-xs text-emerald-800/80">
                โทร: {selectedMember.mobile || '-'} • แพ็กเกจล่าสุด: {planLabel(selectedMember.latest_plan)}
                {selectedMember.latest_end_date
                  ? ` (หมดอายุ ${formatThaiDate(selectedMember.latest_end_date, true)})`
                  : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
          >
            เปลี่ยนสมาชิก
          </button>
        </div>
      )}
    </div>
  );
};
