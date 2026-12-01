import { educationPath } from "../../app/routes";
import { Arrow } from "../../components/ui/Arrow";
import { useLocale } from "../../i18n/LocaleProvider";
import { localizeCategory } from "../../i18n/content/categories";
import type { Locale } from "../../i18n/types";
import { categories } from "../education/data/categories";
import { AchievementBadge } from "./AchievementBadge";
import type { Achievement } from "./achievementService";
import { achievementCopy, formatCount } from "./copy";

export function courseLink(id: string | null, locale: Locale) {
  const category = categories.find(
    ({ program, slug }) => `${program.toLowerCase()}/${slug}` === id,
  );
  if (!category) return undefined;
  const { program, slug, title } = localizeCategory(category, locale);
  return { href: educationPath(program, slug), title: `${program} · ${title}` };
}

export function AchievementProgress({ task }: { task: Achievement }) {
  const { locale } = useLocale();
  const copy = achievementCopy(locale);
  const progress = task.earned_at ? task.target : Math.min(task.target, task.progress);
  const label = formatCount(copy[task.kind], locale, {
    progress,
    target: task.target,
  });

  const { course_done, course_total } = task;
  const courseUnits = !task.earned_at && typeof course_done === "number" && typeof course_total === "number"
    ? formatCount(copy.lessons, locale, { progress: course_done, target: course_total })
    : null;

  return (
    <div className="achievement-progress">
      <span>{label}</span>
      <progress
        max={task.target}
        value={progress}
        aria-label={copy[task.id]}
        aria-valuetext={label}
      />
      {courseUnits && <span className="achievement-course-progress">{courseUnits}</span>}
    </div>
  );
}

export function EarnedDate({ timestamp }: { timestamp: string }) {
  const { locale } = useLocale();
  return (
    <time dateTime={timestamp}>
      {new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(timestamp))}
    </time>
  );
}

export function AchievementReward({ task }: { task: Achievement }) {
  const { locale } = useLocale();
  const copy = achievementCopy(locale);
  return (
    <div className="achievement-reward">
      <AchievementBadge task={task} />
      <div>
        {task.earned_at && task.award ? (
          <>
            <strong>{task.award.name[locale] || task.award.name.tr}</strong>
            <span>
              {copy.earnedOn} <EarnedDate timestamp={task.earned_at} />
            </span>
          </>
        ) : (
          <span>{copy.locked}</span>
        )}
      </div>
    </div>
  );
}

export function AchievementStatus({ task }: { task: Achievement }) {
  const { locale } = useLocale();
  const copy = achievementCopy(locale);
  const status = task.earned_at ? "earned" : task.in_review ? "review" : task.ready ? null : "preparing";
  return status ? (
    <span className="achievement-status" data-status={status}>{copy[status]}</span>
  ) : null;
}

export function ContinueCourse({ task }: { task: Achievement }) {
  const { locale } = useLocale();
  const course = courseLink(task.next_course_id, locale);
  if (!task.ready || task.earned_at || !course) return null;
  return (
    <a className="achievement-link" href={course.href}>
      {course.title} <Arrow />
    </a>
  );
}

export function AchievementDetails({ task }: { task: Achievement }) {
  const { locale } = useLocale();
  const copy = achievementCopy(locale);
  const courses = task.course_ids.flatMap((id) => courseLink(id, locale) ?? []);
  return (
    <div className="achievement-detail">
      <div className="achievement-detail-main">
        <p>{copy[task.kind === "lessons" ? "lessonRule" : task.kind === "courses" ? "courseRule" : "areaRule"]}</p>
        <AchievementStatus task={task} />
        <AchievementProgress task={task} />
        <AchievementReward task={task} />
      </div>
      {courses.length > 0 && (
        <section className="achievement-detail-courses">
          <h2>{copy.eligible}</h2>
          <ul role="list">
            {courses.map((course) => (
              <li key={course.href}>
                <a className="achievement-link" href={course.href}>
                  {course.title} <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
