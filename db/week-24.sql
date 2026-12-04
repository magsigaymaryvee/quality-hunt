-- db/week-24.sql
-- Your digital products from Etsy and Gumroad, shown on the site (admin → Products).
-- The site only SHOWS them and links out: buying, paying and the download all happen on Etsy or Gumroad.
-- Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run.
-- Safe to run again: "if not exists" skips anything that's already there.
-- Named shop_products because an older, empty "products" table (not used by the site) already exists.

create table if not exists shop_products (
  id serial primary key,
  name text not null,
  blurb text not null,                       -- one or two sentences: what it is and who it's for
  price text not null,                       -- as you want it shown: "Free", "$4.99", "From $3"
  shop text not null check (shop in ('etsy', 'gumroad')),
  url text not null,                         -- the product page on Etsy or Gumroad
  image_url text,                            -- a mock-up picture (pasted link or uploaded photo)
  label text,                                -- small word above the name: "Free printable", "New", "Bestseller"
  button text,                               -- the button's words: "Send it to me", "See it on Etsy"
  spotlight boolean not null default false,  -- shown in the big yellow box (home, blog posts, Shop page)
  position int not null default 0,           -- lower numbers first
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);
create index if not exists shop_products_status_position on shop_products (status, position, id);
