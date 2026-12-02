-- db/week-19.sql
-- Pictures for posts and items. Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run.
-- Safe to run again: "if not exists" skips anything that's already there.

-- A cover picture for each post (shown on cards, the blog and the top of the post)
alter table posts add column if not exists image_url text;

-- A product photo for each item (shown on "Check price on Amazon" cards)
alter table items add column if not exists image_url text;

-- Check: you should see image_url listed for both tables
select table_name, column_name, data_type
from information_schema.columns
where table_name in ('posts', 'items') and column_name = 'image_url';
