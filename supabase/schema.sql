-- FitX Database Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users profile (extends Supabase auth.users)
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  name text not null,
  height_cm numeric(5,1),
  weight_kg numeric(5,1),
  age integer,
  goal text check (goal in ('bulk', 'cut', 'recomp', 'strength', 'endurance')),
  fitness_level text check (fitness_level in ('beginner', 'intermediate', 'advanced')),
  goal_description text,
  target_weight_kg numeric(5,1),
  activity_level text not null default 'moderate' 
    check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  onboarding_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Influencers master list
create table public.influencers (
  id uuid default uuid_generate_v4() primary key,
  x_handle text unique not null,
  name text not null,
  category text not null check (category in ('science', 'strength', 'volume', 'aesthetics', 'nutrition', 'mindset')),
  avatar_url text,
  description text,
  tags text[] default '{}',
  match_goals text[] default '{}',
  is_active boolean default true,
  created_at timestamptz default now()
);

-- User <> Influencer relationship
create table public.user_influencers (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  influencer_id uuid references public.influencers(id) on delete cascade not null,
  weight_score integer default 7 check (weight_score between 1 and 10),
  is_active boolean default true,
  created_at timestamptz default now(),
  unique(user_id, influencer_id)
);

-- Daily plans (AI generated)
create table public.daily_plans (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  date date not null,
  workout_json jsonb,
  nutrition_json jsonb,
  x_insights_json jsonb,
  ai_generated_at timestamptz default now(),
  unique(user_id, date)
);

-- Food logs
create table public.food_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  date date not null default current_date,
  food_name text not null,
  amount_g numeric(7,1) not null,
  calories numeric(7,1) not null,
  protein numeric(6,1) default 0,
  carbs numeric(6,1) default 0,
  fat numeric(6,1) default 0,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  logged_at timestamptz default now()
);

-- Daily progress tracking
create table public.daily_progress (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  date date not null default current_date,
  weight_kg numeric(5,1),
  water_ml integer default 0,
  workout_completed boolean default false,
  notes text,
  created_at timestamptz default now(),
  unique(user_id, date)
);

-- Seed influencers
insert into public.influencers (x_handle, name, category, description, tags, match_goals) values
  ('JeffNippard', 'Jeff Nippard', 'science', 'Bilim tabanlı antrenman ve beslenme içerikleri. Natural powerlifter.', 
   array['doğal', 'bilim', 'hipertrofi', 'güç'], array['bulk', 'strength', 'recomp']),
  
  ('MikeIsraetel', 'Dr. Mike Israetel', 'volume', 'RP Strength kurucusu. Volume ve periodizasyon uzmanı.',
   array['volume', 'periodizasyon', 'hypertrophy'], array['bulk', 'recomp']),
  
  ('cbum', 'Chris Bumstead', 'aesthetics', 'Classic Physique Mr. Olympia şampiyonu. Estetik vücut geliştirme.',
   array['estetik', 'klasik fizik', 'olympia'], array['bulk', 'cut', 'recomp']),
  
  ('AlphaDestiny', 'Alex Leonidas', 'strength', 'Naturel güç antrenmanı ve atletizm odaklı içerikler.',
   array['güç', 'natural', 'powerbuilding'], array['strength', 'bulk']),
  
  ('layne_norton', 'Layne Norton', 'science', 'PhD. Beslenme bilimi ve powerlifting uzmanı.',
   array['beslenme bilimi', 'diyet', 'güç'], array['cut', 'recomp', 'strength']),

  ('NataschaNoel', 'Natacha Noël', 'mindset', 'Sağlıklı beslenme ve vücut pozitifliği üzerine içerikler.',
   array['mindset', 'sağlıklı yaşam', 'beslenme'], array['cut', 'recomp', 'endurance']);

-- RLS Policies
alter table public.profiles enable row level security;
alter table public.user_influencers enable row level security;
alter table public.daily_plans enable row level security;
alter table public.food_logs enable row level security;
alter table public.daily_progress enable row level security;

create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Users can manage own influencer selections" on public.user_influencers 
  for all using (auth.uid() = user_id);

create policy "Users can manage own daily plans" on public.daily_plans 
  for all using (auth.uid() = user_id);

create policy "Users can manage own food logs" on public.food_logs 
  for all using (auth.uid() = user_id);

create policy "Users can manage own progress" on public.daily_progress 
  for all using (auth.uid() = user_id);

-- Influencers are public
create policy "Anyone can view influencers" on public.influencers for select using (true);

-- Auto-update updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger on_profile_updated
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
