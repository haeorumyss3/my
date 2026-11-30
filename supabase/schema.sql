-- 맛줄 데이터베이스 스키마
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣고 Run 하세요.

-- 사용자 프로필 (auth.users 와 1:1)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique check (char_length(nickname) between 1 and 20),
  bio text not null default '' check (char_length(bio) <= 60),
  created_at timestamptz not null default now()
);

-- 식당 (카카오 장소 id 앞에 'k', 예시 식당은 's')
create table if not exists public.places (
  id text primary key,
  name text not null,
  category text,
  lat double precision not null,
  lng double precision not null,
  url text,
  address text,
  updated_at timestamptz not null default now()
);

-- 내 순위: position 1 이 1위
create table if not exists public.rankings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  place_id text not null references public.places (id) on delete cascade,
  position int not null check (position > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, place_id)
);
create index if not exists rankings_place_idx on public.rankings (place_id);

-- 팔로우
create table if not exists public.follows (
  follower uuid not null references public.profiles (id) on delete cascade,
  followee uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);

-- 보안 규칙 (RLS): 누구나 읽기, 자기 것만 쓰기
alter table public.profiles enable row level security;
alter table public.places   enable row level security;
alter table public.rankings enable row level security;
alter table public.follows  enable row level security;

drop policy if exists "profiles read" on public.profiles;
drop policy if exists "profiles insert own" on public.profiles;
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
create policy "profiles insert own" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles update own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "places read" on public.places;
drop policy if exists "places insert" on public.places;
drop policy if exists "places update" on public.places;
create policy "places read" on public.places for select using (true);
create policy "places insert" on public.places for insert to authenticated with check (true);
create policy "places update" on public.places for update to authenticated using (true) with check (true);

drop policy if exists "rankings read" on public.rankings;
drop policy if exists "rankings write own" on public.rankings;
create policy "rankings read" on public.rankings for select using (true);
create policy "rankings write own" on public.rankings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "follows read" on public.follows;
drop policy if exists "follows write own" on public.follows;
create policy "follows read" on public.follows for select using (true);
create policy "follows write own" on public.follows for all to authenticated
  using (auth.uid() = follower) with check (auth.uid() = follower);
