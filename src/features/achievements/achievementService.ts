import { supabase } from "../../lib/supabase";
import type { Locale } from "../../i18n/types";
import type { AchievementId } from "./copy";

export type Achievement = {
  id: AchievementId;
  kind: "lessons" | "courses" | "areas";
  target: number;
  course_ids: string[];
  progress: number;
  ready: boolean;
  in_review: boolean;
  next_course_id: string | null;
  course_done: number | null;
  course_total: number | null;
  earned_at: string | null;
  announced_at: string | null;
  award: { name: Record<Locale, string>; icon: string } | null;
};

type EarnedAchievement = Achievement & {
  earned_at: string;
  award: NonNullable<Achievement["award"]>;
};

export function hasAward(task: Achievement): task is EarnedAchievement {
  return !!task.earned_at && !!task.award;
}

export async function loadAchievements(signal: AbortSignal) {
  if (!supabase) throw new Error("Sign in required");
  const { data, error } = await supabase
    .rpc("my_achievement_tasks")
    .abortSignal(signal);
  if (error) throw error;
  return (data ?? []) as Achievement[];
}

export async function acknowledgeAchievements(ids: AchievementId[]) {
  if (!supabase) throw new Error("Sign in required");
  const { error } = await supabase.rpc("acknowledge_achievements", { p_ids: ids });
  if (error) throw error;
}
