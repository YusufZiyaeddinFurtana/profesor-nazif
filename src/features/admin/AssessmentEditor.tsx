import { useId } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { assessmentMessages } from "../learning/assessmentMessages";
import { assessmentKinds, type AssessmentDefinition, type AssessmentKind } from "../learning/assessmentTypes";
import { assessmentAdminMessages } from "./assessmentMessages";

export function AssessmentEditor({
  assessment,
  blockOrder,
  file,
  locked,
  onChange,
  onBlockOrderChange,
  onFileChange,
}: {
  assessment: AssessmentDefinition | null;
  blockOrder: string;
  file: File | null;
  locked: boolean;
  onChange: (value: AssessmentDefinition | null) => void;
  onBlockOrderChange: (value: string) => void;
  onFileChange: (value: File | null) => void;
}) {
  const { locale } = useLocale();
  const copy = assessmentAdminMessages[locale];
  const studentCopy = assessmentMessages[locale];
  const id = useId();
  const questions = assessment?.questions ?? [];

  function select(kind: AssessmentKind | "") {
    onChange(kind ? {
      kind,
      prompt: assessment?.prompt ?? "",
      ...(kind === "quiz" && { questions: [{ prompt: "", answers: [] }] }),
    } : null);
    onBlockOrderChange("");
    onFileChange(null);
  }

  function changeQuestion(index: number, question: (typeof questions)[number]) {
    if (!assessment) return;
    onChange({ ...assessment, questions: questions.map((current, position) => position === index ? question : current) });
  }

  return (
    <div className="admin-materials">
      <h3>{copy.title}</h3>
      {locked && <p className="admin-hint">{copy.immutable}</p>}
      <fieldset className="admin-assessment-fields" disabled={locked}>
        <label className="admin-field">
          <span>{copy.kind}</span>
          <select value={assessment?.kind ?? ""} onChange={(event) => select(event.target.value as AssessmentKind | "")}>
            <option value="">{copy.none}</option>
            {assessmentKinds.map((kind) => <option key={kind} value={kind}>{studentCopy[kind]}</option>)}
          </select>
        </label>
        {assessment && (
          <label className="admin-field">
            <span>{copy.prompt}</span>
            <textarea rows={3} maxLength={12000} value={assessment.prompt} onChange={(event) => onChange({ ...assessment, prompt: event.target.value })} />
          </label>
        )}
        {assessment?.kind === "quiz" && (
          <>
            {questions.map((question, index) => (
              <fieldset className="admin-assessment-question" key={index}>
                <legend>{copy.question} {index + 1}</legend>
                <label className="admin-field">
                  <span className="sr-only">{copy.question} {index + 1}</span>
                  <input value={question.prompt} maxLength={1000} onChange={(event) => changeQuestion(index, { ...question, prompt: event.target.value })} />
                </label>
                <label className="admin-field">
                  <span>{copy.options}</span>
                  <textarea rows={3} value={question.options?.join("\n") ?? ""} onChange={(event) => changeQuestion(index, { ...question, options: event.target.value.split("\n") })} aria-describedby={`${id}-options-${index}`} />
                </label>
                <p className="admin-hint" id={`${id}-options-${index}`}>{copy.optionsHint}</p>
                <label className="admin-field">
                  <span>{copy.answers}</span>
                  <textarea rows={2} value={question.answers.join("\n")} onChange={(event) => changeQuestion(index, { ...question, answers: event.target.value.split("\n") })} aria-describedby={`${id}-answers-${index}`} />
                </label>
                <p className="admin-hint" id={`${id}-answers-${index}`}>{copy.answersHint}</p>
                <button type="button" className="secondary-button" onClick={() => onChange({ ...assessment, questions: questions.filter((_, position) => position !== index) })}>
                  {copy.removeQuestion}
                </button>
              </fieldset>
            ))}
            <button type="button" className="secondary-button" disabled={questions.length >= 20} onClick={() => onChange({ ...assessment, questions: [...questions, { prompt: "", answers: [] }] })}>
              {copy.addQuestion}
            </button>
          </>
        )}
        {assessment?.kind === "blocks" && (
          <>
            <label className="admin-field">
              <span>{copy.blocks}</span>
              <textarea rows={4} value={assessment.blocks?.join("\n") ?? ""} onChange={(event) => onChange({ ...assessment, blocks: event.target.value.split("\n") })} aria-describedby={`${id}-blocks`} />
            </label>
            <p className="admin-hint" id={`${id}-blocks`}>{copy.blocksHint}</p>
            <label className="admin-field">
              <span>{copy.order}</span>
              <input value={blockOrder} onChange={(event) => onBlockOrderChange(event.target.value)} aria-describedby={`${id}-order`} />
            </label>
            <p className="admin-hint" id={`${id}-order`}>{copy.orderHint}</p>
          </>
        )}
        {assessment?.kind === "written" && (
          <>
            <label className="admin-field">
              <span>{copy.rubric}</span>
              <textarea rows={4} value={assessment.rubric?.join("\n") ?? ""} onChange={(event) => onChange({ ...assessment, rubric: event.target.value.split("\n") })} aria-describedby={`${id}-rubric`} />
            </label>
            <p className="admin-hint" id={`${id}-rubric`}>{copy.rubricHint}</p>
            <label className="admin-assessment-check">
              <input type="checkbox" checked={Boolean(assessment.humanReview)} onChange={(event) => onChange({ ...assessment, humanReview: event.target.checked })} aria-describedby={`${id}-human`} />
              <span>{copy.humanReview}</span>
            </label>
            <p className="admin-hint" id={`${id}-human`}>{copy.humanReviewHint}</p>
          </>
        )}
        {assessment?.kind === "notebook" && (
          <>
            <label className="admin-field admin-file">
              <span>{copy.template}</span>
              <input type="file" accept=".ipynb" onChange={(event) => onFileChange(event.target.files?.[0] ?? null)} />
            </label>
            {(file || assessment.notebook) && <p className="admin-file-status">{file?.name ?? copy.attached}</p>}
            <label className="admin-field">
              <span>{copy.graderKey}</span>
              <input maxLength={200} value={assessment.graderKey ?? ""} onChange={(event) => onChange({ ...assessment, graderKey: event.target.value })} aria-describedby={`${id}-grader`} />
            </label>
            <p className="admin-hint" id={`${id}-grader`}>{copy.graderHint}</p>
          </>
        )}
      </fieldset>
    </div>
  );
}
