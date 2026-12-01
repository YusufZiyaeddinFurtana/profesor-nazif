import { tasksPath } from "../../app/routes";
import { Arrow } from "../../components/ui/Arrow";
import { useLocale } from "../../i18n/LocaleProvider";
import { AchievementProgress } from "./AchievementDetails";
import { useAchievements } from "./AchievementProvider";
import { achievementCopy } from "./copy";

export function NextAchievement({ courseId }: { courseId?: string }) {
  const { tasks, status } = useAchievements();
  const { locale } = useLocale();
  const copy = achievementCopy(locale);
  const available = tasks.filter(
    (task) => !task.earned_at && !task.in_review && task.ready && task.next_course_id,
  );
  const task = available.find(
    (item) => courseId && item.course_ids.includes(courseId),
  ) ?? available[0];
  if (status !== "ready" || !task) return null;

  return (
    <aside className="achievement-next" aria-label={copy.next}>
      <div>
        <p>{copy.next}</p>
        <a className="achievement-link" href={tasksPath(task.id)}>
          {copy[task.id]} <Arrow />
        </a>
      </div>
      <AchievementProgress task={task} />
    </aside>
  );
}
