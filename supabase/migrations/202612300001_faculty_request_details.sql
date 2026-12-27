-- Faculty sign-up asks for name and details instead of a staff ID.
-- The old two-argument request_faculty stays so the live site keeps working until deploy.
begin;

alter table public.faculty_requests
  alter column staff_id drop not null,
  add column full_name text,
  add column designation text,
  add column phone text;

create function public.request_faculty(
  p_full_name text, p_designation text, p_phone text, p_batch_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_can_onboard();
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_designation), '') = ''
      or coalesce(trim(p_phone), '') = '' then
    raise exception 'Name, designation and phone are required';
  end if;
  insert into public.faculty_requests (profile_id, academic_batch_id, full_name, designation, phone)
  values (auth.uid(), p_batch_id, trim(p_full_name), trim(p_designation), trim(p_phone))
  on conflict (profile_id) do update
    set academic_batch_id = excluded.academic_batch_id, full_name = excluded.full_name,
        designation = excluded.designation, phone = excluded.phone,
        status = 'pending', decided_by = null;
  update public.profiles set full_name = trim(p_full_name), updated_at = now() where id = auth.uid();
end $$;

revoke all on function public.request_faculty(text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.request_faculty(text, text, text, uuid) to authenticated;

commit;
notify pgrst, 'reload schema';
