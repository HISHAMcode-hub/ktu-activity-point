-- Run on a throwaway database only: it creates a stand-in auth.users.
\set ON_ERROR_STOP on
create role anon; create role authenticated;
create schema auth;
create table auth.users (id int primary key, email text, email_change text default '', note text);
\i supabase/migrations/202612270001_block_email_change_outside_college.sql
insert into auth.users (id, email) values (1, 'a@gcek.ac.in'), (2, 'old@gmail.com');
do $$
declare
  bad text;
  col text;
begin
  foreach col in array array['email', 'email_change'] loop
    foreach bad in array array['x@gmail.com', 'x@evilgcek.ac.in', 'x@gcek.ac.in.evil.com',
      'x@sub.gcek.ac.in', 'a@gcek.ac.in@evil.com', 'a@evil.com@gcek.ac.in', '@gcek.ac.in', 'gcek.ac.in'] loop
      begin
        execute format('update auth.users set %I = $1 where id = 1', col) using bad;
        raise 'ACCEPTED % = %', col, bad;
      exception when raise_exception then
        if sqlerrm <> 'Email must be a college address' then raise; end if;
      end;
    end loop;
  end loop;
  foreach bad in array array['', null] loop
    begin
      update auth.users set email = bad where id = 1;
      raise 'ACCEPTED empty email';
    exception when raise_exception then
      if sqlerrm <> 'Email must be a college address' then raise; end if;
    end;
  end loop;
end $$;
update auth.users set email_change = 'B@GCEK.AC.IN' where id = 1;
update auth.users set email = 'b@gcek.ac.in', email_change = '' where id = 1;
update auth.users set note = 'unrelated' where id = 2;
update auth.users set email = email where id = 2;
\echo ALL PASSED
