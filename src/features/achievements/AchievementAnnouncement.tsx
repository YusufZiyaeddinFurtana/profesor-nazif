import { useRef, useState } from "react";
import { tasksPath } from "../../app/routes";
import { Arrow } from "../../components/ui/Arrow";
import { useLocale } from "../../i18n/LocaleProvider";
import { useAuth } from "../auth/AuthProvider";
import { AchievementBadge } from "./AchievementBadge";
import { useAchievements } from "./AchievementProvider";
import { hasAward } from "./achievementService";
import { achievementCopy } from "./copy";

export function AchievementAnnouncement() {
  const { session } = useAuth();
  return <Announcement key={session?.user.id} />;
}

function Announcement() {
  const { locale } = useLocale();
  const copy = achievementCopy(locale);
  const { tasks, acknowledge } = useAchievements();
  const awards = tasks.filter(hasAward).filter((task) => !task.announced_at);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const dismissButton = useRef<HTMLButtonElement>(null);

  async function dismiss() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await acknowledge(awards.map((task) => task.id));
      if (document.activeElement === dismissButton.current)
        document.getElementById("main")?.focus({ preventScroll: true });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="sr-only" role="status" aria-atomic="true">
        {awards.length > 0 && [
          copy[awards.length === 1 ? "newAward" : "newAwards"],
          ...awards.map(({ award }) => award.name[locale] || award.name.tr),
        ].join(" ")}
      </div>
      {awards.length > 0 && (
        <aside className="achievement-announcement" aria-labelledby="achievement-announcement-title">
          <h2 id="achievement-announcement-title">{copy[awards.length === 1 ? "newAward" : "newAwards"]}</h2>
          <ul role="list">
            {awards.map((task) => (
              <li key={task.id}>
                <a className="achievement-link" href={tasksPath(task.id)}>
                  <AchievementBadge task={task} />
                  {task.award.name[locale] || task.award.name.tr}
                </a>
              </li>
            ))}
          </ul>
          <div className="achievement-announcement-actions">
            <a className="achievement-link" href="/hesabim#rozet-defteri">
              {copy.ledger} <Arrow />
            </a>
            <button
              className="secondary-button"
              type="button"
              onClick={dismiss}
              ref={dismissButton}
              aria-disabled={busy}
            >
              {copy.dismiss}
            </button>
          </div>
          {error && <p role="alert">{copy.dismissError}</p>}
        </aside>
      )}
    </>
  );
}
