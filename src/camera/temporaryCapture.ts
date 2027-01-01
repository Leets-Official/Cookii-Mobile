import { File, Paths } from "expo-file-system";
import { forgetCapture } from "../media/mediaMetadata";

// 현재 촬영에서 생성한 캐시 파일만 정리한다.
export function discardCapture(uri: string | null) {
  if (!uri) return;
  forgetCapture(uri);
  try {
    const file = new File(uri);
    const cache = Paths.cache.uri.replace(/\/$/, "") + "/";
    if (file.uri.startsWith(cache) && file.exists) file.delete();
  } catch {
    if (__DEV__) console.warn("임시 촬영 파일을 정리하지 못했어요.");
  }
}
