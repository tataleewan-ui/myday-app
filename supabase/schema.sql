-- รันไฟล์นี้ใน Supabase SQL Editor เพื่อสร้างตารางและสิทธิ์ความปลอดภัย (RLS)

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'study',
  done boolean not null default false,
  synced boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.schedule_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_of_week int not null check (day_of_week >= 0 and day_of_week <= 6),
  start_time text not null,
  end_time text not null,
  title text not null,
  room text default '',
  category text not null default 'study',
  google_event_id text,
  synced boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  channel text not null check (channel in ('google', 'youtube')),
  stage text not null default 'idea' check (stage in ('idea', 'script', 'shoot', 'edit', 'done')),
  due_date date not null,
  notes text default '',
  google_event_id text,
  synced boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  title text not null,
  due_date date not null,
  done boolean not null default false,
  google_event_id text,
  synced boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  exam_type text not null default 'สอบกลางภาค',
  exam_date date not null,
  exam_time text not null default '09:00 - 11:00',
  room text default '',
  google_event_id text,
  synced boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.user_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  weekly_streak int not null default 0,
  sync_settings jsonb not null default '{"twoWay": true, "pullClasses": true, "pushDeadlines": true, "pushExams": true}'::jsonb,
  push_subscription jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.weekly_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_label text not null,
  google_done int not null default 0,
  yt_done int not null default 0,
  met_goal boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (ให้เข้าถึงได้เฉพาะข้อมูลของบัญชีตัวเอง)
alter table public.todos enable row level security;
alter table public.schedule_events enable row level security;
alter table public.videos enable row level security;
alter table public.assignments enable row level security;
alter table public.exams enable row level security;
alter table public.user_stats enable row level security;
alter table public.weekly_history enable row level security;

create policy "own_todos" on public.todos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_schedule" on public.schedule_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_videos" on public.videos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_assignments" on public.assignments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_exams" on public.exams for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_stats" on public.user_stats for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_history" on public.weekly_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
