-- Self-registration for students, and faculty advisor requests that an
-- administrator must approve. Signing up never grants a staff role by itself.
begin;

create table public.faculty_requests (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  academic_batch_id uuid not null references public.academic_batches (id),
  staff_id text not null check (length(trim(staff_id)) > 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);
alter table public.faculty_requests enable row level security;
create policy "Read own or all faculty requests" on public.faculty_requests
  for select to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_administrator()));
revoke all on public.faculty_requests from anon, authenticated;
grant select on public.faculty_requests to authenticated;

create function public.assert_can_onboard()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'student' and p.is_active)
    or exists (select 1 from public.students s where s.profile_id = auth.uid()) then
    raise exception 'This account is already set up';
  end if;
end $$;

create function public.register_student(
  p_register_no text, p_batch_id uuid, p_category public.student_category,
  p_joining date, p_graduation date)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_can_onboard();
  if exists (select 1 from public.faculty_requests r
      where r.profile_id = auth.uid() and r.status = 'pending') then
    raise exception 'A faculty advisor request is pending for this account';
  end if;
  if p_joining is null or p_graduation is null then
    raise exception 'Both dates are required';
  end if;
  if not exists (select 1 from public.academic_batches b where b.id = p_batch_id and b.is_active) then
    raise exception 'Unknown batch';
  end if;
  insert into public.students (profile_id, academic_batch_id, student_identifier,
    category, joining_date, expected_graduation_date)
  values (auth.uid(), p_batch_id, upper(trim(p_register_no)), p_category, p_joining, p_graduation);
end $$;

create function public.request_faculty(p_staff_id text, p_batch_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_can_onboard();
  insert into public.faculty_requests (profile_id, academic_batch_id, staff_id)
  values (auth.uid(), p_batch_id, trim(p_staff_id))
  on conflict (profile_id) do update
    set academic_batch_id = excluded.academic_batch_id, staff_id = excluded.staff_id,
        status = 'pending', decided_by = null;
end $$;

create function public.decide_faculty_request(p_profile_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  batch uuid;
begin
  if not coalesce(public.is_administrator(), false) then
    raise exception 'Only an active administrator can decide';
  end if;
  update public.faculty_requests
    set status = case when p_approve then 'approved' else 'rejected' end, decided_by = auth.uid()
    where profile_id = p_profile_id and status = 'pending'
    returning academic_batch_id into batch;
  if batch is null then raise exception 'No pending request'; end if;
  if not p_approve then return; end if;

  if exists (select 1 from public.faculty_requests r join public.profiles p on p.id = r.profile_id
      where r.academic_batch_id = batch and r.status = 'approved'
        and r.profile_id <> p_profile_id and p.role = 'sfa' and p.is_active) then
    raise exception 'This batch already has a faculty advisor';
  end if;
  update public.profiles set role = 'sfa' where id = p_profile_id;
  insert into public.sfa_assignments (student_id, sfa_profile_id, assigned_by_profile_id)
  select s.id, p_profile_id, auth.uid() from public.students s
  where s.academic_batch_id = batch and not exists (
    select 1 from public.sfa_assignments a where a.student_id = s.id and a.ended_at is null);
end $$;

-- Students who register later are assigned to their batch's advisor.
create function public.assign_batch_advisor()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.sfa_assignments (student_id, sfa_profile_id, assigned_by_profile_id)
  select new.id, r.profile_id, r.decided_by
  from public.faculty_requests r join public.profiles p on p.id = r.profile_id
  where r.academic_batch_id = new.academic_batch_id and r.status = 'approved'
    and p.role = 'sfa' and p.is_active
  limit 1;
  return new;
end $$;
create trigger assign_batch_advisor after insert on public.students
  for each row execute function public.assign_batch_advisor();

revoke all on function public.assert_can_onboard(), public.assign_batch_advisor(),
  public.register_student(text, uuid, public.student_category, date, date),
  public.request_faculty(text, uuid), public.decide_faculty_request(uuid, boolean)
  from public, anon, authenticated;
grant execute on function
  public.register_student(text, uuid, public.student_category, date, date),
  public.request_faculty(text, uuid), public.decide_faculty_request(uuid, boolean)
  to authenticated;

commit;
notify pgrst, 'reload schema';
