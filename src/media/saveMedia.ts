import { File, FileMode, Paths } from "expo-file-system";
import { Asset, requestPermissionsAsync } from "expo-media-library";
import { Platform } from "react-native";
import {
  detectMediaFormat,
  MAX_IMAGE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from "./galleryPolicy";

export type SaveRequest =
  | { source: "local"; uri: string }
  | { source: "album"; url: string; type: "image" | "video" };

export type SaveResult =
  | "saved"
  | "permissionDenied"
  | "serverFailed"
  | "downloadFailed"
  | "invalidFile"
  | "saveFailed"
  | "busy";

let saving = false;

async function canSave() {
  // Expo의 Android 11 이상 저장 경로는 MediaStore에 직접 추가한다.
  if (Platform.OS === "android" && Platform.Version >= 30) return true;
  return (await requestPermissionsAsync(true)).granted;
}

// 서버에서 내려주는 앨범 파일은 JPG 또는 MP4다. 서명 URL의 확장자는 신뢰하지 않는다.
async function saveAlbumFile({
  url,
  type,
}: Extract<SaveRequest, { source: "album" }>): Promise<SaveResult> {
  let address: URL;
  try {
    address = new URL(url);
  } catch {
    return "invalidFile";
  }
  if (
    address.protocol !== "https:" ||
    !address.hostname ||
    address.username ||
    address.password
  )
    return "invalidFile";
  const video = type === "video";
  const maxSize = video ? MAX_VIDEO_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;
  const extension = video ? "mp4" : "jpg";
  const file = new File(Paths.cache, `cookii-${Date.now()}.${extension}`);
  const controller = new AbortController();
  try {
    try {
      await File.downloadFileAsync(url, file, {
        signal: controller.signal,
        onProgress: ({ bytesWritten, totalBytes }) => {
          if (Math.max(bytesWritten, totalBytes) > maxSize) controller.abort();
        },
      });
    } catch (error) {
      if (controller.signal.aborted) return "invalidFile";
      // Expo FileSystem은 Android와 iOS에서 HTTP 상태 코드 앞의 구분자가 다르다.
      return error instanceof Error &&
        /response has status:? [45]\d{2}/i.test(error.message)
        ? "serverFailed"
        : "downloadFailed";
    }
    if (file.size <= 0 || file.size > maxSize) return "invalidFile";
    const handle = file.open(FileMode.ReadOnly);
    try {
      if (
        detectMediaFormat(handle.readBytesSync(Math.min(file.size, 128))) !==
        extension
      )
        return "invalidFile";
    } finally {
      handle.close();
    }
    await Asset.create(file.uri);
    return "saved";
  } finally {
    // 다운로드가 중단된 경우에도 이번 요청에서 만든 캐시만 정리한다.
    try {
      if (file.exists) file.delete();
    } catch {
      if (__DEV__) console.warn("기기 저장용 임시 파일을 정리하지 못했어요.");
    }
  }
}

export async function saveMedia(request: SaveRequest): Promise<SaveResult> {
  if (saving) return "busy";
  saving = true;
  try {
    if (!(await canSave())) return "permissionDenied";
    if (request.source === "album") return await saveAlbumFile(request);
    // 촬영·갤러리에서 받은 원본은 다른 작업에서도 쓰므로 삭제하지 않는다.
    if (!request.uri.startsWith("file://")) return "invalidFile";
    const file = new File(request.uri);
    if (!file.exists || !file.size) return "invalidFile";
    await Asset.create(file.uri);
    return "saved";
  } catch {
    return "saveFailed";
  } finally {
    saving = false;
  }
}
