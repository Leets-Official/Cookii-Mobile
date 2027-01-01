import { parseExifDate } from "../utils/date";
import type { RecordNotification } from "../records/recordPolicy";
import type { GalleryAsset } from "./types";

export type MediaMetadata = {
  capturedAt: number | null;
  timeSource: "camera" | "exif" | "video" | "unknown";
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

export function getMediaMetadata(
  asset: Pick<GalleryAsset, "uri" | "exif" | "type" | "videoCapturedAt">,
): MediaMetadata {
  const captured = metadata.get(asset.uri);
  if (captured) return captured;
  if (asset.type === "video") {
    const capturedAt = asset.videoCapturedAt ?? null;
    return {
      capturedAt,
      timeSource: capturedAt === null ? "unknown" : "video",
    };
  }
  const exif = asset.exif;
  const capturedAt = parseExifDate(
    exif?.DateTimeOriginal,
    exif?.OffsetTimeOriginal,
  );
  return { capturedAt, timeSource: capturedAt === null ? "unknown" : "exif" };
}

// 원본 촬영 시각은 유지하고 앨범과 같은 날짜일 때만 화면에 표시한다.
export function albumCaptureTime(asset: GalleryAsset, albumDay: Date) {
  const { capturedAt } = getMediaMetadata(asset);
  if (capturedAt === null) return null;
  const time = new Date(capturedAt);
  return time.toDateString() === albumDay.toDateString() ? time : null;
}
