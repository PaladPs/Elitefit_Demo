import React from 'react';

const THAI_MONTHS = [
  'ม.ค. (01)',
  'ก.พ. (02)',
  'มี.ค. (03)',
  'เม.ย. (04)',
  'พ.ค. (05)',
  'มิ.ย. (06)',
  'ก.ค. (07)',
  'ส.ค. (08)',
  'ก.ย. (09)',
  'ต.ค. (10)',
  'พ.ย. (11)',
  'ธ.ค. (12)',
];

interface Props {
  value: string; // ISO YYYY-MM-DD or ''
  onChange: (iso: string) => void;
  minYearBE?: number;
  maxYearBE?: number;
  className?: string;
}

export const ThaiDatePicker: React.FC<Props> = ({
  value,
  onChange,
  minYearBE = 2480,
  maxYearBE = 2580,
  className = '',
}) => {
  const parts = value && value.length >= 10 ? value.slice(0, 10).split('-') : [];
  const adYear = parts.length === 3 ? parseInt(parts[0], 10) : 0;
  const month = parts.length === 3 ? parseInt(parts[1], 10) : 0;
  const day = parts.length === 3 ? parseInt(parts[2], 10) : 0;
  const beYear = adYear ? adYear + 543 : 0;

  const daysInMonth =
    adYear && month ? new Date(adYear, month, 0).getDate() : 31;

  const update = (newBeYear: number, newMonth: number, newDay: number) => {
    if (!newBeYear || !newMonth || !newDay) {
      if (!newBeYear && !newMonth && !newDay) onChange('');
      return;
    }
    const y = newBeYear - 543;
    const maxD = new Date(y, newMonth, 0).getDate();
    const clampedDay = Math.min(newDay, maxD);
    const iso = `${String(y).padStart(4, '0')}-${String(newMonth).padStart(2, '0')}-${String(
      clampedDay
    ).padStart(2, '0')}`;
    onChange(iso);
  };

  const defaultBeYear = new Date().getFullYear() + 543;
  const years: number[] = [];
  for (let y = maxYearBE; y >= minYearBE; y--) {
    years.push(y);
  }

  return (
    <div className={`grid grid-cols-12 gap-1.5 ${className}`}>
      <select
        aria-label="วัน"
        value={day || ''}
        onChange={(e) => {
          const d = parseInt(e.target.value, 10);
          update(beYear || defaultBeYear, month || 1, d);
        }}
        className="col-span-3 px-2 py-2 rounded-xl border border-slate-300 bg-white text-sm"
      >
        <option value="">วัน</option>
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>

      <select
        aria-label="เดือน"
        value={month || ''}
        onChange={(e) => {
          const m = parseInt(e.target.value, 10);
          update(beYear || defaultBeYear, m, day || 1);
        }}
        className="col-span-5 px-2 py-2 rounded-xl border border-slate-300 bg-white text-sm"
      >
        <option value="">เดือน</option>
        {THAI_MONTHS.map((label, idx) => (
          <option key={idx} value={idx + 1}>
            {label}
          </option>
        ))}
      </select>

      <select
        aria-label="ปี พ.ศ."
        value={beYear || ''}
        onChange={(e) => {
          const y = parseInt(e.target.value, 10);
          update(y, month || 1, day || 1);
        }}
        className="col-span-4 px-2 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
      >
        <option value="">พ.ศ.</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
};
