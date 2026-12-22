-- Links existing Auth users to their roles. First create both users in
-- Supabase > Authentication > Users. Then edit the values below and run this
-- in the SQL Editor. Safe to run again.
do $$
declare
  student_email text := 'student@example.com';   -- change
  sfa_email     text := 'sfa@example.com';       -- change
  register_no   text := 'KNR00CS000';            -- change
  dept_name     text := 'Computer Science and Engineering';
  dept_code     text := 'CSE';
  joined        date := date '2025-08-01';       -- change
  graduates     date := date '2029-06-30';       -- change
  v_student uuid; v_sfa uuid; v_dept uuid; v_batch uuid; v_record uuid;
begin
  select id into v_student from public.profiles where lower(email) = lower(student_email);
  select id into v_sfa from public.profiles where lower(email) = lower(sfa_email);
  if v_student is null or v_sfa is null then
    raise exception 'Create both users under Authentication first';
  end if;

  update public.profiles set role = 'sfa' where id = v_sfa;

  select id into v_dept from public.departments where lower(code) = lower(dept_code);
  if v_dept is null then
    insert into public.departments (name, code) values (dept_name, dept_code) returning id into v_dept;
  end if;

  insert into public.academic_batches (department_id, batch_year, start_year, expected_graduation_year)
  values (v_dept, extract(year from joined), extract(year from joined), extract(year from graduates))
  on conflict (department_id, batch_year) do nothing;
  select id into v_batch from public.academic_batches
  where department_id = v_dept and batch_year = extract(year from joined);

  insert into public.students
    (profile_id, academic_batch_id, student_identifier, category, joining_date, expected_graduation_date)
  values (v_student, v_batch, register_no, 'regular', joined, graduates)
  on conflict (profile_id) do nothing;
  select id into v_record from public.students where profile_id = v_student;

  if not exists (select 1 from public.sfa_assignments where student_id = v_record and ended_at is null) then
    insert into public.sfa_assignments (student_id, sfa_profile_id, assigned_by_profile_id)
    values (v_record, v_sfa, v_sfa);
  end if;
end $$;
