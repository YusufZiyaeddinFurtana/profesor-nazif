import { useEffect, useRef } from "react";
import { useNavigation } from "../../app/Navigation";
import { tasksPath } from "../../app/routes";
import { Arrow } from "../../components/ui/Arrow";
import { useLocale } from "../../i18n/LocaleProvider";
import { AchievementBadge } from "./AchievementBadge";
import { EarnedDate } from "./AchievementDetails";
import { useAchievements } from "./AchievementProvider";
import { AchievementStateMessage } from "./TasksPage";
import { hasAward } from "./achievementService";
import { achievementCopy, formatCount } from "./copy";

export function BadgeLedger() {
  const { locale } = useLocale();
  const copy = achievementCopy(locale);
  const { status, tasks } = useAchievements();
  const { location } = useNavigation();
  const ledger = useRef<HTMLElement>(null);
  useEffect(() => {
    if (location.hash === "#rozet-defteri") ledger.current?.focus();
  }, [location.hash]);
  const earned = tasks
    .filter(hasAward)
    .sort((a, b) => Date.parse(b.earned_at) - Date.parse(a.earned_at));

  return (
    <section
      className="achievement-ledger"
      id="rozet-defteri"
      aria-labelledby="achievement-ledger-title"
      ref={ledger}
      tabIndex={-1}
    >
      <header>
        <div>
          <h2 id="achievement-ledger-title">{copy.ledger}</h2>
          {status === "ready" && (
            <p>{formatCount(copy.earnedCount, locale, {
              count: earned.length,
              total: tasks.length,
            })}</p>
          )}
        </div>
        <a className="achievement-link" href={tasksPath()}>{copy.tasks} <Arrow /></a>
      </header>
      {status !== "ready" ? (
        <AchievementStateMessage />
      ) : earned.length === 0 ? (
        <p className="achievement-ledger-empty">{copy.ledgerEmpty}</p>
      ) : (
        <ul className="achievement-ledger-list" role="list">
          {earned.map((task) => (
            <li key={task.id}>
              <a className="achievement-ledger-entry" href={tasksPath(task.id)}>
                <AchievementBadge task={task} />
                <div>
                  <strong>{task.award.name[locale] || task.award.name.tr}</strong>
                  <EarnedDate timestamp={task.earned_at} />
                </div>
                <Arrow diagonal />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
