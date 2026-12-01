-- New series assessments and awards. Keep existing student history and legacy PDF records.
insert into public.learning_courses(id, program, category_slug, title)
values ('frc/outreach', 'FRC', 'outreach', 'Outreach')
on conflict (id) do nothing;
insert into private.admin_categories(course_id, lesson_group, topic)
values ('frc/outreach', 'Business Management', 'Outreach')
on conflict (course_id) do nothing;

create table private.lesson_assessments (
  lesson_id text primary key references public.lesson_materials(lesson_id) on delete cascade,
  definition jsonb not null check (jsonb_typeof(definition) = 'object')
);
create table private.assessment_submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null references private.lesson_assessments(lesson_id) on delete cascade,
  response jsonb not null,
  status text not null check (status in ('pending','passed','retry')),
  feedback text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  processing_until timestamptz,
  processing_token uuid
);
create index assessment_submissions_student_idx
  on private.assessment_submissions(user_id, lesson_id, id desc);
create index assessment_submissions_recent_idx
  on private.assessment_submissions(user_id, submitted_at desc);
create index assessment_submissions_pending_idx
  on private.assessment_submissions(id) where status = 'pending';

create table private.achievement_awards (
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_id text not null,
  earned_at timestamptz not null,
  announced_at timestamptz,
  primary key (user_id, badge_id)
);
alter table private.lesson_assessments enable row level security;
alter table private.assessment_submissions enable row level security;
alter table private.achievement_awards enable row level security;
revoke all on private.lesson_assessments, private.assessment_submissions, private.achievement_awards
  from public, anon, authenticated;

-- Both the original PDF format and the new assessed format can be stored.
do $$
declare constraint_name text;
begin
  select conname into strict constraint_name
  from pg_catalog.pg_constraint
  where conrelid = 'public.lesson_materials'::regclass and contype = 'c'
    and pg_catalog.pg_get_constraintdef(oid) like '%NOT is_published%'
    and pg_catalog.pg_get_constraintdef(oid) like '%exercise_path IS NOT NULL%';
  execute format('alter table public.lesson_materials drop constraint %I', constraint_name);
end $$;
alter table public.lesson_materials add constraint published_video_required
  check (not is_published or (youtube_video_id is not null and video_duration_seconds is not null));

create function private.assessment_text_list(p_values jsonb, p_min integer, p_max integer, p_length integer)
returns boolean language sql immutable set search_path='' as $$
  select case when jsonb_typeof(p_values) = 'array'
    then jsonb_array_length(p_values) between p_min and p_max
      and not exists (
        select from jsonb_array_elements(p_values) x
        where jsonb_typeof(x) <> 'string'
          or length(btrim(x #>> '{}')) not between 1 and p_length
      )
    else false end
$$;

create function private.valid_notebook(p_value jsonb)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(jsonb_typeof(p_value) = 'object'
    and jsonb_typeof(p_value->'cells') = 'array'
    and p_value->'nbformat' = '4'::jsonb
    and octet_length(p_value::text) <= 524288, false)
$$;

create function private.validate_assessment(p_definition jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare q jsonb; v_kind text := p_definition->>'kind'; v_size integer;
begin
  if jsonb_typeof(p_definition) is distinct from 'object'
    or jsonb_typeof(p_definition->'prompt') is distinct from 'string'
    or length(btrim(p_definition->>'prompt')) not between 1 and 12000 then return false; end if;
  case v_kind
    when 'quiz' then
      if jsonb_typeof(p_definition->'questions') is distinct from 'array'
        or jsonb_array_length(p_definition->'questions') not between 1 and 20 then return false; end if;
      for q in select jsonb_array_elements(p_definition->'questions') loop
        if jsonb_typeof(q->'prompt') is distinct from 'string'
          or length(btrim(q->>'prompt')) not between 1 and 1000
          or not private.assessment_text_list(q->'answers', 1, 20, 1000) then return false; end if;
        if q ? 'options' and (not private.assessment_text_list(q->'options', 2, 20, 1000)
          or not ((q->'options') @> (q->'answers'))) then return false; end if;
      end loop;
      return true;
    when 'blocks' then
      if not private.assessment_text_list(p_definition->'blocks', 2, 30, 1000)
        or jsonb_typeof(p_definition->'order') is distinct from 'array' then return false; end if;
      v_size := jsonb_array_length(p_definition->'blocks');
      return jsonb_array_length(p_definition->'order') = v_size
        and (p_definition->'order') @> (select jsonb_agg(n) from generate_series(0,v_size-1) n);
    when 'written' then
      return private.assessment_text_list(p_definition->'rubric', 1, 20, 1000)
        and (not p_definition ? 'humanReview' or jsonb_typeof(p_definition->'humanReview') = 'boolean');
    when 'notebook' then
      return jsonb_typeof(p_definition->'notebook') = 'string'
        and private.valid_notebook((p_definition->>'notebook')::jsonb)
        and length(coalesce(p_definition->>'graderKey','')) <= 200;
    else return false;
  end case;
exception when invalid_text_representation then return false;
end $$;

-- Share the existing display fields but never expose answer keys to students.
create function private.my_lesson_assessment(p_lesson_id text) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'kind', a.definition->'kind', 'prompt', a.definition->'prompt',
    'questions', (
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('prompt', q->'prompt','options', q->'options')))
      from jsonb_array_elements(case when a.definition->>'kind' = 'quiz' then a.definition->'questions' else '[]'::jsonb end) q
    ),
    'blocks', a.definition->'blocks', 'rubric', a.definition->'rubric',
    'notebook', a.definition->'notebook',
    'submission', (select jsonb_build_object('id',s.id,'status',s.status,'feedback',s.feedback)
      from private.assessment_submissions s
      where s.user_id = (select auth.uid()) and s.lesson_id = a.lesson_id order by s.id desc limit 1)
  )
  from private.lesson_assessments a
  join public.lesson_materials m using (lesson_id)
  where (select auth.uid()) is not null and a.lesson_id = p_lesson_id and m.is_published
