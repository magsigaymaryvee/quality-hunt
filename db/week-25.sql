-- db/week-25.sql
-- 1. Products can now also be affiliate links (Amazon, or any other shop's affiliate link), not only Etsy and Gumroad.
-- 2. Each blog post can pick its own product for the yellow box (empty = the site-wide one).
-- 3. Site settings: the navbar button (words and where it goes).
-- Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run. Safe to run again.

alter table shop_products drop constraint if exists shop_products_shop_check;
alter table shop_products add constraint shop_products_shop_check check (shop in ('etsy', 'gumroad', 'amazon', 'other'));
alter table shop_products add column if not exists store_name text;  -- for "other": the shop's name, like "Target"
alter table shop_products add column if not exists nav_text text;    -- short words for the navbar button, like "Free gift list"

alter table posts add column if not exists product_id int references shop_products (id) on delete set null;

create table if not exists site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
