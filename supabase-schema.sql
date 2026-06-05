create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  company text,
  role text,
  job_link text,
  job_description text not null,
  cv_excerpt text,
  score integer not null,
  recommendation text,
  date_applied date,
  follow_up_date date,
  notes text,
  generated_cv_version text,
  missing_skills text[] not null default '{}',
  tailored_bullets text[] not null default '{}',
  cover_letter text not null,
  recruiter_message text not null,
  status text not null default 'Drafted'
);

alter table public.applications
  add column if not exists job_link text,
  add column if not exists recommendation text,
  add column if not exists date_applied date,
  add column if not exists follow_up_date date,
  add column if not exists notes text,
  add column if not exists generated_cv_version text;

alter table public.applications enable row level security;

create policy "Allow anon inserts"
on public.applications
for insert
to anon
with check (true);

create policy "Allow anon reads"
on public.applications
for select
to anon
using (true);
