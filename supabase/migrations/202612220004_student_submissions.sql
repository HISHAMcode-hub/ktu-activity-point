-- Student activity submissions, Drive-link normalization, and review history.

create type public.submission_status as enum (
  'submitted',
  'needs_fix',
  'approved',
  'rejected',
  'revoked',
  'withdrawn'
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  activity_head_id uuid not null references public.activity_heads (id) on delete restrict,
  activity_name text not null check (length(trim(activity_name)) > 0),
  organiser text not null check (length(trim(organiser)) > 0),
  activity_date date not null,
  certificate_id text,
  description text not null check (length(trim(description)) > 0),
  evidence_url text not null,
  evidence_file_id text not null,
  status public.submission_status not null default 'submitted',
  status_reason text,
  activity_date_outside_study_period boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submissions_certificate_id_normalized check (
    certificate_id is null or length(trim(certificate_id)) > 0
  )
);

create index submissions_student_created_idx
  on public.submissions (student_id, created_at desc);
create index submissions_status_created_idx
  on public.submissions (status, created_at desc);
create index submissions_activity_head_idx on public.submissions (activity_head_id);
create index submissions_activity_date_idx on public.submissions (activity_date);
create unique index submissions_certificate_organiser_uidx
  on public.submissions (
    lower(regexp_replace(trim(certificate_id), '\s+', ' ', 'g')),
    lower(regexp_replace(trim(organiser), '\s+', ' ', 'g'))
  )
  where certificate_id is not null and length(trim(certificate_id)) > 0;

-- Stores every status change, including student resubmission/withdrawal and
-- SFA review. Deleting a submission preserves its history reference.
create table public.submission_decisions (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid references public.submissions (id) on delete set null,
  submission_ref uuid not null,
  actor_profile_id uuid not null references public.profiles (id) on delete restrict,
  status_after public.submission_status not null,
  reason text,
  created_at timestamptz not null default now()
);
create index submission_decisions_submission_idx
  on public.submission_decisions (submission_ref, created_at);
create index submission_decisions_actor_idx
  on public.submission_decisions (actor_profile_id, created_at desc);

create function public.normalize_submission_evidence()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  input_url text;
  file_id text;
  study_start date;
  study_end date;
begin
  input_url := trim(new.evidence_url);

  if input_url !~* '^https?://(drive\.google\.com|docs\.google\.com)(/|\?|#|$)' then
    raise exception 'Evidence must be a Google Drive sharing link';
  end if;

  file_id := substring(input_url from '/(?:file|document|spreadsheets|presentation)/d/([A-Za-z0-9_-]+)');
  if file_id is null then
    file_id := substring(input_url from '[?&]id=([A-Za-z0-9_-]+)');
  end if;
  if file_id is null or length(file_id) = 0 then
    raise exception 'Could not find a Google Drive file ID in the evidence link';
  end if;

  new.evidence_file_id := file_id;
  new.evidence_url := 'https://drive.google.com/file/d/' || file_id || '/view';

  select s.joining_date, s.expected_graduation_date
  into study_start, study_end
  from public.students s
  where s.id = new.student_id;

  new.activity_date_outside_study_period :=
    (study_start is not null and new.activity_date < study_start)
    or (study_end is not null and new.activity_date > study_end);

  return new;
end;
$$;
create trigger submissions_normalize_evidence
  before insert or update of evidence_url, activity_date, student_id on public.submissions
  for each row execute function public.normalize_submission_evidence();

create function public.guard_submission_updates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_is_student boolean;
begin
  new.updated_at := now();

  select s.profile_id = (select auth.uid())
  into actor_is_student
  from public.students s
  where s.id = old.student_id;

  if coalesce(current_setting('ktu.submission_review', true), '') = 'on' then
    return new;
  elsif coalesce(actor_is_student, false) then
    if old.status not in ('submitted'::public.submission_status, 'needs_fix'::public.submission_status) then
      raise exception 'Students can edit only submitted or needs-fix submissions';
    end if;
    if new.student_id is distinct from old.student_id then
      raise exception 'Students cannot change submission ownership or locked activity data';
    end if;
    if old.status = 'needs_fix'::public.submission_status then
      new.status := 'submitted';
      new.status_reason := null;
    end if;
  elsif new.status is distinct from old.status
    and coalesce(current_setting('ktu.submission_review', true), '') <> 'on' then
    raise exception 'Submission status must be changed through a review or withdrawal action';
  end if;

  return new;
end;
$$;
create trigger submissions_guard_updates
  before update on public.submissions
  for each row execute function public.guard_submission_updates();

create function public.record_submission_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.submission_decisions (
      submission_id, submission_ref, actor_profile_id, status_after, reason
    ) values (
      new.id, new.id, (select auth.uid()), new.status, new.status_reason
    );
  elsif new.status is distinct from old.status then
    insert into public.submission_decisions (
      submission_id, submission_ref, actor_profile_id, status_after, reason
    ) values (
      new.id, new.id, (select auth.uid()), new.status, new.status_reason
    );
  end if;
  return new;
end;
$$;
create trigger submissions_record_status_change
  after insert or update of status on public.submissions
  for each row execute function public.record_submission_status_change();

