export type SharedSchedule = {
  id: string;
  title: string;
  place?: string;
  startsAt: number;
  endsAt: number;
  shared: boolean;
};
export type RecordNotification = {
  id: string;
  sentAt: number;
  expiresAt: number;
};
export function matchSharedSchedule(
  capturedAt: number | null,
  schedules: SharedSchedule[],
) {
  if (capturedAt === null) return undefined;
  const matches = schedules.filter(
    (s) =>
      s.shared === true &&
      typeof s.id === "string" &&
      typeof s.title === "string" &&
      Number.isFinite(s.startsAt) &&
      Number.isFinite(s.endsAt) &&
      s.startsAt <= capturedAt &&
      capturedAt < s.endsAt,
  );
  // 함께 일정이 겹치면 장소를 임의로 표시하지 않는다.
  return matches.length === 1 ? matches[0] : undefined;
}
