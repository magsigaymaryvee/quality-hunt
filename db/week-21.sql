-- db/week-21.sql
-- 1. The monthly article plan (admin → This month)
-- 2. Sources for every post (shown as a numbered "Sources" list under the post)
-- Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run.
-- Safe to run again: "if not exists" skips anything that's already there.

create table if not exists content_plan (
  id          serial primary key,
  month       date        not null,                  -- always the 1st of the month, e.g. 2026-12-01
  title       text        not null,                  -- the article you plan to write
  category    text        not null default 'style',  -- style, home or money
  due_date    date,                                  -- when you want it live (optional)
  status      text        not null default 'idea',   -- idea, writing or done
  notes       text        not null default '',       -- sources to look at, photos to take…
  post_id     integer     references posts(id) on delete set null, -- the post it became
  created_at  timestamptz not null default now()
);
create index if not exists content_plan_month on content_plan (month);

-- One source per line: "Name of the source | https://link"
-- (your own testing has no link: "Quality Hunt hands-on: what you tried")
alter table posts add column if not exists sources text not null default '';

-- Check: you should see both
select count(*) as planned_articles from content_plan;
select column_name from information_schema.columns where table_name = 'posts' and column_name = 'sources';
