import { useEffect } from "react";
import { tasksPath } from "../../app/routes";
import { Arrow } from "../../components/ui/Arrow";
import { useLocale } from "../../i18n/LocaleProvider";
import { AuthAvailability } from "../auth/components/AuthAvailability";
import { useAuth } from "../auth/AuthProvider";
import { loginPath } from "../auth/authHelpers";
import {
  AchievementDetails,
  AchievementProgress,
  AchievementReward,
  AchievementStatus,
  ContinueCourse,
} from "./AchievementDetails";
import { useAchievements } from "./AchievementProvider";
import type { Achievement } from "./achievementService";
import { achievementCopy, formatCount, type AchievementId } from "./copy";

export function AchievementStateMessage() {
  const { locale, t } = useLocale();
  const copy = achievementCopy(locale);
  const { status, retry } = useAchievements();
  return status === "error" ? (
    <div className="achievement-state" role="alert">
      <p>{copy.error}</p>
      <button className="secondary-button" type="button" onClick={retry}>
        {t("retry")}
      </button>
    </div>
  ) : (
    <p className="achievement-state" role="status">{copy.loading}</p>
  );
}

function TaskRow({ task }: { task: Achievement }) {
  const { locale } = useLocale();
  const copy = achievementCopy(locale);
  return (
    <li className="achievement-task">
      <div className="achievement-task-condition">
        <h2>
          <a className="achievement-link" href={tasksPath(task.id)}>
            {copy[task.id]}
            <Arrow diagonal />
          </a>
        </h2>
        <AchievementStatus task={task} />
        <ContinueCourse task={task} />
      </div>
      <AchievementProgress task={task} />
      <AchievementReward task={task} />
    </li>
  );
}

export function TasksPage({ taskId }: { taskId?: AchievementId }) {
  const { locale, t } = useLocale();
  const copy = achievementCopy(locale);
  const { session } = useAuth();
  const { tasks, status } = useAchievements();
  const task = tasks.find(({ id }) => id === taskId);
  const title = taskId ? copy[taskId] : copy.tasks;
  const earnedCount = tasks.filter(({ earned_at }) => earned_at).length;

  useEffect(() => {
    document.title = `${title} — ${t("brand")}`;
  }, [title, t]);

  return (
    <section className="section-wrap achievement-page">
      <header className="achievement-page-heading">
        <div>
          {taskId && (
            <a href={tasksPath()} className="achievement-link achievement-back">
              <Arrow /> {copy.back}
            </a>
          )}
          <h1>{title}</h1>
          {!taskId && <p>{copy.intro}</p>}
        </div>
        {!taskId && session && status === "ready" && tasks.length > 0 && (
          <a className="achievement-page-ledger" href="/hesabim#rozet-defteri">
            <strong>{copy.ledger}</strong>
            <span>{formatCount(copy.earnedCount, locale, {
              count: earnedCount,
              total: tasks.length,
            })}</span>
            <Arrow diagonal />
          </a>
        )}
      </header>
      <AuthAvailability>
        {!session ? (
          <div className="achievement-state">
            <p>{copy.signIn}</p>
            <a href={loginPath(tasksPath(taskId))} className="primary-button">
              {t("authLogin")} <Arrow />
            </a>
          </div>
        ) : status !== "ready" ? (
          <AchievementStateMessage />
        ) : task ? (
          <AchievementDetails task={task} />
        ) : taskId || !tasks.length ? (
          <p className="achievement-state">{taskId ? copy.missing : copy.empty}</p>
        ) : (
          <ul className="achievement-tasks" role="list">
            {tasks.map((achievement) => <TaskRow key={achievement.id} task={achievement} />)}
          </ul>
        )}
      </AuthAvailability>
    </section>
  );
}
