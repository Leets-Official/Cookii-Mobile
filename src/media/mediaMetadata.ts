import type { RecordNotification } from "../records/recordPolicy";

export type MediaMetadata = {
  capturedAt: number | null;
  timeSource: "camera";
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
export function getMediaMetadata({ uri }: { uri: string }) {
  return metadata.get(uri) ?? { capturedAt: null };
}

export function forgetCapture(uri: string) {
  metadata.delete(uri);
}
