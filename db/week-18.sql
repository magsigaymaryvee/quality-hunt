-- db/week-18.sql
-- Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run.
-- Safe to run again: "if not exists" skips anything that's already there.

-- 1. Contact messages (the dashboard already counts these)
create table if not exists messages (
  id          serial primary key,
  name        text        not null,
  email       text        not null,
  body        text        not null,
  status      text        not null default 'new',  -- 'new' or 'read'
  created_at  timestamptz not null default now()
);

-- If you made the table before, these add any missing columns
alter table messages add column if not exists name       text;
alter table messages add column if not exists email      text;
alter table messages add column if not exists body       text;
alter table messages add column if not exists status     text not null default 'new';
alter table messages add column if not exists created_at timestamptz not null default now();

-- 2. Posts need a "last changed" time and a unique slug (the admin Posts page uses both)
alter table posts add column if not exists updated_at timestamptz not null default now();
create unique index if not exists posts_slug_key on posts (slug);

-- 3. Check: you should see the columns listed
select table_name, column_name, data_type
from information_schema.columns
where table_name in ('messages', 'posts')
order by table_name, ordinal_position;