create function public.review_submission(
  p_submission_id uuid,
  p_status public.submission_status,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_role public.app_role;
  actor_active boolean;
  current_status public.submission_status;
  owner_student_id uuid;
begin
  select p.role, p.is_active into actor_role, actor_active
  from public.profiles p where p.id = actor_id;
  if actor_id is null or not coalesce(actor_active, false)
    or actor_role not in ('sfa'::public.app_role, 'administrator'::public.app_role) then
    raise exception 'Only an active SFA or administrator can review submissions';
  end if;

  select sub.status, sub.student_id into current_status, owner_student_id
  from public.submissions sub where sub.id = p_submission_id for update;
  if not found then raise exception 'Submission not found'; end if;

  if actor_role = 'sfa'::public.app_role and not exists (
    select 1 from public.sfa_assignments a
    where a.student_id = owner_student_id
      and a.sfa_profile_id = actor_id and a.ended_at is null
  ) then
    raise exception 'SFA is not assigned to this student';
  end if;

  if not (
    (current_status = 'submitted' and p_status in ('approved', 'rejected', 'needs_fix'))
    or (current_status = 'approved' and p_status = 'revoked')
  ) then
    raise exception 'Invalid submission status transition';
  end if;
  if p_status in ('needs_fix', 'rejected', 'revoked')
    and nullif(trim(p_reason), '') is null then
    raise exception 'A reason is required for this review action';
  end if;

  perform set_config('ktu.submission_review', 'on', true);
  update public.submissions
  set status = p_status, status_reason = nullif(trim(p_reason), ''), updated_at = now()
  where id = p_submission_id;
end;
$$;
revoke all on function public.review_submission(uuid, public.submission_status, text) from public;
grant execute on function public.review_submission(uuid, public.submission_status, text) to authenticated;

create function public.withdraw_submission(p_submission_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  current_status public.submission_status;
  owns_submission boolean;
begin
  select sub.status, s.profile_id = actor_id
  into current_status, owns_submission
  from public.submissions sub
  join public.students s on s.id = sub.student_id
  where sub.id = p_submission_id
  for update of sub;

  if not found or not coalesce(owns_submission, false) then
    raise exception 'Submission not found or not owned by the current student';
  end if;
  if current_status not in ('submitted', 'needs_fix') then
    raise exception 'Only submitted or needs-fix submissions can be withdrawn';
  end if;

  perform set_config('ktu.submission_review', 'on', true);
  update public.submissions
  set status = 'withdrawn', status_reason = null, updated_at = now()
  where id = p_submission_id;
end;
$$;
revoke all on function public.withdraw_submission(uuid) from public;
grant execute on function public.withdraw_submission(uuid) to authenticated;

alter table public.submissions enable row level security;
alter table public.submission_decisions enable row level security;

create policy "Students read own submissions" on public.submissions
  for select to authenticated
  using (exists (
    select 1 from public.students s
    where s.id = submissions.student_id and s.profile_id = (select auth.uid())
  ));
create policy "SFAs read assigned submissions" on public.submissions
  for select to authenticated
  using (exists (
    select 1 from public.sfa_assignments a
    where a.student_id = submissions.student_id
      and a.sfa_profile_id = (select auth.uid()) and a.ended_at is null
  ));
create policy "Administrators manage submissions" on public.submissions
  for all to authenticated
  using ((select public.is_administrator()))
  with check ((select public.is_administrator()));
create policy "Students create own submissions" on public.submissions
  for insert to authenticated
  with check (status = 'submitted' and exists (
    select 1 from public.students s
    where s.id = submissions.student_id and s.profile_id = (select auth.uid())
  ));
create policy "Students edit own pending submissions" on public.submissions
  for update to authenticated
  using (status in ('submitted', 'needs_fix') and exists (
    select 1 from public.students s
    where s.id = submissions.student_id and s.profile_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.students s
    where s.id = submissions.student_id and s.profile_id = (select auth.uid())
  ));
create policy "Students read own submission history" on public.submission_decisions
  for select to authenticated
  using (exists (
    select 1 from public.submissions sub
    join public.students s on s.id = sub.student_id
    where sub.id = submission_decisions.submission_id
      and s.profile_id = (select auth.uid())
  ));
create policy "SFAs read assigned submission history" on public.submission_decisions
  for select to authenticated
  using (exists (
    select 1 from public.submissions sub
    join public.sfa_assignments a on a.student_id = sub.student_id
    where sub.id = submission_decisions.submission_id
      and a.sfa_profile_id = (select auth.uid()) and a.ended_at is null
  ));
create policy "Administrators read submission history" on public.submission_decisions
  for select to authenticated
  using ((select public.is_administrator()));

grant select on public.submissions, public.submission_decisions to authenticated;
grant insert (student_id, activity_head_id, activity_name, organiser, activity_date,
  certificate_id, description, evidence_url) on public.submissions to authenticated;
grant update (activity_head_id, activity_name, organiser, activity_date,
  certificate_id, description, evidence_url) on public.submissions to authenticated;
grant delete on public.submissions to authenticated;
