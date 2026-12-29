-- Exclude FLL courses from certificate notifications per 2026-11-24 team decision.
-- FLL course completions remain recorded for student progress and achievements.
create or replace function public.claim_certificate_notifications()
returns table(id uuid,user_id uuid,course_id text,course_title text,claim_token uuid)
language sql security invoker set search_path='' as $$
  with candidates as (
    select c.id
    from public.course_completions c
    join public.learning_courses l on l.id = c.course_id
    where c.notification_sent_at is null
      and l.program <> 'FLL'
      and (c.notification_claimed_until is null or c.notification_claimed_until < now())
    order by c.completed_at
    limit 20
    for update of c skip locked
  ), claimed as (
    update public.course_completions c
    set notification_claimed_until = now() + interval '5 minutes',
        notification_claim_token = gen_random_uuid(),
        notification_attempts = notification_attempts + 1
    from candidates q
    where c.id = q.id
    returning c.id, c.user_id, c.course_id, c.notification_claim_token
  )
  select c.id, c.user_id, c.course_id, l.title, c.notification_claim_token
  from claimed c
  join public.learning_courses l on l.id = c.course_id;
$$;
revoke all on function public.claim_certificate_notifications() from public,anon,authenticated;
grant execute on function public.claim_certificate_notifications() to service_role;
