-- Permanent account deletion by an administrator. A student's submissions and
-- their history go with the account. Staff who reviewed other students' work
-- cannot be deleted, so that record stays; deactivate them instead.
begin;

create or replace function public.guard_submission_decision_history()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    -- Set only inside admin_delete_account, for that transaction.
    if current_setting('app.deleting_account', true) = 'on' then return old; end if;
    raise exception 'Submission decision history is append-only';
  end if;
  if old.submission_id is not null and new.submission_id is null
    and new.id is not distinct from old.id
    and new.submission_ref is not distinct from old.submission_ref
    and new.actor_profile_id is not distinct from old.actor_profile_id
    and new.status_after is not distinct from old.status_after
    and new.reason is not distinct from old.reason
    and new.created_at is not distinct from old.created_at then
    return new;
  end if;
  raise exception 'Submission decision history is append-only';
end $$;

create or replace function public.admin_delete_account(p_profile_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  sid uuid;
begin
  if not coalesce(public.is_administrator(), false) then
    raise exception 'Only an active administrator can delete accounts';
  end if;
  if p_profile_id = auth.uid() then raise exception 'You cannot delete yourself'; end if;
  if exists (select 1 from public.profiles where id = p_profile_id and role = 'administrator') then
    raise exception 'Change this administrator''s role before deleting';
  end if;

  select id into sid from public.students where profile_id = p_profile_id;
  perform set_config('app.deleting_account', 'on', true);
  -- Includes history left behind by this student's earlier deleted submissions.
  delete from public.submission_decisions d
    where d.submission_ref in (select id from public.submissions where student_id = sid)
       or (sid is not null and d.actor_profile_id = p_profile_id and d.submission_id is null);
  delete from public.submissions where student_id = sid;
  perform set_config('app.deleting_account', 'off', true);

  if exists (select 1 from public.submission_decisions where actor_profile_id = p_profile_id) then
    raise exception 'This account reviewed other students; deactivate it instead';
  end if;

  delete from public.sfa_assignments where student_id = sid or sfa_profile_id = p_profile_id;
  update public.sfa_assignments set assigned_by_profile_id = auth.uid()
    where assigned_by_profile_id = p_profile_id;
  if to_regclass('public.faculty_requests') is not null then
    execute 'update public.faculty_requests set decided_by = $1 where decided_by = $2'
      using auth.uid(), p_profile_id;
  end if;
  delete from public.students where id = sid;
  delete from auth.users where id = p_profile_id;
  if not found then raise exception 'Account not found'; end if;
end $$;
revoke all on function public.admin_delete_account(uuid) from public, anon, authenticated;
grant execute on function public.admin_delete_account(uuid) to authenticated;

commit;
notify pgrst, 'reload schema';
