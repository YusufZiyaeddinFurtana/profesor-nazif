import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "../../../i18n/LocaleProvider";
import { useLearning } from "../LearningProvider";
import { assessmentMessages } from "../assessmentMessages";
import { loadAssessment, requestAssessmentGrading, submitAssessment } from "../assessmentService";
import type { AssessmentResponse, StudentAssessment } from "../assessmentTypes";
import { exerciseDownload } from "../learningService";
import type { LessonMaterial } from "../types";
import { AssessmentAttempt } from "./AssessmentAttempt";
import "./assessment.css";

type ExerciseProps = {
  lessonId?: string;
  material?: LessonMaterial;
  onSaved?: () => void;
};

export function LessonExercise({ lessonId, material, onSaved }: ExerciseProps) {
  const { locale, t } = useLocale();
  const copy = assessmentMessages[locale];
  const headingId = useId();
  const id = lessonId ?? material?.lesson_id;
  const { progress, retry } = useLearning();
  const completed = progress.some((row) => row.lesson_id === id && row.exercise_completed_at);
  const [assessment, setAssessment] = useState<StudentAssessment | null>();
  const [initialError, setInitialError] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const refreshProgress = useRef(onSaved ?? retry);
  refreshProgress.current = onSaved ?? retry;
  const mountedRequest = useRef<AbortController | null>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const refreshing = useRef(false);
  const submission = assessment?.submission;
  const pending = submission?.status === "pending";
  const passed = completed || submission?.status === "passed";

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    mountedRequest.current = controller;
    setAssessment(undefined);
    setInitialError(false);
    loadAssessment(id, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setAssessment(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setInitialError(true);
      });
    return () => {
      controller.abort();
    };
  }, [id, attempt]);

  useEffect(() => {
    if (!pending || !id || passed) return;
    const controller = new AbortController();
    const lesson = id;
    let fetching = false;
    async function poll() {
      if (fetching || document.visibilityState === "hidden") return;
      fetching = true;
      try {
        const value = await loadAssessment(lesson, controller.signal);
        if (controller.signal.aborted || !value?.submission) return;
        applyStatus(value);
      } catch {
        // The student's explicit refresh action reports connection errors.
      } finally {
        fetching = false;
      }
    }
    const timer = window.setInterval(() => void poll(), 15000);
    window.addEventListener("focus", poll);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", poll);
    };
  }, [id, pending, passed]);

  function applyStatus(value: StudentAssessment) {
    const next = value.submission;
    if (!next) return;
    setAssessment((current) => {
      const previous = current?.submission;
      return previous?.status === "pending" && next.id >= previous.id &&
        (next.id !== previous.id || next.status !== previous.status || next.feedback !== previous.feedback)
        ? value
        : current;
    });
    if (next.status !== "pending") refreshProgress.current();
  }

  async function checkStatus(submissionId: number) {
    if (!mountedRequest.current || !id || refreshing.current) return;
    const { signal } = mountedRequest.current;
    refreshing.current = true;
    setChecking(true);
    setActionError(false);
    try {
      await requestAssessmentGrading(submissionId, signal).catch(() => {});
      if (signal.aborted) return;
      const value = await loadAssessment(id, signal);
      if (signal.aborted || !value) return;
      applyStatus(value);
    } catch {
      if (!signal.aborted) setActionError(true);
    } finally {
      refreshing.current = false;
      if (!signal.aborted) setChecking(false);
    }
  }

  async function submit(response: AssessmentResponse) {
    if (!id || !mountedRequest.current || busy) return;
    const { signal } = mountedRequest.current;
    setBusy(true);
    setActionError(false);
    try {
      const saved = await submitAssessment(id, response);
      if (signal.aborted) return;
      setAssessment((value) => value ? { ...value, submission: saved } : value);
      requestAnimationFrame(() => result.current?.focus());
      refreshProgress.current();
      if (saved.status === "pending" && (assessment?.kind === "written" || assessment?.kind === "notebook")) {
        void checkStatus(saved.id);
      }
    } catch {
      if (!signal.aborted) setActionError(true);
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }

  async function downloadPdf() {
    if (!material?.exercise_path) return;
    setActionError(false);
    try {
      download(await exerciseDownload(material.exercise_path));
    } catch {
      setActionError(true);
    }
  }

  function downloadNotebook(text: string) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/x-ipynb+json" }));
    download(url, `${id ?? "exercise"}.ipynb`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const rule = {
    quiz: copy.quizRule,
    blocks: copy.blocksRule,
    written: copy.writtenRule,
    notebook: copy.notebookRule,
  };

  return (
    <section className="lesson-exercise" aria-labelledby={headingId}>
      <h2 id={headingId}>{assessment ? copy[assessment.kind] : t("exerciseTitle")}</h2>
      {initialError ? (
        <div role="alert">
          <p className="learning-error">{copy.loadError}</p>
          <button className="secondary-button" type="button" onClick={() => setAttempt((value) => value + 1)}>
            {t("retry")}
          </button>
        </div>
      ) : (
        <>
          {id && assessment === undefined && <p role="status">{copy.loading}</p>}
          {(!id || assessment === null) && !passed && <p>{t("exercisePending")}</p>}
          {assessment && (
            <>
              <p className="assessment-prompt">{assessment.prompt}</p>
              {!passed && !pending && <p>{rule[assessment.kind]}</p>}
              {Boolean(assessment.rubric?.length) && (
                <>
                  <h3 className="assessment-criteria-title">{copy.criteria}</h3>
                  <ul className="assessment-criteria">
                    {assessment.rubric?.map((criterion, index) => <li key={index}>{criterion}</li>)}
                  </ul>
                </>
              )}
            </>
          )}
          {(material?.exercise_path || assessment?.notebook) && (
            <div className="exercise-actions">
              {material?.exercise_path && (
                <button className="secondary-button" type="button" onClick={() => void downloadPdf()}>
                  {t("exerciseDownload")}
                </button>
              )}
              {assessment?.notebook && (
                <button className="secondary-button" type="button" onClick={() => downloadNotebook(assessment.notebook!)}>
                  {copy.download}
                </button>
              )}
            </div>
          )}
          {(passed || submission) && (
            <p ref={result} className="assessment-result" role="status" tabIndex={-1}>
              <strong>{copy[passed ? "passed" : submission!.status]}</strong>
              {submission?.feedback && <span>{submission.feedback}</span>}
            </p>
          )}
          {pending && !passed && submission && (
            <button className="secondary-button" type="button" disabled={checking} onClick={() => void checkStatus(submission.id)}>
              {checking ? copy.checking : copy.check}
            </button>
          )}
          {assessment && !passed && !pending && (
            <AssessmentAttempt assessment={assessment} busy={busy} onSubmit={submit} />
          )}
          {actionError && <p className="learning-error" role="alert">{t("exerciseError")}</p>}
        </>
      )}
    </section>
  );
}

function download(url: string, name = "") {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
}
