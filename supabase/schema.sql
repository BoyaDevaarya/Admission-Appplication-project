-- =====================================================================
--  EduConnect – Online Admission Management System
--  Run this WHOLE file once in: Supabase Dashboard -> SQL Editor -> New query
--  It is safe to run again (it drops/recreates policies and triggers).
-- =====================================================================

-- ---------- 1. TABLES -------------------------------------------------

create table if not exists public.profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  full_name          text not null default '',
  email              text not null,
  phone              text,
  date_of_birth      date,
  gender             text check (gender in ('male','female','other')),
  address_line       text,
  city               text,
  state              text,
  pincode            text,
  last_qualification text,
  school_name        text,
  passing_year       int,
  percentage         numeric(5,2) check (percentage between 0 and 100),
  role               text not null default 'student' check (role in ('student','admin')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.courses (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,
  name         text not null,
  description  text,
  eligibility  text,
  duration     text not null,
  total_seats  int  not null default 60 check (total_seats >= 0),
  filled_seats int  not null default 0  check (filled_seats >= 0),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint seats_not_exceeded check (filled_seats <= total_seats)
);

create sequence if not exists public.application_seq start 1;

create table if not exists public.applications (
  id                   uuid primary key default gen_random_uuid(),
  application_no       text unique,
  student_id           uuid not null references public.profiles(id) on delete cascade,
  course_id            uuid not null references public.courses(id) on delete restrict,
  status               text not null default 'draft'
                       check (status in ('draft','submitted','under_review','documents_pending','approved','rejected')),
  -- personal
  full_name            text,
  date_of_birth        date,
  gender               text,
  category             text,
  phone                text,
  email                text,
  address_line         text,
  city                 text,
  state                text,
  pincode              text,
  -- parent / guardian
  father_name          text,
  mother_name          text,
  guardian_phone       text,
  guardian_occupation  text,
  -- education
  tenth_school         text,
  tenth_board          text,
  tenth_year           int,
  tenth_percentage     numeric(5,2) check (tenth_percentage between 0 and 100),
  twelfth_school       text,
  twelfth_board        text,
  twelfth_year         int,
  twelfth_percentage   numeric(5,2) check (twelfth_percentage between 0 and 100),
  previous_institution text,
  -- admin side
  admin_remarks        text,
  rejection_reason     text,
  reviewed_by          uuid,
  reviewed_at          timestamptz,
  submitted_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint one_application_per_course unique (student_id, course_id)
);

create table if not exists public.documents (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  student_id     uuid not null references public.profiles(id) on delete cascade,
  doc_type       text not null check (doc_type in
                 ('photo','id_proof','marks_10','marks_12','transfer_certificate','caste_certificate')),
  file_name      text not null,
  file_path      text not null,
  file_size      bigint,
  mime_type      text,
  status         text not null default 'pending' check (status in ('pending','verified','rejected')),
  remarks        text,
  verified_by    uuid,
  verified_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint one_document_per_type unique (application_id, doc_type)
);

create table if not exists public.notifications (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  application_id uuid references public.applications(id) on delete cascade,
  title          text not null,
  message        text,
  type           text not null default 'info',
  is_read        boolean not null default false,
  created_at     timestamptz not null default now()
);

create table if not exists public.announcements (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  body       text not null,
  is_active  boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.application_status_history (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  old_status     text,
  new_status     text not null,
  changed_by     uuid,
  note           text,
  created_at     timestamptz not null default now()
);

create index if not exists idx_applications_student on public.applications(student_id);
create index if not exists idx_applications_status  on public.applications(status);
create index if not exists idx_documents_app        on public.documents(application_id);
create index if not exists idx_notifications_user   on public.notifications(user_id, is_read);
create index if not exists idx_history_app          on public.application_status_history(application_id);

-- ---------- 2. HELPER FUNCTIONS ---------------------------------------

-- Is the logged-in user an admin? Reads the role from the DATABASE (never from the frontend).
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- Create a profile automatically when someone signs up (always as 'student').
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, date_of_birth)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'phone', ''),
    nullif(new.raw_user_meta_data->>'dob', '')::date
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Students can never change their own role / email / id.
create or replace function public.protect_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.id := old.id; new.role := old.role; new.email := old.email;
  end if;
  return new;
end $$;

-- Application number like APP-2026-00001
create or replace function public.assign_application_no()
returns trigger language plpgsql as $$
begin
  if new.application_no is null then
    new.application_no := 'APP-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.application_seq')::text, 5, '0');
  end if;
  return new;
