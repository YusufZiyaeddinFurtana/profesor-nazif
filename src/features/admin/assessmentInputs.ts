import type { AssessmentDefinition } from "../learning/assessmentTypes";

export function cleanAssessment(
  input: AssessmentDefinition,
  blockOrder: string,
  notebook?: string,
): AssessmentDefinition {
  const initial = { kind: input.kind, prompt: input.prompt.trim() };
  switch (input.kind) {
    case "quiz":
      return {
        ...initial,
        questions: input.questions?.map((question) => {
          const options = lines(question.options ?? []);
          return {
            prompt: question.prompt.trim(),
            answers: lines(question.answers),
            ...(options.length ? { options } : {}),
          };
        }) ?? [],
      };
    case "blocks":
      return {
        ...initial,
        blocks: lines(input.blocks ?? []),
        order: blockOrder.trim().split(/[\s,，、]+/u).filter(Boolean).map((part) => Number(part) - 1),
      };
    case "written":
      return {
        ...initial,
        rubric: lines(input.rubric ?? []),
        humanReview: Boolean(input.humanReview),
      };
    case "notebook":
      return {
        ...initial,
        notebook: notebook ?? input.notebook,
        graderKey: input.graderKey?.trim(),
      };
  }
}

function lines(values: string[]) {
  return values.map((value) => value.trim()).filter(Boolean);
}

function validLines(values: string[], min: number, max: number) {
  return values.length >= min && values.length <= max && values.every((value) => value.length <= 1000);
}

export function assessmentIssue(input?: AssessmentDefinition | null) {
  if (!input?.prompt) return "required";
  switch (input.kind) {
    case "quiz": {
      const questions = input.questions ?? [];
      if (!questions.length || questions.length > 20 || questions.some(({ prompt, options, answers }) =>
        !prompt || prompt.length > 1000 || !validLines(answers, 1, 20) ||
        (options && (!validLines(options, 2, 20) || new Set(options).size !== options.length || answers.some((answer) => !options.includes(answer)))),
      )) return "invalidQuiz";
      break;
    }
    case "blocks": {
      const blocks = input.blocks ?? [];
      const order = input.order ?? [];
      if (!validLines(blocks, 2, 30) || order.length !== blocks.length ||
        new Set(order).size !== blocks.length ||
        order.some((position) => !Number.isInteger(position) || position < 0 || position >= blocks.length)
      ) return "invalidBlocks";
      break;
    }
    case "written":
      if (!validLines(input.rubric ?? [], 1, 20)) return "invalidRubric";
      break;
    case "notebook":
      if (!input.notebook) return "invalidTemplate";
      break;
  }
}
