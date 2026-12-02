-- db/week-23.sql
-- Chat with the villagers in the backup Quality Hunt Village (admin → Village → Chat).
-- Answers come from Google Gemini's free tier. Admin only: never shown on public pages.
-- Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run.
-- Safe to run again: "if not exists" skips anything that's already there.

create table if not exists village_chat (
  id serial primary key,
  agent text not null,               -- which villager (sage, fern, …)
  role text not null check (role in ('you', 'villager')),
  text text not null,
  at timestamptz not null default now()
);
create index if not exists village_chat_agent_at on village_chat (agent, at);
