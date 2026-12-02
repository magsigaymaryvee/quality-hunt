-- db/week-22.sql
-- The backup Quality Hunt Village: works without Claude Pro.
-- Admin → Village shows these. scripts/village/daily.mjs (Sage's free daily check) writes them.
-- Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run.
-- Safe to run again: "if not exists" skips anything that's already there.

-- What each villager is doing
create table if not exists village_agents (
  id          text primary key,                 -- sage, fern, wren…
  status      text not null default 'idle',     -- idle, working, needs_you, error
  last        text not null default '',
  last_at     timestamptz,
  now_doing   text not null default '',
  next        text not null default '',
  next_at     timestamptz,
  updated_at  timestamptz not null default now()
);

-- The Mayor's Desk: nothing happens until you approve it
create table if not exists village_approvals (
  id           text primary key,                -- e.g. sage-article-plan-202701
  agent        text not null,
  kind         text not null default 'website',
  title        text not null,
  summary      text not null default '',
  body         text not null default '',
  details      text not null default '',
  editable     boolean not null default false,
  edited_body  text,                            -- your changes before approving
  status       text not null default 'pending', -- pending → approved/skipped → running → done/failed
  result       text not null default '',
  created_at   timestamptz not null default now(),
  decided_at   timestamptz,
  done_at      timestamptz
);
create index if not exists village_approvals_status on village_approvals (status);

-- Villagers' diaries (newest first when shown)
create table if not exists village_diary (
  id     serial primary key,
  agent  text not null,
  at     timestamptz not null default now(),
  text   text not null
);
create index if not exists village_diary_agent on village_diary (agent, at desc);

-- Check: you should see 3 zeros (or more)
select (select count(*) from village_agents) as agents,
       (select count(*) from village_approvals) as approvals,
       (select count(*) from village_diary) as diary_entries;
