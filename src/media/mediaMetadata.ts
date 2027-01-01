import { parseExifDate } from "../utils/date";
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
