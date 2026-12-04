-- db/week-26.sql
-- A blog post can make its OWN links for its yellow box (in the post's editor: "New link just for this post").
-- It's saved like a product, marked post_only, so it never shows on the Shop page or in the product lists,
-- and it's deleted when you pick something else or delete the post.
-- Run this ONCE in Neon: Console → your project → SQL Editor → paste → Run. Safe to run again.

alter table shop_products add column if not exists post_only boolean not null default false;

-- A post can show SEVERAL products and links (in your order): the first in the big yellow box,
-- all of them as small cards beside "Save it for later". Empty = the site-wide yellow box.
create table if not exists post_products (
  post_id int not null references posts (id) on delete cascade,
  product_id int not null references shop_products (id) on delete cascade,
  position int not null default 0,
  primary key (post_id, product_id)
);
insert into post_products (post_id, product_id)
  select id, product_id from posts where product_id is not null
  on conflict do nothing;
