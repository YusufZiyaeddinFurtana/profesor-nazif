import { supabase } from "../../lib/supabase";
import type {
  AssessmentResponse,
  AssessmentSubmission,
  StudentAssessment,
} from "./assessmentTypes";

function client() {
  if (!supabase) throw new Error("Sign in required");
  return supabase;
}

export async function loadAssessment(lessonId: string, signal: AbortSignal) {
  const { data, error } = await client()
    .rpc("my_lesson_assessment", { p_lesson_id: lessonId })
    .abortSignal(signal);
  if (error) throw error;
  return data as StudentAssessment | null;
}

export async function submitAssessment(lessonId: string, response: AssessmentResponse) {
  const { data, error } = await client().rpc("submit_lesson_assessment", {
    p_lesson_id: lessonId,
    p_response: response,
  });
  if (error) throw error;
  return data as AssessmentSubmission;
}

export async function requestAssessmentGrading(submissionId: number, signal: AbortSignal) {
  if (import.meta.env.VITE_AUTOMATIC_ASSESSMENT_GRADING !== "true") return;
  await client().functions.invoke("grade-assessment", { body: { submissionId }, signal });
}
