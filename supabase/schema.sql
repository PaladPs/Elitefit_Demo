-- ELITEFIT Digital Membership & Form System — PostgreSQL Schema for Supabase
-- Run this once in Supabase Dashboard -> SQL Editor -> New query -> Run

-- 1. Members table
create table if not exists public.members (
  id bigint generated always as identity primary key,
  member_code text unique not null,
  first_name text not null,
  last_name text not null,
  dob date,
  gender text,
  national_id text,
  mobile text,
  home_work_phone text,
  address text,
  email text,
  emergency_contact text,
  emergency_phone text,
  contact_prefs jsonb not null default '[]'::jsonb,
  parq_answers jsonb not null default '[false,false,false,false,false,false,false]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Memberships table
create table if not exists public.memberships (
  id bigint generated always as identity primary key,
  contract_no text unique not null,
  member_id bigint not null references public.members(id) on delete cascade,
  consultant text,
  reception_by text,
  manager_name text,
  plan_category text not null,
  duration_months integer,
  pass_sessions_total integer,
  pass_sessions_used integer not null default 0,
  corporate_type text,
  corporate_name text,
  free_pt_hours integer,
  prorated_fee numeric(12, 2) not null default 0,
  monthly_fee numeric(12, 2) not null default 0,
  lump_sum_fee numeric(12, 2) not null default 0,
  health_check_fee numeric(12, 2) not null default 0,
  subtotal numeric(12, 2) not null default 0,
  vat_amount numeric(12, 2) not null default 0,
  total_contract_amount numeric(12, 2) not null default 0,
  paid_on_contract_date numeric(12, 2) not null default 0,
  installment_count integer not null default 1,
  installment_note text,
  start_date date,
  end_date date,
  first_billing_day integer,
  payment_method text not null default 'transfer',
  card_brand text,
  cardholder_name text,
  card_last4 text,
  card_expiry text,
  status text not null default 'active',
  approval_status text not null default 'pending_approval',
  approved_by text,
  approved_at timestamptz,
  member_signature text,
  manager_signature text,
  signed_date date,
  created_at timestamptz not null default now()
);

-- 3. Amendments table
create table if not exists public.amendments (
  id bigint generated always as identity primary key,
  member_id bigint not null references public.members(id) on delete cascade,
  membership_id bigint references public.memberships(id) on delete set null,
  amendment_type text not null,
  other_label text,
  effective_date date,
  new_plan_category text,
  new_duration_months integer,
  freeze_days integer,
  freeze_start_date date,
  freeze_end_date date,
  previous_end_date date,
  new_end_date date,
  fee_before_vat numeric(12, 2) not null default 0,
  vat_amount numeric(12, 2) not null default 0,
  total_amount numeric(12, 2) not null default 0,
  installment_count integer not null default 1,
  installment_note text,
  paid_date date,
  card_brand text,
  cardholder_name text,
  card_last4 text,
  card_expiry text,
  monthly_charge_amount numeric(12, 2) not null default 0,
  details text,
  processed_by text,
  approval_status text not null default 'pending_approval',
  approved_by text,
  approved_at timestamptz,
  member_signature text,
  manager_signature text,
  signed_date date,
  created_at timestamptz not null default now()
);

-- 4. Personal Training Agreements table
create table if not exists public.pt_agreements (
  id bigint generated always as identity primary key,
  agreement_no text unique not null,
  member_id bigint not null references public.members(id) on delete cascade,
  coach_tier text not null default 'personal_trainer',
  trainer1_name text,
  trainer1_grading text,
  trainer2_name text,
  trainer2_grading text,
  package_group text not null,
  package_name text not null,
  packages_json jsonb not null default '[]'::jsonb,
  sessions_total integer not null,
  sessions_used integer not null default 0,
  duration_days integer not null,
  purchase_date date,
  expiry_date date,
  price_before_vat numeric(12, 2) not null default 0,
  vat_amount numeric(12, 2) not null default 0,
  total_price numeric(12, 2) not null default 0,
  installment_count integer not null default 1,
  installment_note text,
  promo_note text,
  payment_status text not null default 'paid',
  payment_date date,
  consultant text,
  reception_by text,
  manager_name text,
  approval_status text not null default 'pending_approval',
  approved_by text,
  approved_at timestamptz,
  member_signature text,
  manager_signature text,
  signed_date date,
  created_at timestamptz not null default now()
);

-- Indexes for fast lookups & foreign key joins
create index if not exists idx_members_mobile on public.members (mobile);
create index if not exists idx_memberships_member_id on public.memberships (member_id);
create index if not exists idx_memberships_approval_status on public.memberships (approval_status);
create index if not exists idx_amendments_member_id on public.amendments (member_id);
create index if not exists idx_amendments_membership_id on public.amendments (membership_id);
create index if not exists idx_amendments_approval_status on public.amendments (approval_status);
create index if not exists idx_pt_agreements_member_id on public.pt_agreements (member_id);
create index if not exists idx_pt_agreements_approval_status on public.pt_agreements (approval_status);

-- Enable Row Level Security (RLS) on all tables in public schema
-- No public/anon policies are added so external browsers cannot query PII directly;
-- the Express backend accesses Supabase strictly server-side using the secret/service_role key.
alter table public.members enable row level security;
alter table public.memberships enable row level security;
alter table public.amendments enable row level security;
alter table public.pt_agreements enable row level security;

-- Explicit grants for server-side service_role (required on newer Supabase projects)
grant usage on schema public to service_role;
grant all on table public.members, public.memberships, public.amendments, public.pt_agreements to service_role;
grant usage, select on all sequences in schema public to service_role;
