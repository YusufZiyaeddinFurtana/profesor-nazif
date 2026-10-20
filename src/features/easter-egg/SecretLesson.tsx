import { useEffect, useRef, useState } from "react";
import { useNavigation } from "../../app/Navigation";
import { useLocale } from "../../i18n/LocaleProvider";
import {
  canDiscoverSecretLesson,
  registerSecretLesson,
  secretVideoId,
} from "./discovery";
export function SecretLesson() {
  const { locale } = useLocale();
  const { location } = useNavigation();
  return canDiscoverSecretLesson(locale, location.pathname) ? (
    <SecretDiscovery />
  ) : null;
}
function SecretDiscovery() {
  const [found, setFound] = useState(false);
  useEffect(() => registerSecretLesson(window, () => setFound(true)), []);
  return found ? <SecretVideo onClose={() => setFound(false)} /> : null;
}
function SecretVideo({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLocale();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      className="secret-lesson"
      ref={ref}
      aria-labelledby="secret-lesson-title"
      aria-describedby="secret-lesson-description"
      onClose={(event) => {
        // StrictMode may close/reopen the same dialog during effect setup.
        if (!event.currentTarget.open) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          event.currentTarget.close();
      }}
    >
      <div className="secret-lesson-content">
        <header className="secret-lesson-heading">
          <h2 id="secret-lesson-title" lang="tr">
            Tebrikler, gizli eğitimi buldun!
          </h2>
          <button
            className="secret-lesson-close"
            type="button"
            autoFocus
            aria-label={t("close")}
            onClick={() => ref.current?.close()}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M6 18 18 6" />
            </svg>
          </button>
        </header>
        <p id="secret-lesson-description">
          May sekreto man ang pisara ni Profesör Nazif. Para sa imo ini nga
          leksyon.
        </p>
        <div className="secret-lesson-video">
          <iframe
            title="Gizli eğitim — Profesör Nazif"
            src={`https://www.youtube.com/embed/${secretVideoId}?rel=0`}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <a
          className="text-action"
          href={`https://www.youtube.com/watch?v=${secretVideoId}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Tan-awa sa YouTube
        </a>
      </div>
    </dialog>
  );
}
