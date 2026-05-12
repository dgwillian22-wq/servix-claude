-- SERVIX Database Schema
-- Run this in your Supabase SQL editor

-- Enable extensions
create extension if not exists "uuid-ossp";
create extension if not exists "postgis" schema extensions;

-- ============================================================
-- USERS
-- ============================================================
create table if not exists users (
  id uuid primary key default uuid_generate_v4(),
  auth_id uuid unique references auth.users(id) on delete cascade,
  name text not null default '',
  email text unique not null,
  user_type text not null default 'client' check (user_type in ('client','pro','company','admin')),
  plan text not null default 'free' check (plan in ('free','pro','empresarial','vip')),
  plan_expires_at timestamptz,
  avatar text default '',
  photos text[] default '{}',
  bio text default '',
  role text default '', -- e.g. "Eletricista"
  tags text[] default '{}',
  rating numeric(3,2) default 5.0,
  reviews_count int default 0,
  whatsapp text default '',
  location_name text default '',
  coords jsonb default '{}', -- { lat, lng }
  pro_data jsonb default '{}', -- { company, years, employees, businessHours, socialLinks }
  is_online boolean default false,
  available_now boolean default false,
  available_until timestamptz,
  is_ai boolean default false,
  rep_score int default 0,
  response_time int default 0, -- minutes avg
  completed_matches int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- LIKES / SWIPES
-- ============================================================
create table if not exists likes (
  id uuid primary key default uuid_generate_v4(),
  from_id uuid not null references users(id) on delete cascade,
  to_id uuid not null references users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  is_super_like boolean default false,
  created_at timestamptz default now(),
  unique(from_id, to_id)
);

-- ============================================================
-- CHATS
-- ============================================================
create table if not exists chats (
  id uuid primary key default uuid_generate_v4(),
  user1_id uuid not null references users(id) on delete cascade,
  user2_id uuid not null references users(id) on delete cascade,
  last_message text default '',
  last_message_at timestamptz default now(),
  created_at timestamptz default now(),
  unique(user1_id, user2_id)
);

-- ============================================================
-- MESSAGES
-- ============================================================
create table if not exists messages (
  id uuid primary key default uuid_generate_v4(),
  chat_id uuid not null references chats(id) on delete cascade,
  sender_id uuid not null references users(id) on delete cascade,
  text text default '',
  type text not null default 'text' check (type in ('text','quote','review','system')),
  quote_price numeric(10,2),
  quote_desc text,
  quote_status text check (quote_status in ('pending','accepted','rejected')),
  is_read boolean default false,
  created_at timestamptz default now()
);

-- ============================================================
-- SOS REQUESTS
-- ============================================================
create table if not exists sos_requests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id) on delete cascade,
  category text not null,
  description text not null,
  location text default '',
  coords jsonb default '{}',
  budget numeric(10,2),
  status text not null default 'active' check (status in ('active','in_progress','resolved')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- SOS RESPONSES
-- ============================================================
create table if not exists sos_responses (
  id uuid primary key default uuid_generate_v4(),
  sos_id uuid not null references sos_requests(id) on delete cascade,
  pro_id uuid not null references users(id) on delete cascade,
  client_id uuid not null references users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz default now(),
  unique(sos_id, pro_id)
);

-- ============================================================
-- JOBS
-- ============================================================
create table if not exists jobs (
  id uuid primary key default uuid_generate_v4(),
  company_id uuid not null references users(id) on delete cascade,
  title text not null,
  description text not null,
  location text default '',
  salary text default '',
  type text default 'CLT' check (type in ('CLT','PJ','Freelance','Estágio')),
  category text default '',
  is_active boolean default true,
  created_at timestamptz default now()
);

-- ============================================================
-- JOB APPLICATIONS
-- ============================================================
create table if not exists job_applications (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references jobs(id) on delete cascade,
  candidate_id uuid not null references users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','viewed','accepted','rejected')),
  message text default '',
  created_at timestamptz default now(),
  unique(job_id, candidate_id)
);

-- ============================================================
-- REVIEWS
-- ============================================================
create table if not exists reviews (
  id uuid primary key default uuid_generate_v4(),
  reviewer_id uuid not null references users(id) on delete cascade,
  reviewed_id uuid not null references users(id) on delete cascade,
  chat_id uuid references chats(id),
  rating int not null check (rating between 1 and 5),
  comment text default '',
  created_at timestamptz default now(),
  unique(reviewer_id, reviewed_id, chat_id)
);

-- ============================================================
-- STORIES
-- ============================================================
create table if not exists stories (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id) on delete cascade,
  image text not null,
  caption text default '',
  expires_at timestamptz default (now() + interval '24 hours'),
  created_at timestamptz default now()
);

