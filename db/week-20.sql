-- db/week-20.sql
-- Uploaded photos (cover pictures you upload from your computer instead of pasting a link).
-- Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run.
-- Safe to run again: "if not exists" skips anything that's already there.

create table if not exists uploaded_images (
  id serial primary key,
  content_type text not null,          -- image/jpeg, image/png or image/webp
  data text not null,                  -- the photo itself (base64), already shrunk in the browser
  created_at timestamptz not null default now()
);

-- Check: you should see the table with 0 or more rows
select count(*) as uploaded_photos from uploaded_images;
