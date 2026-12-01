import type { Achievement } from "./achievementService";

const icons: Record<string, React.ReactNode> = {
  paw: (
    <>
      <ellipse cx="9" cy="10" rx="1.8" ry="2.4" transform="rotate(-24 9 10)" />
      <ellipse cx="14" cy="7" rx="1.8" ry="2.4" />
      <ellipse cx="20" cy="7" rx="1.8" ry="2.4" />
      <ellipse cx="25" cy="10" rx="1.8" ry="2.4" transform="rotate(24 25 10)" />
      <path d="M11 19c0-2 1.7-3.1 3.2-4.6 1.6-1.8 4-1.8 5.6 0 1.5 1.5 3.2 2.6 3.2 4.6 0 3.7-4 3-6 2-2 1-6 1.7-6-2Z" />
    </>
  ),
  toolbox: <path d="M7 12h20v12H7zM13 12V8h8v4m-14 5h20m-10-1v3" />,
  notebook: <path d="M10 6h15v20H10zm4 0v20M7 11h5m-5 5h5m-5 5h5m5-9h5m-5 4h5" />,
  board: <path d="M7 7h20v14H7zm6 14-2 5m10-5 2 5m-11-12 3 3 6-6" />,
  gear: (
    <>
      <path d="m14 7 1-3h4l1 3 2 1 3-1 2 3-2 2v3l2 2-2 3-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-3 2-2v-3l-2-2 2-3 3 1Z" />
      <circle cx="17" cy="13.5" r="3.4" />
    </>
  ),
  code: <path d="m12 8-6 6 6 6m10-12 6 6-6 6m-3-14-4 16" />,
  circuit: (
    <>
      <path d="M10 10h5l3 4h6v7m-14 0h5l2-3m7-7V8h-5" />
      <circle cx="8" cy="10" r="2" />
      <circle cx="8" cy="21" r="2" />
      <circle cx="24" cy="23" r="2" />
      <circle cx="17" cy="8" r="2" />
    </>
  ),
  pieces: <path d="M8 6h8v3a2 2 0 1 1 4 0V6h6v8h-3a2 2 0 1 0 0 4h3v6h-8v-3a2 2 0 1 0-4 0v3H8v-8h3a2 2 0 1 0 0-4H8z" />,
  share: (
    <>
      <path d="m12 13 9-5m-9 9 9 5" />
      <circle cx="9" cy="15" r="3" />
      <circle cx="24" cy="7" r="3" />
      <circle cx="24" cy="23" r="3" />
    </>
  ),
  folder: <path d="M6 9h9l2 3h11l-3 12H6Zm6 11 2-4 5 3 4-2" />,
  robot: (
    <>
      <path d="M11 10h12v8H11zm6-4v4m-7 10h14v5H10zm-3 1v3m20-3v3" />
      <path d="M14 14h.1m5.8 0h.1" strokeWidth="2.5" />
    </>
  ),
};

export function AchievementBadge({ task }: { task: Achievement }) {
  const award = task.earned_at && task.award;
  return award ? (
    <span className="achievement-seal achievement-seal--earned" aria-hidden="true">
      <svg viewBox="0 0 42 42" fill="none">
        <circle cx="21" cy="21" r="19" />
        <circle cx="21" cy="21" r="15.5" strokeDasharray="1 2.4" />
        <g transform="translate(6 7) scale(.88)" strokeLinejoin="round" strokeLinecap="round">
          {icons[award.icon] ?? <path d="m10 15 4 4 10-10" />}
        </g>
      </svg>
    </span>
  ) : (
    <span className="achievement-seal" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" strokeLinecap="round">
        <rect x="6.5" y="10.5" width="11" height="8.5" rx="1.5" />
        <path d="M9 10.5V8a3 3 0 1 1 6 0v2.5m-3 3.5v2" />
      </svg>
    </span>
  );
}