end $$;

-- Rules that protect application status & admin-only columns.
create or replace function public.guard_application()
returns trigger language plpgsql security definer set search_path = public as $$
declare missing int; seats_full boolean;
begin
  if auth.uid() is null then return new; end if;   -- SQL editor / service role

  if public.is_admin() then
    if new.status is distinct from old.status then
      if new.status = 'draft' then raise exception 'An application cannot be moved back to draft'; end if;
      new.reviewed_by := auth.uid(); new.reviewed_at := now();
      if new.status = 'approved' then
        select count(*) into missing
        from unnest(array['photo','id_proof','marks_10','marks_12','transfer_certificate']) as t(doc_type)
        where not exists (select 1 from public.documents d
                          where d.application_id = new.id and d.doc_type = t.doc_type and d.status = 'verified');
        if missing > 0 then raise exception 'All required documents must be verified before approval'; end if;
        select (filled_seats >= total_seats) into seats_full from public.courses where id = new.course_id;
        if seats_full then raise exception 'No seats are available in this course'; end if;
        new.rejection_reason := null;
      end if;
      if new.status = 'rejected' and coalesce(trim(new.rejection_reason), '') = '' then
        raise exception 'A rejection reason is required';
      end if;
    end if;
    return new;
  end if;

  -- ---- student rules ----
  if old.status not in ('draft','documents_pending') then
    raise exception 'This application can no longer be edited';
  end if;
  if new.status is distinct from old.status and new.status <> 'submitted' then
    raise exception 'You are not allowed to change the application status';
  end if;
  new.student_id := old.student_id;       new.course_id := old.course_id;
  new.application_no := old.application_no;
  new.admin_remarks := old.admin_remarks; new.rejection_reason := old.rejection_reason;
  new.reviewed_by := old.reviewed_by;     new.reviewed_at := old.reviewed_at;
  new.submitted_at := old.submitted_at;

  if new.status = 'submitted' then
    select count(*) into missing
    from unnest(array['photo','id_proof','marks_10','marks_12','transfer_certificate']) as t(doc_type)
    where not exists (select 1 from public.documents d where d.application_id = new.id and d.doc_type = t.doc_type);
    if missing > 0 then raise exception 'Please upload all required documents before submitting'; end if;
    new.submitted_at := now();
  end if;
  return new;
end $$;

-- Keep course seat counts in sync with approvals.
create or replace function public.sync_course_seats()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'approved' then
      update public.courses set filled_seats = filled_seats + 1 where id = new.course_id;
    elsif old.status = 'approved' then
      update public.courses set filled_seats = greatest(filled_seats - 1, 0) where id = new.course_id;
    end if;
  end if;
  return new;
end $$;

-- Write status history + send notification on every status change.
create or replace function public.log_application_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare ttl text; msg text; note_text text;
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    note_text := case new.status
      when 'rejected' then new.rejection_reason
      when 'documents_pending' then new.admin_remarks
      when 'approved' then new.admin_remarks
      else null end;
    insert into public.application_status_history (application_id, old_status, new_status, changed_by, note)
    values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status, auth.uid(), note_text);

    if new.status <> 'draft' then
      ttl := case new.status
        when 'submitted' then 'Application submitted'
        when 'under_review' then 'Application under review'
        when 'documents_pending' then 'Documents required'
        when 'approved' then 'Admission approved'
        when 'rejected' then 'Application rejected' end;
      msg := case new.status
        when 'submitted' then 'Your application ' || new.application_no || ' was submitted successfully.'
        when 'under_review' then 'Your application ' || new.application_no || ' is now being reviewed.'
        when 'documents_pending' then 'Please update your documents for ' || new.application_no || '. ' || coalesce(new.admin_remarks, '')
        when 'approved' then 'Congratulations! Your admission for ' || new.application_no || ' is approved. ' || coalesce(new.admin_remarks, '')
        when 'rejected' then 'Your application ' || new.application_no || ' was rejected. Reason: ' || coalesce(new.rejection_reason, '') end;
      insert into public.notifications (user_id, application_id, title, message, type)
      values (new.student_id, new.id, ttl, msg, new.status);
    end if;
  end if;
  return new;
end $$;

