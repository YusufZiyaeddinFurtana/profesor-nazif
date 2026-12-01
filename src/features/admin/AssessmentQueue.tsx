import { useEffect, useId, useState, type FormEvent } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { assessmentMessages } from "../learning/assessmentMessages";
import { assessmentQueue, reviewAssessment } from "./adminService";
import { assessmentAdminMessages } from "./assessmentMessages";
import { adminMessages } from "./messages";
import type { AssessmentReview } from "./types";

export function AssessmentQueue() {
  const { locale } = useLocale();
  const copy = assessmentAdminMessages[locale];
  const admin = adminMessages[locale];
  const heading = useId();
  const [items, setItems] = useState<AssessmentReview[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    assessmentQueue(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setItems(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <section className="admin-assessment-queue" aria-labelledby={heading}>
      <div className="admin-library-heading">
        <h2 id={heading}>{copy.reviewTitle}</h2>
        <button type="button" onClick={() => setAttempt((previous) => previous + 1)} disabled={status === "loading"}>
          {admin.reload}
        </button>
      </div>
      {saved && <p className="auth-feedback" role="status">{copy.saved}</p>}
      {status === "loading" && <p role="status">{admin.loading}</p>}
      {status === "error" && <p className="auth-feedback auth-feedback--error" role="alert">{copy.reviewError}</p>}
      {status === "ready" && !items.length && <p>{copy.reviewEmpty}</p>}
      <ul className="admin-review-list">
        {items.map((item) => (
          <li key={item.id}>
            <ReviewForm item={item} onSaved={() => {
              setItems((current) => current.filter(({ id }) => item.id !== id));
              setSaved(true);
              setAttempt((previous) => previous + 1);
            }} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReviewForm({ item, onSaved }: { item: AssessmentReview; onSaved: () => void }) {
  const { locale } = useLocale();
  const copy = assessmentAdminMessages[locale];
  const student = assessmentMessages[locale];
  const admin = adminMessages[locale];
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.submitted_at));

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const passed = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "pass";
    if (busy || (!passed && !feedback.trim())) return;
    setBusy(true);
    setError(false);
    try {
      await reviewAssessment(item.id, passed, feedback.trim());
      onSaved();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="admin-review-item">
      <summary>
        <strong>{item.title}</strong>
        <span>{student[item.kind]} · <time dateTime={item.submitted_at}>{date}</time></span>
      </summary>
      <div className="admin-review-content">
        <p className="admin-review-text">{item.prompt}</p>
        {Boolean(item.rubric?.length) && (
          <>
            <h3>{student.criteria}</h3>
            <ul>{item.rubric?.map((criterion, index) => <li key={index}>{criterion}</li>)}</ul>
          </>
        )}
        <h3>{copy.response}</h3>
        {typeof item.response === "string" ? (
          <p className="admin-review-text">{item.response}</p>
        ) : (
          <pre tabIndex={0} aria-label={copy.response}>{JSON.stringify(item.response, null, 2)}</pre>
        )}
        <form onSubmit={(event) => void review(event)} aria-busy={busy}>
          <label className="admin-field">
            <span>{copy.feedback}</span>
            <textarea rows={3} maxLength={4000} value={feedback} onChange={(event) => setFeedback(event.target.value)} disabled={busy} />
          </label>
          {error && <p className="auth-feedback auth-feedback--error" role="alert">{copy.saveError}</p>}
          <div className="admin-actions">
            <button className="secondary-button" type="submit" value="retry" disabled={busy || !feedback.trim()}>{copy.retry}</button>
            <button className="primary-button" type="submit" value="pass" disabled={busy}>{busy ? admin.saving : copy.pass}</button>
          </div>
        </form>
      </div>
    </details>
  );
}