-- ============================================================
-- PAYMENTS / SUBSCRIPTIONS
-- ============================================================
create table if not exists payments (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references users(id) on delete cascade,
  mp_payment_id text unique,
  plan text not null,
  amount numeric(10,2),
  status text default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  created_at timestamptz default now()
);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_likes_to_id on likes(to_id);
create index if not exists idx_likes_from_id on likes(from_id);
create index if not exists idx_messages_chat_id on messages(chat_id);
create index if not exists idx_chats_user1 on chats(user1_id);
create index if not exists idx_chats_user2 on chats(user2_id);
create index if not exists idx_sos_status on sos_requests(status);
create index if not exists idx_jobs_company on jobs(company_id);

-- ============================================================
-- RLS POLICIES
-- ============================================================
alter table users enable row level security;
alter table likes enable row level security;
alter table chats enable row level security;
alter table messages enable row level security;
alter table sos_requests enable row level security;
alter table sos_responses enable row level security;
alter table jobs enable row level security;
alter table job_applications enable row level security;
alter table reviews enable row level security;
alter table stories enable row level security;
alter table payments enable row level security;

-- Users: public read, own write
create policy "users_public_read" on users for select using (true);
create policy "users_own_insert" on users for insert with check (auth.uid() = auth_id);
create policy "users_own_update" on users for update using (auth.uid() = auth_id);

-- Likes: own read/write
create policy "likes_read" on likes for select using (auth.uid() in (select auth_id from users where id = from_id or id = to_id));
create policy "likes_insert" on likes for insert with check (auth.uid() in (select auth_id from users where id = from_id));

-- Chats: participants only
create policy "chats_read" on chats for select using (auth.uid() in (select auth_id from users where id = user1_id or id = user2_id));
create policy "chats_insert" on chats for insert with check (true);
create policy "chats_update" on chats for update using (auth.uid() in (select auth_id from users where id = user1_id or id = user2_id));

-- Messages: chat participants
create policy "messages_read" on messages for select using (auth.uid() in (select u.auth_id from users u join chats c on (u.id = c.user1_id or u.id = c.user2_id) where c.id = chat_id));
create policy "messages_insert" on messages for insert with check (auth.uid() in (select auth_id from users where id = sender_id));
create policy "messages_update" on messages for update using (true);

-- SOS: public read, own write
create policy "sos_read" on sos_requests for select using (true);
create policy "sos_insert" on sos_requests for insert with check (auth.uid() in (select auth_id from users where id = user_id));
create policy "sos_update" on sos_requests for update using (auth.uid() in (select auth_id from users where id = user_id));

-- SOS responses
create policy "sos_resp_read" on sos_responses for select using (true);
create policy "sos_resp_insert" on sos_responses for insert with check (auth.uid() in (select auth_id from users where id = pro_id));

-- Jobs: public read, company write
create policy "jobs_read" on jobs for select using (is_active = true);
create policy "jobs_insert" on jobs for insert with check (auth.uid() in (select auth_id from users where id = company_id));
create policy "jobs_update" on jobs for update using (auth.uid() in (select auth_id from users where id = company_id));

-- Job applications
create policy "jobapp_read" on job_applications for select using (true);
create policy "jobapp_insert" on job_applications for insert with check (auth.uid() in (select auth_id from users where id = candidate_id));

-- Reviews
create policy "reviews_read" on reviews for select using (true);
create policy "reviews_insert" on reviews for insert with check (auth.uid() in (select auth_id from users where id = reviewer_id));

-- Stories: public read, own write
create policy "stories_read" on stories for select using (expires_at > now());
create policy "stories_insert" on stories for insert with check (auth.uid() in (select auth_id from users where id = user_id));
create policy "stories_delete" on stories for delete using (auth.uid() in (select auth_id from users where id = user_id));

-- Payments
create policy "payments_read" on payments for select using (auth.uid() in (select auth_id from users where id = user_id));
create policy "payments_insert" on payments for insert with check (true);
create policy "payments_update" on payments for update using (true);

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Update updated_at automatically
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger users_updated_at before update on users for each row execute procedure update_updated_at();
create trigger sos_updated_at before update on sos_requests for each row execute procedure update_updated_at();

-- Calculate reputation score
create or replace function calc_rep_score(user_id uuid)
returns int as $$
declare
  avg_rating numeric;
  resp_time int;
  matches int;
  score int;
begin
  select coalesce(avg(rating), 5.0) into avg_rating from reviews where reviewed_id = user_id;
  select coalesce(response_time, 30), coalesce(completed_matches, 0)
    into resp_time, matches
    from users where id = user_id;

  score := (avg_rating * 20)::int
         + greatest(0, 20 - resp_time)
         + least(30, matches);

  return least(100, score);
end;
$$ language plpgsql;