-- Keep student documents safe: students cannot self-verify.
create or replace function public.guard_document()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    if tg_op = 'UPDATE' and new.status is distinct from old.status and new.status in ('verified','rejected') then
      new.verified_by := coalesce(auth.uid(), new.verified_by); new.verified_at := now();
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.remarks := null; new.verified_by := null; new.verified_at := null;
  else
    new.application_id := old.application_id; new.student_id := old.student_id; new.doc_type := old.doc_type;
    if new.file_path is distinct from old.file_path then
      new.status := 'pending'; new.remarks := null; new.verified_by := null; new.verified_at := null;
    else
      new.status := old.status; new.remarks := old.remarks;
      new.verified_by := old.verified_by; new.verified_at := old.verified_at;
    end if;
  end if;
  return new;
end $$;

create or replace function public.notify_document_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('verified','rejected') then
    insert into public.notifications (user_id, application_id, title, message, type)
    values (new.student_id, new.application_id,
            case when new.status = 'verified' then 'Document verified' else 'Document rejected' end,
            'Your document "' || replace(new.doc_type, '_', ' ') || '" was ' || new.status || '. ' || coalesce(new.remarks, ''),
            'document');
  end if;
  return new;
end $$;

create or replace function public.notify_announcement()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, title, message, type)
  select id, 'New announcement: ' || new.title, left(new.body, 200), 'announcement'
  from public.profiles where role = 'student';
  return new;
end $$;

-- ---------- 3. TRIGGERS -----------------------------------------------

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists trg_profiles_protect on public.profiles;
create trigger trg_profiles_protect before update on public.profiles for each row execute function public.protect_profile();

drop trigger if exists trg_courses_updated on public.courses;
create trigger trg_courses_updated before update on public.courses for each row execute function public.set_updated_at();

drop trigger if exists trg_app_no on public.applications;
create trigger trg_app_no before insert on public.applications for each row execute function public.assign_application_no();
drop trigger if exists trg_app_updated on public.applications;
create trigger trg_app_updated before update on public.applications for each row execute function public.set_updated_at();
drop trigger if exists trg_app_guard on public.applications;
create trigger trg_app_guard before update on public.applications for each row execute function public.guard_application();
drop trigger if exists trg_app_seats on public.applications;
create trigger trg_app_seats after update on public.applications for each row execute function public.sync_course_seats();
drop trigger if exists trg_app_log on public.applications;
create trigger trg_app_log after insert or update on public.applications for each row execute function public.log_application_status();

drop trigger if exists trg_doc_updated on public.documents;
create trigger trg_doc_updated before update on public.documents for each row execute function public.set_updated_at();
drop trigger if exists trg_doc_guard on public.documents;
create trigger trg_doc_guard before insert or update on public.documents for each row execute function public.guard_document();
drop trigger if exists trg_doc_notify on public.documents;
create trigger trg_doc_notify after update on public.documents for each row execute function public.notify_document_status();

drop trigger if exists trg_announcement_notify on public.announcements;
create trigger trg_announcement_notify after insert on public.announcements for each row execute function public.notify_announcement();

-- ---------- 4. ROW LEVEL SECURITY -------------------------------------

alter table public.profiles                  enable row level security;
alter table public.courses                   enable row level security;
alter table public.applications              enable row level security;
alter table public.documents                 enable row level security;
alter table public.notifications             enable row level security;
alter table public.announcements             enable row level security;
alter table public.application_status_history enable row level security;

-- profiles
drop policy if exists "profiles select" on public.profiles;
create policy "profiles select" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles update" on public.profiles;
create policy "profiles update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- courses (anyone can see active courses; only admins manage them)
drop policy if exists "courses select" on public.courses;
create policy "courses select" on public.courses for select to anon, authenticated
  using (is_active or public.is_admin());
drop policy if exists "courses admin insert" on public.courses;
create policy "courses admin insert" on public.courses for insert to authenticated with check (public.is_admin());
drop policy if exists "courses admin update" on public.courses;
create policy "courses admin update" on public.courses for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "courses admin delete" on public.courses;
create policy "courses admin delete" on public.courses for delete to authenticated using (public.is_admin());

-- applications
drop policy if exists "applications select" on public.applications;
create policy "applications select" on public.applications for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
drop policy if exists "applications insert" on public.applications;
create policy "applications insert" on public.applications for insert to authenticated
  with check (student_id = auth.uid() and status = 'draft'
              and exists (select 1 from public.courses c where c.id = course_id and c.is_active));
drop policy if exists "applications update" on public.applications;
create policy "applications update" on public.applications for update to authenticated
  using (student_id = auth.uid() or public.is_admin()) with check (student_id = auth.uid() or public.is_admin());
drop policy if exists "applications delete" on public.applications;
create policy "applications delete" on public.applications for delete to authenticated
  using ((student_id = auth.uid() and status = 'draft') or public.is_admin());