$$;

-- Publishing locks an assessment so previous passes cannot silently change meaning.
-- Existing PDF clients can still edit their legacy drafts, but assessed lessons use verified submissions.
create or replace function private.admin_lessons() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object(
    'youtube_video_id',m.youtube_video_id,'video_duration_seconds',m.video_duration_seconds,
    'exercise_path',m.exercise_path,'is_published',m.is_published,'assessment',a.definition
  ) order by c.program,c.course_id,c.sort_order,c.id)
    from public.lesson_catalog c join public.lesson_materials m on m.lesson_id=c.id
    left join private.lesson_assessments a on a.lesson_id=c.id),'[]'::jsonb);
end $$;
create or replace function private.admin_save_lesson(p_input jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  v_id text := p_input->>'id'; v_course text := p_input->>'courseId';
  v_title text := btrim(p_input->>'title'); v_summary text := btrim(p_input->>'summary');
  v_description text := btrim(p_input->>'longDescription');
  v_video text := nullif(p_input->>'videoId',''); v_pdf text := nullif(p_input->>'exercisePath','');
  v_assessment jsonb := nullif(p_input->'assessment','null'::jsonb); v_previous jsonb;
  v_duration integer;
  v_order integer;
  v_publish boolean;
  v_category private.admin_categories%rowtype; v_old public.lesson_catalog%rowtype;
  v_material public.lesson_materials%rowtype; v_program text;
begin
  if not private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  v_duration := (p_input->>'duration')::integer; v_order := (p_input->>'sortOrder')::integer; v_publish := (p_input->>'publish')::boolean;
  if v_id is null or v_id !~ '^[a-z0-9][a-z0-9-]{2,99}$'
    or v_title is null or length(v_title) not between 1 and 240
    or v_summary is null or length(v_summary) not between 1 and 600
    or v_description is null or length(v_description) not between 1 and 12000
    or v_order is null or v_order not between 0 and 10000 or v_publish is null
    then raise exception 'Invalid lesson fields' using errcode='22023'; end if;
  select * into v_category from private.admin_categories where course_id=v_course;
  if not found then raise exception 'Invalid category' using errcode='22023'; end if;
  select program into v_program from public.learning_courses where id=v_course;
  -- Serialize course membership changes and concurrent saves for the same identity.
  perform pg_advisory_xact_lock(hashtextextended('admin-lesson/'||v_id,0));
  perform pg_advisory_xact_lock(hashtextextended('admin-course/'||v_course,0));
  select * into v_old from public.lesson_catalog where id=v_id for update;
  if found then
    if p_input->>'expectedUpdatedAt' is null or (p_input->>'expectedUpdatedAt')::timestamptz <> v_old.updated_at
      then raise exception 'Lesson changed; reload before saving' using errcode='40001'; end if;
    if v_course<>v_old.course_id then raise exception 'Category cannot change after creation' using errcode='22023'; end if;
    select * into v_material from public.lesson_materials where lesson_id=v_id for update;
    select definition into v_previous from private.lesson_assessments where lesson_id=v_id;
    if not (p_input ? 'assessment') then v_assessment := v_previous; end if;
    if v_old.ever_published and v_assessment is distinct from v_previous
      then raise exception 'Published assessment is immutable; create a new lesson' using errcode='22023'; end if;
    if v_old.ever_published and (v_video is distinct from v_material.youtube_video_id or v_duration is distinct from v_material.video_duration_seconds)
      then raise exception 'Published video is immutable; create a new lesson' using errcode='22023'; end if;
  elsif p_input->>'expectedUpdatedAt' is not null then
    raise exception 'Lesson missing; reload' using errcode='40001';
  end if;
  if v_video is not null and v_video !~ '^[A-Za-z0-9_-]{11}$' then raise exception 'Invalid YouTube ID' using errcode='22023'; end if;
  if v_duration is not null and v_duration not between 1 and 86400 then raise exception 'Invalid duration' using errcode='22023'; end if;
  if v_pdf is not null then
    if v_pdf !~ '^[A-Za-z0-9/_-]+\.pdf$' or not exists(select 1 from storage.objects where bucket_id='lesson-exercises' and name=v_pdf)
      then raise exception 'Upload a PDF first' using errcode='22023'; end if;
  end if;
  if v_assessment is not null and (jsonb_typeof(v_assessment) <> 'object' or octet_length(v_assessment::text)>600000)
    then raise exception 'Invalid assessment' using errcode='22023'; end if;
  if v_publish and (v_video is null or v_duration is null or
    (case when p_input ? 'assessment' or v_assessment is not null then not private.validate_assessment(v_assessment)
      else v_pdf is null end))
    then raise exception 'Video, duration and a complete assessment required to publish' using errcode='22023'; end if;
  insert into public.lesson_materials(lesson_id,title,youtube_video_id,video_duration_seconds,exercise_path,is_published)
    values(v_id,v_title,v_video,v_duration,v_pdf,v_publish)
    on conflict(lesson_id) do update set title=excluded.title,youtube_video_id=excluded.youtube_video_id,
      video_duration_seconds=excluded.video_duration_seconds,exercise_path=excluded.exercise_path,is_published=excluded.is_published;
  if v_assessment is null then
    delete from private.lesson_assessments where lesson_id=v_id;
  else
    insert into private.lesson_assessments(lesson_id,definition) values(v_id,v_assessment)
      on conflict(lesson_id) do update set definition=excluded.definition;
  end if;
  insert into public.lesson_catalog(id,course_id,program,lesson_group,topic,title,summary,long_description,sort_order,is_listed,video_available,ever_published)
    values(v_id,v_course,v_program,v_category.lesson_group,v_category.topic,v_title,v_summary,v_description,v_order,v_publish,v_publish,v_publish)
    on conflict(id) do update set title=excluded.title,summary=excluded.summary,long_description=excluded.long_description,
      translations=case when lesson_catalog.title=excluded.title and lesson_catalog.summary=excluded.summary and lesson_catalog.long_description=excluded.long_description then lesson_catalog.translations else '{}'::jsonb end,
      sort_order=excluded.sort_order,is_listed=excluded.is_listed,video_available=excluded.video_available,
      ever_published=lesson_catalog.ever_published or excluded.ever_published,updated_at=clock_timestamp();
  insert into public.course_lessons(course_id,lesson_id,sort_order) values(v_course,v_id,v_order)
    on conflict(course_id,lesson_id) do update set sort_order=excluded.sort_order;
  if v_program='FRC' and v_category.lesson_group='Business Management' and v_course<>'frc/business-management' then
    insert into public.course_lessons(course_id,lesson_id,sort_order) values('frc/business-management',v_id,v_order)
      on conflict(course_id,lesson_id) do update set sort_order=excluded.sort_order;
  end if;
  update public.learning_courses c set is_published=exists(
    select 1 from public.course_lessons cl join public.lesson_materials m on m.lesson_id=cl.lesson_id
      where cl.course_id=c.id and m.is_published
  ) where c.id in (v_course,case when v_program='FRC' and v_category.lesson_group='Business Management' then 'frc/business-management' else v_course end);
  return v_id;
end $$;

create or replace function private.complete_lesson_exercise(p_lesson_id text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_progress public.lesson_progress;
begin
  if v_user is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if not exists(select 1 from public.lesson_materials where lesson_id=p_lesson_id and is_published and exercise_path is not null)
    or exists(select 1 from private.lesson_assessments where lesson_id=p_lesson_id) then
    raise exception 'Submit the lesson assessment' using errcode='22023';
  end if;
  insert into public.lesson_progress(user_id,lesson_id,exercise_completed_at) values(v_user,p_lesson_id,now())
    on conflict(user_id,lesson_id) do update set exercise_completed_at=coalesce(public.lesson_progress.exercise_completed_at,now()),updated_at=now()
    returning * into v_progress;
  perform private.check_course_completions(p_lesson_id);
  return to_jsonb(v_progress)-'watched_ranges';
end $$;

create function private.pass_assessment(p_user uuid, p_lesson text) returns void
language plpgsql set search_path='' as $$
begin
  insert into public.lesson_progress(user_id,lesson_id,exercise_completed_at) values(p_user,p_lesson,now())
    on conflict(user_id,lesson_id) do update set
      exercise_completed_at=coalesce(public.lesson_progress.exercise_completed_at,now()), updated_at=now();
end $$;

create function private.submit_lesson_assessment(p_lesson_id text,p_response jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  v_user uuid := auth.uid(); v_def jsonb; v_kind text; v_pass boolean; v_status text;
  v_previous private.assessment_submissions; v_id bigint; v_total integer; v_correct integer;
begin
  if v_user is null then raise exception 'Sign in required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('assessment/'||v_user::text,0));
  select a.definition into v_def from private.lesson_assessments a
    join public.lesson_materials m using (lesson_id) where a.lesson_id=p_lesson_id and m.is_published;
  if not found then raise exception 'Assessment unavailable' using errcode='22023'; end if;

  select * into v_previous from private.assessment_submissions
    where user_id=v_user and lesson_id=p_lesson_id order by id desc limit 1;
  if v_previous.status in ('passed','pending') then
    return jsonb_build_object('id',v_previous.id,'status',v_previous.status,'feedback',v_previous.feedback);
  end if;
  if (select count(*) from private.assessment_submissions where user_id=v_user and submitted_at>now()-interval '1 hour') >= 60 then
    raise exception 'Too many submissions' using errcode='54000';
  end if;

  v_kind := v_def->>'kind';
  case v_kind
    when 'quiz' then
      v_total := jsonb_array_length(v_def->'questions');
      if not private.assessment_text_list(p_response,v_total,v_total,1000) then
        raise exception 'Invalid answers' using errcode='22023';
      end if;
      select count(*) into v_correct from jsonb_array_elements(v_def->'questions') with ordinality as q(item, n)
      where exists (
        select from jsonb_array_elements_text(q.item->'answers') answer
        where lower(btrim(answer))=lower(btrim(p_response->>((q.n-1)::integer)))
      );
      v_pass := v_correct*5 >= v_total*4;
    when 'blocks' then
      if jsonb_typeof(p_response) is distinct from 'array' or jsonb_array_length(p_response)>30 then
        raise exception 'Invalid block order' using errcode='22023';
      end if;
      v_pass := p_response = v_def->'order';
    when 'written' then
      if jsonb_typeof(p_response) is distinct from 'string'
        or length(btrim(p_response #>> '{}')) not between 1 and 12000 then
        raise exception 'Invalid written response' using errcode='22023';
      end if;
    when 'notebook' then
      if not private.valid_notebook(p_response) then raise exception 'Invalid notebook' using errcode='22023'; end if;
    else raise exception 'Unknown assessment' using errcode='22023';
  end case;
  v_status := case when v_pass is null then 'pending' when v_pass then 'passed' else 'retry' end;
  insert into private.assessment_submissions(user_id,lesson_id,response,status,reviewed_at)
    values(v_user,p_lesson_id,p_response,v_status,case when v_pass is not null then now() end)
    returning id into v_id;
  if v_pass then
    perform private.pass_assessment(v_user,p_lesson_id);
  end if;
  return jsonb_build_object('id',v_id,'status',v_status,'feedback',null);
end $$;

create function private.admin_assessment_queue() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from (
    select s.id,s.lesson_id,m.title,a.definition->>'kind' kind,s.response,s.submitted_at,
      a.definition->>'prompt' prompt,a.definition->'rubric' rubric
      from private.assessment_submissions s join private.lesson_assessments a using (lesson_id)
      join public.lesson_materials m using (lesson_id)
      where s.status='pending' order by s.id limit 25
  ) p),'[]'::jsonb);
end $$;

create function private.resolve_assessment(p_id bigint,p_passed boolean,p_feedback text,p_token uuid) returns boolean
language plpgsql set search_path='' as $$
declare v_submission private.assessment_submissions;
begin
  if p_passed is null or length(coalesce(p_feedback,''))>4000 then
    raise exception 'Invalid assessment result' using errcode='22023';
  end if;
  update private.assessment_submissions set status=case when p_passed then 'passed' else 'retry' end,
    feedback=nullif(btrim(p_feedback),''),reviewed_at=now(),processing_token=null,processing_until=null
    where id=p_id and status='pending' and (p_token is null or processing_token=p_token)
    returning * into v_submission;
  if not found then return false; end if;
  if p_passed then perform private.pass_assessment(v_submission.user_id,v_submission.lesson_id); end if;
  return true;
end $$;

create function private.admin_review_assessment(p_id bigint,p_passed boolean,p_feedback text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'Admin required' using errcode='42501'; end if;
  if not private.resolve_assessment(p_id,p_passed,p_feedback,null) then
    raise exception 'Submission was already reviewed' using errcode='22023';
  end if;
end $$;

create function public.claim_assessment_grading(p_id bigint,p_user uuid,p_written boolean,p_notebook boolean) returns jsonb
language sql security definer set search_path='' as $$
  with claimed as (
    update private.assessment_submissions s
      set processing_token=gen_random_uuid(), processing_until=now()+interval '1 minute'
    from private.lesson_assessments a
    where s.id=p_id and s.user_id=p_user and s.status='pending' and s.lesson_id=a.lesson_id
      and (s.processing_until is null or s.processing_until<now())
      and ((p_written and a.definition->>'kind'='written' and a.definition->'humanReview' is distinct from 'true'::jsonb)
        or (p_notebook and a.definition->>'kind'='notebook' and nullif(btrim(a.definition->>'graderKey'),'') is not null))
    returning s.response,s.processing_token,a.definition
  ) select to_jsonb(claimed) from claimed
$$;

create function public.finish_assessment_grading(p_id bigint,p_token uuid,p_passed boolean,p_feedback text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if p_token is null then return false; end if;
  if p_passed is null then
    -- A borderline AI verdict stays with human reviewers. No repeated AI calls for that attempt.
    update private.assessment_submissions set processing_until='infinity',processing_token=null,
      feedback=nullif(left(btrim(p_feedback),4000),'')
      where id=p_id and status='pending' and processing_token=p_token;
    return found;
  end if;
  return private.resolve_assessment(p_id,p_passed,p_feedback,p_token);
end $$;

create function public.my_lesson_assessment(p_lesson_id text) returns jsonb
language sql stable security invoker set search_path='' as $$select private.my_lesson_assessment(p_lesson_id)$$;
create function public.submit_lesson_assessment(p_lesson_id text,p_response jsonb) returns jsonb
language sql security invoker set search_path='' as $$select private.submit_lesson_assessment(p_lesson_id,p_response)$$;
create function public.admin_assessment_queue() returns jsonb
language sql stable security invoker set search_path='' as $$select private.admin_assessment_queue()$$;
create function public.admin_review_assessment(p_id bigint,p_passed boolean,p_feedback text) returns void
language sql security invoker set search_path='' as $$select private.admin_review_assessment(p_id,p_passed,p_feedback)$$;

revoke all on function private.assessment_text_list(jsonb,integer,integer,integer),private.valid_notebook(jsonb),
  private.validate_assessment(jsonb),private.pass_assessment(uuid,text),private.resolve_assessment(bigint,boolean,text,uuid)
  from public,anon,authenticated;
revoke all on function private.my_lesson_assessment(text),private.submit_lesson_assessment(text,jsonb),
  private.admin_assessment_queue(),private.admin_review_assessment(bigint,boolean,text),
  public.my_lesson_assessment(text),public.submit_lesson_assessment(text,jsonb),
  public.admin_assessment_queue(),public.admin_review_assessment(bigint,boolean,text) from public,anon;
grant execute on function private.my_lesson_assessment(text),private.submit_lesson_assessment(text,jsonb),
  private.admin_assessment_queue(),private.admin_review_assessment(bigint,boolean,text),
  public.my_lesson_assessment(text),public.submit_lesson_assessment(text,jsonb),
  public.admin_assessment_queue(),public.admin_review_assessment(bigint,boolean,text) to authenticated;
revoke all on function public.claim_assessment_grading(bigint,uuid,boolean,boolean),
  public.finish_assessment_grading(bigint,uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.claim_assessment_grading(bigint,uuid,boolean,boolean),
  public.finish_assessment_grading(bigint,uuid,boolean,text) to service_role;

create table private.achievement_areas (
  course_id text primary key references public.learning_courses(id),
  area text not null
);
insert into private.achievement_areas values
  ('frc/mechanics','mechanics'),('ftc/mechanics','mechanics'),('fll/robot-yapimi','mechanics'),
  ('frc/programming','programming'),('ftc/programming','programming'),('fll/programlama','programming'),
  ('frc/electronics','electronics'),('ftc/electronics','electronics'),
  ('frc/fundraising','business'),('frc/sustainability','business'),('ftc/business-management','business'),('fll/ozdegerler','business'),
  ('frc/media','media'),
  ('fll/proje','project'),('frc/outreach','project');

create table private.achievement_definitions (
  id text primary key,
  kind text not null check (kind in ('lessons','courses','areas')),
  target integer not null check (target > 0),
  area text,
  name jsonb not null,
  icon text not null
);

insert into private.achievement_definitions values
  ('B01','lessons',1,null,'{"tr":"İlk Adım","en":"First Step","zh-Hans":"第一步","hil":"Una nga Tikang"}','paw'),
  ('B02','lessons',5,null,'{"tr":"Atölyeye Alıştım","en":"At Home in the Workshop","zh-Hans":"熟悉工坊","hil":"Naanad na sa Workshop"}','toolbox'),
  ('B03','lessons',10,null,'{"tr":"Öğrenmeye Devam","en":"Keep Learning","zh-Hans":"继续学习","hil":"Padayon sa Pagtuon"}','notebook'),
  ('B04','courses',1,null,'{"tr":"İlk Kursum","en":"My First Course","zh-Hans":"我的第一门课程","hil":"Ang Akon Una nga Kurso"}','board'),
  ('B05','courses',1,'mechanics','{"tr":"Robot da yaparım artık","en":"I Can Build a Robot Now","zh-Hans":"我也会造机器人了","hil":"Makaya Ko na Maghimo sang Robot"}','gear'),
  ('B06','courses',1,'programming','{"tr":"System.out.println(\"Programlama öğrendim!\");","en":"System.out.println(\"I learned to code!\");","zh-Hans":"System.out.println(\"我学会编程了！\");","hil":"System.out.println(\"Nakat-on ako mag-code!\");"}','code'),
  ('B07','courses',1,'electronics','{"tr":"Hangi kabloyu keseceğimi biliyorum","en":"I Know Which Wire to Cut","zh-Hans":"我知道该剪哪根线了","hil":"Kabalo Ako Kon Ano nga Kable ang Uturon"}','circuit'),
  ('B08','courses',1,'business','{"tr":"İş insanlığına ilk adım","en":"First Step into Business","zh-Hans":"商业第一步","hil":"Una nga Tikang sa Negosyo"}','pieces'),
  ('B09','courses',1,'media','{"tr":"Tüm akımlara hakimim","en":"On Top of Every Trend","zh-Hans":"潮流尽在掌握","hil":"Kabalo Ako sa Tanan nga Uso"}','share'),
  ('B10','courses',1,'project','{"tr":"Ajandama eklemeliyim","en":"Put It in My Planner","zh-Hans":"记进我的计划本","hil":"Ibutang Ko sa Akon Planner"}','folder'),
  ('B11','areas',3,null,'{"tr":"Her şeyden azar azar","en":"A Little of Everything","zh-Hans":"每样都会一点","hil":"Diutay sa Tagsa ka Butang"}','robot');

alter table private.achievement_areas enable row level security;
alter table private.achievement_definitions enable row level security;
revoke all on private.achievement_areas,private.achievement_definitions from public,anon,authenticated;

-- An assessed lesson counts only towards its own approved course. Historical PDFs and
-- membership in the FRC Business Management parent do not inflate the count.
create function private.achievement_snapshot(p_user uuid) returns jsonb
language sql stable set search_path='' as $$
  with eligible as materialized (
    select m.lesson_id,c.course_id,b.area,m.is_published,
      case when p.video_completed_at is not null and s.passed_at is not null
        then greatest(p.video_completed_at,s.passed_at) end completed_at,
      coalesce(s.pending,false) pending,
      coalesce(p.watched_seconds,0)>0 or s.passed_at is not null or coalesce(s.pending,false) started
    from private.lesson_assessments a
    join public.lesson_materials m using (lesson_id)
    join public.lesson_catalog c on c.id=m.lesson_id
    join private.achievement_areas b using (course_id)
    left join public.lesson_progress p on p.user_id=p_user and p.lesson_id=m.lesson_id
    left join lateral (
      select min(reviewed_at) filter (where status='passed') passed_at,
        bool_or(status='pending') pending
      from private.assessment_submissions s where s.user_id=p_user and s.lesson_id=m.lesson_id
    ) s on true
  ), area_dates as (
    select area,min(completed_at) first_at from eligible where completed_at is not null group by area
  ), courses as (
    select course_id,area,count(*) total,count(completed_at) done,
      bool_or(pending) pending,bool_or(started) started,
      case when count(*)=count(completed_at) then max(completed_at) end completed_at
    from eligible where is_published group by course_id,area
  ), task_rows as (
    select d.*,
      coalesce((select array_agg(a.course_id order by a.course_id) from private.achievement_areas a
        where d.area is null or d.area=a.area),array[]::text[]) course_ids,
      case d.kind
        when 'lessons' then (select count(*) from eligible where completed_at is not null)
        when 'areas' then (select count(*) from area_dates)
        else (select count(*) from courses c where (d.area is null or c.area=d.area) and c.completed_at is not null)
      end progress,
      case d.kind
        when 'lessons' then (select count(*) from eligible where is_published or completed_at is not null) >= d.target
        when 'areas' then (select count(distinct area) from eligible where is_published or completed_at is not null) >= d.target
        else exists(select 1 from courses c where d.area is null or c.area=d.area)
      end ready,
      case d.kind
        when 'lessons' then (select completed_at from eligible where completed_at is not null order by completed_at,lesson_id offset d.target-1 limit 1)
        when 'areas' then (select first_at from area_dates order by first_at,area offset d.target-1 limit 1)
        else (select min(c.completed_at) from courses c where d.area is null or c.area=d.area)
      end qualified_at,
      exists(select 1 from courses c where c.pending and (d.area is null or c.area=d.area)) in_review,
      recommendation.course_id next_course_id,
      case when d.kind='courses' then recommendation.done end course_done,
      case when d.kind='courses' then recommendation.total end course_total
    from private.achievement_definitions d
    left join lateral (
      select c.course_id,c.done,c.total
      from courses c
      where c.completed_at is null and (d.area is null or c.area=d.area)
        and (d.kind<>'areas' or not exists(select 1 from area_dates x where x.area=c.area))
      order by c.started desc, c.done::numeric/c.total desc, c.course_id limit 1
    ) recommendation on true
  )
  select jsonb_agg(jsonb_build_object('id', id,'kind',kind,'target',target,'course_ids',course_ids,
    'progress',least(progress,target),'ready',ready,'qualified_at',qualified_at,'in_review',in_review,
    'next_course_id',case when ready then next_course_id end,'course_done',course_done,'course_total',course_total) order by id)
  from task_rows
$$;

create function private.my_achievement_tasks() returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_tasks jsonb;
begin
  if v_user is null then raise exception 'Sign in required' using errcode='42501'; end if;
  v_tasks := private.achievement_snapshot(v_user);
  insert into private.achievement_awards(user_id,badge_id,earned_at)
  select v_user,x->>'id',(x->>'qualified_at')::timestamptz
  from jsonb_array_elements(v_tasks) x where x->>'qualified_at' is not null
  on conflict(user_id,badge_id) do nothing;
  return (select jsonb_agg((x-'qualified_at')||jsonb_build_object(
    'progress',case when a.earned_at is not null then d.target else (x->>'progress')::integer end,
    'earned_at',a.earned_at,'announced_at',a.announced_at,
    'award',case when a.earned_at is not null then jsonb_build_object('name',d.name,'icon',d.icon) end
  ) order by d.id) from jsonb_array_elements(v_tasks) x
  join private.achievement_definitions d on d.id=x->>'id'
  left join private.achievement_awards a on a.user_id=v_user and a.badge_id=d.id);
end $$;

create function private.acknowledge_achievements(p_ids text[]) returns void
language sql security definer set search_path='' as $$
  update private.achievement_awards set announced_at=now()
    where user_id=(select auth.uid()) and badge_id=any(p_ids) and announced_at is null
$$;

create function public.my_achievement_tasks() returns jsonb
language sql security invoker set search_path='' as $$select private.my_achievement_tasks()$$;
create function public.acknowledge_achievements(p_ids text[]) returns void
language sql security invoker set search_path='' as $$select private.acknowledge_achievements(p_ids)$$;

revoke all on function private.achievement_snapshot(uuid) from public,anon,authenticated;
revoke all on function private.my_achievement_tasks(),private.acknowledge_achievements(text[]),
  public.my_achievement_tasks(),public.acknowledge_achievements(text[]) from public,anon;
grant execute on function private.my_achievement_tasks(),private.acknowledge_achievements(text[]),
  public.my_achievement_tasks(),public.acknowledge_achievements(text[]) to authenticated;

-- Refresh the existing certificate outbox for assessed courses regardless of
-- whether watching or a later review is the step that finishes the course.
create function private.queue_assessed_course(p_user uuid, p_lesson text) returns void
language plpgsql set search_path='' as $$
declare v_course text;
begin
  select c.course_id into v_course from public.lesson_catalog c
    join private.achievement_areas r using (course_id) where c.id=p_lesson;
  if v_course is null then return; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || '/' || v_course,0));
  insert into public.course_completions(user_id,course_id,completed_at)
  select p_user,v_course,max(greatest(p.video_completed_at,s.passed_at))
  from public.lesson_catalog c join public.lesson_materials m on m.lesson_id=c.id
  join private.lesson_assessments a on a.lesson_id=c.id
  left join public.lesson_progress p on p.user_id=p_user and p.lesson_id=c.id
  left join lateral (
    select min(reviewed_at) passed_at from private.assessment_submissions s
    where s.user_id=p_user and s.lesson_id=c.id and s.status='passed'
  ) s on true
  where c.course_id=v_course and m.is_published
  having count(*)>0 and bool_and(p.video_completed_at is not null and s.passed_at is not null)
  on conflict (user_id,course_id) do nothing;
end $$;
revoke all on function private.queue_assessed_course(uuid,text) from public,anon,authenticated;

create or replace function private.pass_assessment(p_user uuid, p_lesson text) returns void
language plpgsql set search_path='' as $$
begin
  insert into public.lesson_progress(user_id,lesson_id,exercise_completed_at) values(p_user,p_lesson,now())
    on conflict(user_id,lesson_id) do update set
      exercise_completed_at=coalesce(public.lesson_progress.exercise_completed_at,now()), updated_at=now();
  perform private.queue_assessed_course(p_user,p_lesson);
end $$;

create or replace function private.check_course_completions(p_lesson_id text) returns void
language plpgsql security definer set search_path='' as $$
declare v_user uuid := auth.uid(); v_course text;
begin
  if v_user is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if exists(select 1 from private.lesson_assessments where lesson_id=p_lesson_id) then
    perform private.queue_assessed_course(v_user,p_lesson_id);
    return;
  end if;
  for v_course in select cl.course_id from public.course_lessons cl join public.learning_courses c on c.id=cl.course_id where cl.lesson_id=p_lesson_id and c.is_published loop
    perform pg_advisory_xact_lock(hashtextextended(v_user::text || '/' || v_course,0));
    if not exists (
      select 1 from public.course_lessons cl join public.lesson_materials m on m.lesson_id=cl.lesson_id
      left join public.lesson_progress p on p.lesson_id=m.lesson_id and p.user_id=v_user
      where cl.course_id=v_course and m.is_published and (p.video_completed_at is null or p.exercise_completed_at is null)
    ) then
      insert into public.course_completions(user_id,course_id) values(v_user,v_course) on conflict do nothing;
    end if;
  end loop;
end $$;
