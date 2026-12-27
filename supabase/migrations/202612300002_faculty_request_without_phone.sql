-- Faculty sign-up no longer collects a phone number. Run after 202612300001.
-- The older function stays so the live site keeps working until deploy.
begin;

create or replace function public.request_faculty(p_full_name text, p_designation text, p_batch_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_can_onboard();
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_designation), '') = '' then
    raise exception 'Name and designation are required';
  end if;
  insert into public.faculty_requests (profile_id, academic_batch_id, full_name, designation)
  values (auth.uid(), p_batch_id, trim(p_full_name), trim(p_designation))
  on conflict (profile_id) do update
    set academic_batch_id = excluded.academic_batch_id, full_name = excluded.full_name,
        designation = excluded.designation, phone = null, status = 'pending', decided_by = null;
  update public.profiles set full_name = trim(p_full_name), updated_at = now() where id = auth.uid();
end $$;

revoke all on function public.request_faculty(text, text, uuid) from public, anon, authenticated;
grant execute on function public.request_faculty(text, text, uuid) to authenticated;

commit;
notify pgrst, 'reload schema';