-- documents
drop policy if exists "documents select" on public.documents;
create policy "documents select" on public.documents for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
drop policy if exists "documents insert" on public.documents;
create policy "documents insert" on public.documents for insert to authenticated
  with check (student_id = auth.uid() and exists (
    select 1 from public.applications a
    where a.id = application_id and a.student_id = auth.uid() and a.status in ('draft','documents_pending')));
drop policy if exists "documents update" on public.documents;
create policy "documents update" on public.documents for update to authenticated
  using (public.is_admin() or (student_id = auth.uid() and exists (
    select 1 from public.applications a
    where a.id = application_id and a.status in ('draft','documents_pending'))))
  with check (public.is_admin() or student_id = auth.uid());
drop policy if exists "documents delete" on public.documents;
create policy "documents delete" on public.documents for delete to authenticated
  using (public.is_admin() or (student_id = auth.uid() and exists (
    select 1 from public.applications a
    where a.id = application_id and a.status in ('draft','documents_pending'))));

-- notifications (students may only flip is_read)
drop policy if exists "notifications select" on public.notifications;
create policy "notifications select" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "notifications update" on public.notifications;
create policy "notifications update" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "notifications delete" on public.notifications;
create policy "notifications delete" on public.notifications for delete to authenticated using (user_id = auth.uid());
revoke update on public.notifications from authenticated;
grant update (is_read) on public.notifications to authenticated;

-- announcements
drop policy if exists "announcements select" on public.announcements;
create policy "announcements select" on public.announcements for select to authenticated
  using (is_active or public.is_admin());
drop policy if exists "announcements admin insert" on public.announcements;
create policy "announcements admin insert" on public.announcements for insert to authenticated with check (public.is_admin());
drop policy if exists "announcements admin update" on public.announcements;
create policy "announcements admin update" on public.announcements for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "announcements admin delete" on public.announcements;
create policy "announcements admin delete" on public.announcements for delete to authenticated using (public.is_admin());

-- status history (read only for clients; written by triggers)
drop policy if exists "history select" on public.application_status_history;
create policy "history select" on public.application_status_history for select to authenticated
  using (public.is_admin() or exists (
    select 1 from public.applications a where a.id = application_id and a.student_id = auth.uid()));

-- ---------- 5. STORAGE (private bucket for documents) -----------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 2097152, array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update
  set public = false, file_size_limit = 2097152,
      allowed_mime_types = array['application/pdf','image/jpeg','image/png'];

drop policy if exists "docs upload own folder" on storage.objects;
create policy "docs upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "docs read own or admin" on storage.objects;
create policy "docs read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "docs update own folder" on storage.objects;
create policy "docs update own folder" on storage.objects for update to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "docs delete own or admin" on storage.objects;
create policy "docs delete own or admin" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------- 6. STARTER COURSES (admins can edit/delete these) ----------

insert into public.courses (code, name, description, eligibility, duration, total_seats) values
 ('BCA',  'Bachelor of Computer Applications', 'Programming, databases, web technologies and software engineering foundations.', '12th pass with Mathematics or Computer Science, minimum 50%', '3 Years', 60),
 ('BSC-CS','B.Sc. Computer Science', 'Core computer science: algorithms, operating systems, networks and data science basics.', '12th pass (Science stream), minimum 55%', '3 Years', 50),
 ('BCOM', 'Bachelor of Commerce', 'Accounting, taxation, business law and financial management.', '12th pass in any stream, minimum 45%', '3 Years', 80),
 ('BBA',  'Bachelor of Business Administration', 'Management principles, marketing, HR and entrepreneurship.', '12th pass in any stream, minimum 50%', '3 Years', 60),
 ('BTECH-CSE','B.Tech Computer Science & Engineering', 'Engineering program covering software, AI, systems and electronics.', '12th pass with Physics, Chemistry, Mathematics, minimum 60%', '4 Years', 120),
 ('MCA',  'Master of Computer Applications', 'Advanced software development, cloud computing and research projects.', 'Bachelor degree with Mathematics at 10+2 or graduation level, minimum 50%', '2 Years', 40)
on conflict (code) do nothing;

-- ---------- 7. MAKE YOURSELF AN ADMIN ----------------------------------
-- 1) Register normally in the app with the email you want to use as admin.
-- 2) Then run this line in the SQL editor (replace the email):
--
--    update public.profiles set role = 'admin' where email = 'admin@example.com';
--
-- Admin rights live ONLY in this database column – they cannot be changed from the browser.
