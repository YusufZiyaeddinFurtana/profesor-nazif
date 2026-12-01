import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "../auth/AuthProvider";
import { useLearning } from "../learning/LearningProvider";
import {
  acknowledgeAchievements,
  loadAchievements,
  type Achievement,
} from "./achievementService";
import type { AchievementId } from "./copy";

type Resource = {
  userId?: string;
  tasks: Achievement[];
  status: "idle" | "loading" | "ready" | "error";
};

const AchievementContext = createContext<
  | (Omit<Resource, "userId"> & {
      retry: () => void;
      acknowledge: (ids: AchievementId[]) => Promise<void>;
    })
  | null
>(null);

export function AchievementProvider({ children }: { children: ReactNode }) {
  const { session, status } = useAuth();
  const userId = status === "ready" ? session?.user.id : undefined;
  const currentUser = useRef(userId);
  currentUser.current = userId;
  const learning = useLearning();
  const completed = learning.progress.filter(
    (row) => row.video_completed_at && row.exercise_completed_at,
  ).length;
  const learningReady = learning.status === "ready";
  const [revision, setRevision] = useState(0);
  const [acknowledged, setAcknowledged] = useState<{
    userId: string;
    ids: AchievementId[];
  }>();
  const [resource, setResource] = useState<Resource>({
    status: "idle",
    tasks: [],
  });

  useEffect(() => {
    if (!userId) {
      setResource({ status: "idle", tasks: [] });
      setAcknowledged(undefined);
      return;
    }
    const controller = new AbortController();
    loadAchievements(controller.signal)
      .then((tasks) => {
        if (!controller.signal.aborted)
          setResource({ status: "ready", tasks, userId });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setResource((previous) => ({
            status: "error",
            userId,
            tasks: previous.userId === userId ? previous.tasks : [],
          }));
      });
    return () => controller.abort();
  }, [userId, revision, completed, learningReady]);

  const belongsToUser = Boolean(userId) && resource.userId === userId;
  const tasks = belongsToUser
    ? resource.tasks.map((task) =>
        acknowledged?.userId === userId && acknowledged?.ids.includes(task.id)
          ? { ...task, announced_at: task.announced_at ?? task.earned_at }
          : task,
      )
    : [];

  const hasPendingReview = tasks.some((task) => task.in_review && !task.earned_at);
  useEffect(() => {
    if (!userId || !hasPendingReview) return;
    const refreshVisible = () => {
      if (document.visibilityState === "visible")
        setRevision((value) => value + 1);
    };
    const timer = window.setInterval(refreshVisible, 30_000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [userId, hasPendingReview]);

  return (
    <AchievementContext.Provider
      value={{
        tasks,
        status: !userId ? "idle" : belongsToUser ? resource.status : "loading",
        retry: () => {
          setResource((previous) => ({ ...previous, status: "loading" }));
          setRevision((value) => value + 1);
        },
        acknowledge: async (ids) => {
          if (!userId) return;
          await acknowledgeAchievements(ids);
          if (currentUser.current !== userId) return;
          setAcknowledged((previous) => ({
            userId,
            ids: previous?.userId === userId ? [...previous.ids, ...ids] : ids,
          }));
        },
      }}
    >
      {children}
    </AchievementContext.Provider>
  );
}

export function useAchievements() {
  const context = useContext(AchievementContext);
  if (!context) throw new Error("AchievementProvider missing");
  return context;
}
