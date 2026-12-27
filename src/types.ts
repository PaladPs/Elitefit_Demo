export interface Member {
  id: number;
  member_code: string;
  first_name: string;
  last_name: string;
  dob: string | null;
  gender: string | null;
  national_id: string | null;
  mobile: string | null;
  home_work_phone: string | null;
  address: string | null;
  email: string | null;
  emergency_contact: string | null;
  emergency_phone: string | null;
  contact_prefs: string[];
  parq_answers: boolean[];
  created_at: string;
  // Computed fields in list view
  latest_plan?: string | null;
  latest_end_date?: string | null;
  latest_status?: string | null;
  latest_membership_id?: number | null;
  latest_pass_total?: number | null;
  latest_pass_used?: number | null;
  pt_count?: number;
  amendment_count?: number;
}

export interface Membership {
  id: number;
  contract_no: string;
  member_id: number;
  consultant: string | null;
  reception_by: string | null;
  manager_name: string | null;
  plan_category: 'gym_only' | 'gym_unlimited' | 'gym_pass' | 'corporate';
  duration_months: number | null;
  pass_sessions_total: number | null;
  pass_sessions_used: number;
  corporate_type: string | null;
  corporate_name: string | null;
  prorated_fee: number;
  monthly_fee: number;
  lump_sum_fee: number;
  health_check_fee: number;
  subtotal: number;
  vat_amount: number;
  total_contract_amount: number;
  paid_on_contract_date: number;
  installment_note: string | null;
  start_date: string | null;
  end_date: string | null;
  first_billing_day: number | null;
  payment_method: string;
  card_brand: string | null;
  cardholder_name: string | null;
  card_last4: string | null;
  card_expiry: string | null;
  status: 'active' | 'frozen' | 'expired' | 'cancelled';
  member_signature: string | null;
  manager_signature: string | null;
  signed_date: string | null;
  created_at: string;
  // Joined fields
  member_code?: string;
  first_name?: string;
  last_name?: string;
  mobile?: string;
}

export interface Amendment {
  id: number;
  member_id: number;
  membership_id: number | null;
  amendment_type: 'payment_update' | 'upgrade' | 'change_plan' | 'freeze' | 'recommit' | 'other';
  other_label: string | null;
  effective_date: string | null;
  new_plan_category: string | null;
  new_duration_months: number | null;
  freeze_start_date: string | null;
  freeze_end_date: string | null;
  previous_end_date: string | null;
  new_end_date: string | null;
  fee_before_vat: number;
  vat_amount: number;
  total_amount: number;
  paid_date: string | null;
  card_brand: string | null;
  cardholder_name: string | null;
  card_last4: string | null;
  card_expiry: string | null;
  monthly_charge_amount: number;
  details: string | null;
  processed_by: string | null;
  member_signature: string | null;
  manager_signature: string | null;
  signed_date: string | null;
  created_at: string;
  // Joined fields
  member_code?: string;
  first_name?: string;
  last_name?: string;
  mobile?: string;
}

export interface PtAgreement {
  id: number;
  agreement_no: string;
  member_id: number;
  trainer1_name: string | null;
  trainer1_grading: string | null;
  trainer2_name: string | null;
  trainer2_grading: string | null;
  package_group: 'new_member' | 'value' | 'freedom' | 'custom';
  package_name: string;
  sessions_total: number;
  sessions_used: number;
  duration_days: number;
  purchase_date: string | null;
  expiry_date: string | null;
  price_before_vat: number;
  vat_amount: number;
  total_price: number;
  payment_status: 'paid' | 'pending' | 'partial';
  payment_date: string | null;
  consultant: string | null;
  reception_by: string | null;
  manager_name: string | null;
  member_signature: string | null;
  manager_signature: string | null;
  signed_date: string | null;
  created_at: string;
  // Joined fields
  member_code?: string;
  first_name?: string;
  last_name?: string;
  mobile?: string;
}

export interface MemberDetail extends Member {
  memberships: Membership[];
  amendments: Amendment[];
  ptAgreements: PtAgreement[];
}

export const PARQ_QUESTIONS = [
  'แพทย์เคยแจ้งสมาชิกเกี่ยวกับปัญหาด้านโรคหัวใจ และแนะนำสมาชิกให้ออกกำลังกายตามคำแนะนำของแพทย์เท่านั้นหรือไม่',
  'สมาชิกเคยรู้สึกเจ็บหรือแน่นหน้าอกขณะออกกำลังกายหรือไม่',
  'ในช่วงเดือนที่ผ่านมา สมาชิกมีปัญหาเจ็บหรือแน่นหน้าอก เมื่อคุณไม่ได้ออกกำลังกายหรือไม่',
  'สมาชิกเคยเสียการทรงตัวเนื่องจากอาการวิงเวียนศีรษะหรือหมดสติหรือไม่',
  'สมาชิกมีปัญหาเกี่ยวกับกระดูกหรือข้อต่อที่อาการจะกำเริบ เนื่องจากการออกกำลังกายหรือไม่',
  'สมาชิกเคยได้รับการสั่งยาเกี่ยวกับโรคหัวใจ ยาที่มีผลกับความดันโลหิต หรือยาขับปัสสาวะหรือไม่',
  'สมาชิกทราบถึงเหตุผลอื่นที่ไม่ควรเพิ่มการออกกำลังกายหรือไม่ เช่น โรคเก๊าท์ เป็นต้น',
];

export const CONTACT_PREF_OPTIONS = [
  { key: 'mail', label: 'ไปรษณีย์ / Mail' },
  { key: 'phone', label: 'โทรศัพท์ / Phone' },
  { key: 'mobile', label: 'โทรศัพท์มือถือ / Mobile' },
  { key: 'sms', label: 'ข้อความทางมือถือ / SMS' },
  { key: 'email', label: 'อีเมล / Email' },
];

