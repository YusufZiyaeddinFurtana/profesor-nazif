import { useId, useState, type FormEvent } from "react";
import { useLocale } from "../../../i18n/LocaleProvider";
import { assessmentMessages } from "../assessmentMessages";
import { readNotebook, type AssessmentResponse, type StudentAssessment } from "../assessmentTypes";

export function AssessmentAttempt({
  assessment,
  busy,
  onSubmit,
}: {
  assessment: StudentAssessment;
  busy: boolean;
  onSubmit: (response: AssessmentResponse) => Promise<void>;
}) {
  const { locale, t } = useLocale();
  const copy = assessmentMessages[locale];
  const id = useId();
  const [answers, setAnswers] = useState<string[]>([]);
  const [order, setOrder] = useState(() => (assessment.blocks ?? []).map((_, index) => index));
  const [written, setWritten] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [invalidNotebook, setInvalidNotebook] = useState(false);
  const [validating, setValidating] = useState(false);
  const questions = assessment.questions ?? [];
  const blocks = assessment.blocks ?? [];

  function setAnswer(index: number, value: string) {
    setAnswers((previous) => questions.map((_, position) => position === index ? value : previous[position] ?? ""));
  }

  function moveBlock(from: number, to: number) {
    const updated = [...order];
    [updated[from], updated[to]] = [updated[to]!, updated[from]!];
    setOrder(updated);
    // The moved row retains its key. If its button becomes disabled at
    // the new boundary, keep keyboard focus on that row's other button.
    const control = to === 0 ? "down" : to === updated.length - 1 ? "up" : to < from ? "up" : "down";
    requestAnimationFrame(() => document.getElementById(`${id}-${updated[to]}-${control}`)?.focus());
  }

  const complete = {
    quiz: questions.length > 0 && questions.every((_, index) => answers[index]?.trim()),
    blocks: order.length > 0,
    written: Boolean(written.trim()),
    notebook: Boolean(file),
  }[assessment.kind];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!complete || busy || validating) return;
    switch (assessment.kind) {
      case "quiz":
        await onSubmit(answers.map((answer) => answer.trim()));
        break;
      case "blocks":
        await onSubmit(order);
        break;
      case "written":
        await onSubmit(written.trim());
        break;
      case "notebook": {
        if (!file) return;
        setValidating(true);
        try {
          await onSubmit(await readNotebook(file));
        } catch {
          setInvalidNotebook(true);
        } finally {
          setValidating(false);
        }
        break;
      }
    }
  }

  return (
    <form className="assessment-attempt" onSubmit={(event) => void submit(event)}>
      <fieldset className="assessment-fields" disabled={busy || validating} aria-label={copy[assessment.kind]}>
        {assessment.kind === "quiz" &&
          questions.map((question, index) =>
            question.options?.length ? (
              <fieldset className="assessment-question" key={index}>
                <legend>{index + 1}. {question.prompt}</legend>
                {question.options.map((option, optionIndex) => (
                  <label className="assessment-option" key={optionIndex}>
                    <input
                      type="radio"
                      name={`${id}-${index}`}
                      value={option}
                      checked={answers[index] === option}
                      onChange={() => setAnswer(index, option)}
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
            ) : (
              <label className="assessment-field" key={index}>
                <strong>{index + 1}. {question.prompt}</strong>
                <input
                  type="text"
                  required
                  maxLength={1000}
                  value={answers[index] ?? ""}
                  onChange={(event) => setAnswer(index, event.target.value)}
                />
              </label>
            ),
          )}
        {assessment.kind === "blocks" && (
          <ol className="assessment-blocks" aria-label={copy.blocks}>
            {order.map((block, index) => (
              <li key={block}>
                <div>
                  <span>{blocks[block]}</span>
                  <div className="assessment-block-actions">
                    <button
                      type="button"
                      id={`${id}-${block}-up`}
                      className="secondary-button"
                      aria-label={`${copy.up} · ${blocks[block]}`}
                      disabled={index === 0}
                      onClick={() => moveBlock(index, index - 1)}
                    >
                      {copy.up}
                    </button>
                    <button
                      type="button"
                      id={`${id}-${block}-down`}
                      className="secondary-button"
                      aria-label={`${copy.down} · ${blocks[block]}`}
                      disabled={index === order.length - 1}
                      onClick={() => moveBlock(index, index + 1)}
                    >
                      {copy.down}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
        {assessment.kind === "written" && (
          <label className="assessment-field">
            <strong>{copy.answer}</strong>
            <textarea
              rows={5}
              maxLength={12000}
              required
              value={written}
              onChange={(event) => setWritten(event.target.value)}
            />
          </label>
        )}
        {assessment.kind === "notebook" && (
          <label className="assessment-field">
            <strong>{copy.choose}</strong>
            <input
              type="file"
              accept=".ipynb"
              required
              aria-invalid={invalidNotebook}
              aria-describedby={invalidNotebook ? `${id}-notebook-error` : undefined}
              onChange={(event) => {
                setInvalidNotebook(false);
                setFile(event.target.files?.[0] ?? null);
              }}
            />
          </label>
        )}
      </fieldset>
      {invalidNotebook && (
        <p id={`${id}-notebook-error`} className="learning-error" role="alert">
          {copy.invalidNotebook}
        </p>
      )}
      <div className="exercise-actions">
        <button type="submit" className="primary-button" disabled={busy || validating || !complete || invalidNotebook}>
          {busy || validating ? t("authBusy") : assessment.submission?.status === "retry" ? copy.resubmit : copy.submit}
        </button>
      </div>
    </form>
  );
}
