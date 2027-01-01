import { readVideoDate } from "./videoDate";
import { strings } from "../strings";
import { File, FileMode } from "expo-file-system";
import { validateGallery } from "./galleryPolicy";
import * as Picker from "expo-image-picker";

import type { GalleryAsset, GalleryIssue, MediaResult } from "./types";

function readAsset(asset: Picker.ImagePickerAsset) {
  try {
    const file = new File(asset.uri);
    const size = file.size;
    const handle = file.open(FileMode.ReadOnly);
    try {
      // 큰 영상도 파일 전체를 읽지 않고 먼저 앞쪽 128바이트를 검사한다.
      const checked = validateGallery(
        asset,
        size,
        handle.readBytesSync(Math.min(size, 128)),
        handle,
      );
      if (checked.status === "success" && asset.type === "video") {
        return {
          ...checked,
          asset: {
            ...checked.asset,
            videoCapturedAt: readVideoDate(handle, size),
          },
        };
      }
      return checked;
    } finally {
      handle.close();
    }
  } catch {
    return {
      status: "error",
      code: "INVALID_FILE",
      message: strings.common.invalidFile,
    } as const;
  }
}

function limitReached(): MediaResult {
  return {
    status: "error",
    message: strings.media.limitExceeded,
    issues: ["LIMIT_REACHED"],
  };
}

export function readSelection(
  result: Picker.ImagePickerResult,
  remaining: number,
): MediaResult {
  if (result.canceled || !result.assets.length) return { status: "cancelled" };
  if (remaining === 0) return limitReached();
  // 기기에서 선택 개수를 제한하지 못한 경우에도 남은 개수를 다시 확인한다.
  if (!Number.isSafeInteger(remaining) || result.assets.length > remaining)
    return { status: "error", message: strings.media.limitExceeded };
  const assets: GalleryAsset[] = [];
  // 같은 오류는 한 번만 안내하고, 나머지 파일은 선택 순서대로 유지한다.
  const rejected = new Map<GalleryIssue, string>();
  for (const asset of result.assets) {
    const checked = readAsset(asset);
    if (checked.status === "error") rejected.set(checked.code, checked.message);
    else assets.push(checked.asset);
  }
  const issues = Array.from(rejected.keys());
  if (!assets.length)
    return {
      status: "error",
      message: Array.from(rejected.values()).join("\n"),
      issues,
    };
  return { status: "selected", assets, issues };
}

export async function selectGallery(remaining: number): Promise<MediaResult> {
  // selectionLimit이 0이면 무제한 선택이 되므로 갤러리를 열지 않는다.
  if (remaining === 0) return limitReached();
  if (!Number.isSafeInteger(remaining) || remaining < 0)
    return { status: "error", message: strings.media.limitExceeded };
  try {
    const result = await Picker.launchImageLibraryAsync({
      allowsMultipleSelection: remaining > 1,
      selectionLimit: remaining,
      mediaTypes: ["images", "videos"],
      // 사진을 선택한 시각 대신 실제 촬영 시각을 표시하기 위해 요청한다.
      exif: true,
      quality: 1,
      preferredAssetRepresentationMode:
        Picker.UIImagePickerPreferredAssetRepresentationMode.Current,
      videoExportPreset: Picker.VideoExportPreset.Passthrough,
    });
    return readSelection(result, remaining);
  } catch {
    return {
      status: "error",
      message: strings.media.pickerFailed,
      showSettings: true,
    };
  }
}

// Android가 사진 선택 중 Activity를 재생성하면 원래 호출의 Promise로 결과가 오지 않는다.
export async function recoverGallery(
  remaining: number,
): Promise<MediaResult | null> {
  try {
    const pending = await Picker.getPendingResultAsync();
    if (!pending) return null;
    if ("code" in pending)
      return { status: "error", message: strings.media.pickerFailed };
    return readSelection(pending, remaining);
  } catch {
    return { status: "error", message: strings.media.pickerFailed };
  }
}
