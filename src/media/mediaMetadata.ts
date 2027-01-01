import type { RecordNotification } from "../records/recordPolicy";
import type { ImagePickerAsset } from "expo-image-picker";

export type MediaMetadata = {
  capturedAt: number | null;
  timeSource: "camera" | "exif" | "unknown";
  notification?: RecordNotification;
};
const metadata = new Map<string, MediaMetadata>();
export function rememberCapture(
  uri: string,
  capturedAt: number,
  notification?: RecordNotification,
) {
  metadata.set(uri, { capturedAt, timeSource: "camera", notification });
}
// 시차 정보가 없는 EXIF 촬영 시각은 기기의 현지 시각으로 해석한다.
export function parseExifDate(value: unknown, offset?: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(
    value.trim(),
  );
  if (!match) return null;
  const [, y, m, d, h, min, sec] = match;
  // Date가 2월 30일 같은 잘못된 날짜를 자동 보정하므로 원본과 비교한다.
  const local = new Date(+y, +m - 1, +d, +h, +min, +sec);
  if (
    local.getFullYear() !== +y ||
    local.getMonth() !== +m - 1 ||
    local.getDate() !== +d ||
    +h > 23 ||
    +min > 59 ||
    +sec > 59
  )
    return null;
  if (typeof offset === "string" && /^[+-](0\d|1[0-4]):[0-5]\d$/.test(offset)) {
    const result = Date.parse(`${y}-${m}-${d}T${h}:${min}:${sec}${offset}`);
    return Number.isFinite(result) ? result : null;
  }
  return local.getTime();
}
export function getMediaMetadata(
  asset: Pick<ImagePickerAsset, "uri" | "exif">,
): MediaMetadata {
  const captured = metadata.get(asset.uri);
  if (captured) return captured;
  const exif = asset.exif;
  const capturedAt = parseExifDate(
    exif?.DateTimeOriginal,
    exif?.OffsetTimeOriginal,
  );
  return { capturedAt, timeSource: capturedAt === null ? "unknown" : "exif" };
}
