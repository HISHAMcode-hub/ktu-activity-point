-- Add three unambiguous Table 2 merged-cap buckets confirmed from the
-- official KTU 2024 Scheme Activity Points Handbook (pp. 4-7):
--   1.11-1.19 (NSS/NCC): shared maximum 40 points
--   1.20-1.21 (Health, Safety & Essential Life Skills): shared maximum 10 points
--   2.5-2.6 (Conferences/Workshops & Poster Presentation): shared maximum 15 points
-- Does NOT change unresolved rules (2.12/2.21 stay inactive; lateral/PwD caps stay null).
begin;

insert into public.activity_point_cap_buckets (code, name, activity_group_id, cap_points)
select v.code, v.name, g.id, v.cap
from (values
  ('g1_nss_ncc', 'NSS and NCC heads 1.11 to 1.19', 'group_i', 40::numeric),
  ('g1_health_safety', 'Health, safety and life skills heads 1.20 and 1.21', 'group_i', 10::numeric),
  ('g2_workshop_poster', 'Conference/workshop and poster heads 2.5 and 2.6', 'group_ii', 15::numeric)
) as v(code, name, group_code, cap)
join public.activity_groups g on g.code = v.group_code
on conflict (code) do nothing;

insert into public.activity_point_cap_bucket_heads (bucket_id, activity_head_id)
select b.id, h.id
from (values
  ('g1_nss_ncc', '1.11'), ('g1_nss_ncc', '1.12'), ('g1_nss_ncc', '1.13'),
  ('g1_nss_ncc', '1.14'), ('g1_nss_ncc', '1.15'), ('g1_nss_ncc', '1.16'),
  ('g1_nss_ncc', '1.17'), ('g1_nss_ncc', '1.18'), ('g1_nss_ncc', '1.19'),
  ('g1_health_safety', '1.20'), ('g1_health_safety', '1.21'),
  ('g2_workshop_poster', '2.5'), ('g2_workshop_poster', '2.6')
) as v(bucket_code, head_code)
join public.activity_point_cap_buckets b on b.code = v.bucket_code
join public.activity_heads h on h.code = v.head_code
on conflict do nothing;

commit;
notify pgrst, 'reload schema';
