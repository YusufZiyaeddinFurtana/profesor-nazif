-- FIRST is a standalone catalog entry. Keep the historical frc/first course intact.
alter table public.learning_courses
  drop constraint learning_courses_program_check,
  add constraint learning_courses_program_check
    check (program in ('FRC','FTC','FLL','FIRST'));

alter table public.lesson_catalog
  drop constraint lesson_catalog_program_check,
  add constraint lesson_catalog_program_check
    check (program in ('FRC','FTC','FLL','FIRST'));

alter table public.profiles
  drop constraint profiles_interest_programs_valid,
  add constraint profiles_interest_programs_valid check (
    interest_programs <@ array['FRC','FTC','FLL','FIRST']::text[]
    and cardinality(interest_programs) <= 4
    and array_position(interest_programs, null) is null
  );

-- Apply the same program filter when a student signs up before email verification.
create or replace function public.handle_new_student()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, interest_programs, focus_areas)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
    array(select distinct value from jsonb_array_elements_text(
      case when jsonb_typeof(new.raw_user_meta_data -> 'interest_programs') = 'array'
        then new.raw_user_meta_data -> 'interest_programs' else '[]'::jsonb end
    ) as items(value) where value in ('FRC','FTC','FLL','FIRST') order by value),
    array(select distinct value from jsonb_array_elements_text(
      case when jsonb_typeof(new.raw_user_meta_data -> 'focus_areas') = 'array'
        then new.raw_user_meta_data -> 'focus_areas' else '[]'::jsonb end
    ) as items(value) where value in ('engineering','business') order by value)
  );
  return new;
end;
$$;
revoke all on function public.handle_new_student() from public, anon, authenticated;

insert into public.learning_courses (id, program, category_slug, title)
values ('first/giris', 'FIRST', 'giris', 'FIRST’e Giriş');

insert into private.admin_categories (course_id, lesson_group, topic)
values ('first/giris', 'FIRST’e Giriş', 'FIRST’e Giriş');

-- Count FIRST for general progress without granting a competition-specific badge.
insert into private.achievement_areas (course_id, area)
values ('first/giris', 'first');