export const PT_PACKAGES = {
  new_member: [
    { name: 'HEALTH CHECK', sessions: 3, days: 30 },
    { name: 'PT START UP', sessions: 5, days: 30 },
  ],
  value: [
    { name: 'VALUE 10', sessions: 10, days: 45 },
    { name: 'VALUE 20', sessions: 20, days: 90 },
    { name: 'VALUE 30', sessions: 30, days: 120 },
    { name: 'VALUE 50', sessions: 50, days: 180 },
  ],
  freedom: [
    { name: 'FREEDOM 10', sessions: 10, days: 75 },
    { name: 'FREEDOM 20', sessions: 20, days: 120 },
    { name: 'FREEDOM 30', sessions: 30, days: 150 },
    { name: 'FREEDOM 50', sessions: 50, days: 210 },
  ],
};

export const PT_TERMS = [
  'ในกรณีที่คุณไม่สามารถทำครั้งการฝึกใดๆได้ภายในระยะเวลาวันหมดอายุที่กำหนด ให้ถือจำนวนครั้งที่เหลือเป็นโมฆะ การทิ้งระยะห่างของการฝึกมากกว่า 1 สัปดาห์ อาจทำให้ไม่บรรลุเป้าหมายได้ ดังนั้นควรวางแผนการออกกำลังกายให้ได้โดยเฉลี่ย 2 ครั้งต่อสัปดาห์',
  'ช่วงเวลาวันหมดอายุ ในการทำครั้งการฝึกของคุณจะไม่สามารถยืดเวลาได้หากคุณได้ทำการหยุดพักการเป็นสมาชิกชั่วคราวไว้ (FREEZE) ยกเว้นในกรณีที่มีใบรับรองแพทย์ระบุว่าห้ามออกกำลังกาย หรือเดินทางไปต่างประเทศ',
  'เพื่อให้การจัดเวลาการฝึกของคุณเป็นไปอย่างราบรื่น คุณต้องทำการนัดหมายวันและเวลาในการฝึกล่วงหน้ากับครูฝึกส่วนตัวอย่างน้อย 24 ชั่วโมง',
  'ที่อีลิทฟิต ครูฝึกส่วนตัวมีความมุ่งมั่นอย่างจริงจังต่อผลลัพธ์ในการออกกำลังกาย และมีความตั้งใจเป็นอย่างยิ่งในการจัดเวลาการให้บริการที่เหมาะสมที่สุดแก่สมาชิกแต่ละท่านที่ทำการฝึกส่วนตัวในแต่ละวัน หากมีเหตุการณ์ใดๆที่คุณไม่สามารถทำการฝึกได้ตามเวลาหรือจำเป็นต้องยกเลิกเวลาการฝึกที่ได้นัดหมายไว้ คุณต้องแจ้งให้ครูฝึกส่วนตัวของคุณทราบล่วงหน้า 4 ชั่วโมงเมื่อไม่สามารถมาตามนัดได้ มิฉะนั้นการนัดหมายดังกล่าวจะถูกหักว่าได้ทำการฝึกแล้ว และมีการคิดค่าบริการตามปกติ',
  'เพื่อเป็นการยืนยันความถูกต้องของจำนวนครั้งการฝึกของคุณ โปรดตรวจสอบจำนวนครั้งการฝึกที่ทำไปแล้วและจำนวนครั้งคงเหลือหลังการฝึกทุกครั้ง',
  'การซื้อแพ็กเกจการฝึกส่วนตัวนี้ ไม่สามารถคืนเงินได้ และ/หรือไม่สามารถโอนย้ายให้สมาชิกท่านอื่นได้',
];

export function planLabel(plan?: string | null): string {
  switch (plan) {
    case 'gym_only':
      return 'Gym Only';
    case 'gym_unlimited':
      return 'Gym Unlimited';
    case 'gym_pass':
      return 'Gym Pass (รายครั้ง)';
    case 'corporate':
      return 'Corporate';
    default:
      return plan || '-';
  }
}

export function amendmentLabel(type: string, otherLabel?: string | null): string {
  switch (type) {
    case 'recommit':
      return otherLabel || 'ต่ออายุสมาชิก / Recommit';
    case 'freeze':
      return otherLabel || 'พักสมาชิกชั่วคราว / Freeze Membership';
    case 'upgrade':
      return 'ยกระดับสถานภาพ / Upgrade';
    case 'change_plan':
      return 'เปลี่ยนประเภทสมาชิก / Change Plan';
    case 'payment_update':
      return 'อัพเดตข้อมูลการชำระเงิน / Update Payment';
    default:
      return otherLabel || 'อื่นๆ / Other';
  }
}

/** Formats ISO date YYYY-MM-DD into Thai Buddhist Era DD/MM/YYYY (e.g., 21/12/2569) */
export function formatThaiDate(iso?: string | null, shortYear = false): string {
  if (!iso) return '-';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  const beYear = parseInt(y, 10) + 543;
  const yrStr = shortYear ? String(beYear).slice(-2) : String(beYear);
  return `${d}/${m}/${yrStr}`;
}

export function addMonthsIso(isoDate: string, months: number): string {
  if (!isoDate) return '';
  const d = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return '';
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function addDaysIso(isoDate: string, days: number): string {
  if (!isoDate) return '';
  const d = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function calcVat(subtotal: number): { vat: number; total: number } {
  const vat = Math.round(subtotal * 0.07 * 100) / 100;
  const total = Math.round((subtotal + vat) * 100) / 100;
  return { vat, total };
}

export function formatBaht(n?: number | null): string {
  return Number(n || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
