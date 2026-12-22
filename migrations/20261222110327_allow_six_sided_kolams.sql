-- allow six sided kolams
--
-- The gallery now also takes kolams drawn on six-sided dots, such as
-- 4-5-6-7-6-5-4 (their codes begin with h), and the longer codes of large
-- kolams with flowers in them. Rows that are already there stay as they are.

alter table public.kolams drop constraint kolams_code_shape;

alter table public.kolams add constraint kolams_code_shape check (
  code ~ '^(s[0-9]{1,2}|d[0-9]{1,2}|h[0-9]{1,2}|r[0-9]{1,2}x[0-9]{1,2})-[A-Za-z0-9_-]{1,120}$'
);
