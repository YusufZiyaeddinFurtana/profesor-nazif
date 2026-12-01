export const assessmentKinds = ["quiz", "blocks", "written", "notebook"] as const;
export type AssessmentKind = (typeof assessmentKinds)[number];

type AssessmentPrompt = { kind: AssessmentKind; prompt: string };
export type AssessmentQuestion = { prompt: string; options?: string[] };
export type AssessmentSubmission = {
  id: number;
  status: "pending" | "passed" | "retry";
  feedback: string | null;
};
export type StudentAssessment = AssessmentPrompt & {
  questions?: AssessmentQuestion[];
  blocks?: string[];
  rubric?: string[];
  notebook?: string;
  submission?: AssessmentSubmission | null;
};
export type AssessmentDefinition = Omit<StudentAssessment, "submission" | "questions"> & {
  questions?: (AssessmentQuestion & { answers: string[] })[];
  order?: number[];
  graderKey?: string;
  humanReview?: boolean;
};
export type Notebook = Record<string, unknown> & {
  nbformat: number;
  cells: unknown[];
};
export type AssessmentResponse = string | string[] | number[] | Notebook;
export const maxNotebookBytes = 512 * 1024;

export async function readNotebook(file: File): Promise<Notebook> {
  if (!file.name.toLowerCase().endsWith(".ipynb") || !file.size || file.size > maxNotebookBytes) {
    throw new Error("Invalid notebook file");
  }
  const notebook: unknown = JSON.parse(await file.text());
  if (
    !notebook ||
    typeof notebook !== "object" ||
    !("nbformat" in notebook) ||
    notebook.nbformat !== 4 ||
    !("cells" in notebook) ||
    !Array.isArray(notebook.cells)
  ) {
    throw new Error("Invalid notebook format");
  }
  return notebook as Notebook;
}
