import { strings } from "../strings";
import { File, FileMode } from "expo-file-system";
import { validateGallery } from "./galleryPolicy";
import * as Picker from "expo-image-picker";

import type { MediaAction, MediaResult } from "./types";

export function readSelection(result: Picker.ImagePickerResult): MediaResult {
  if (result.canceled) return { status: "cancelled" };
  const asset = result.assets[0];
  try {
    const file = new File(asset.uri);
    const size = file.size;
    const handle = file.open(FileMode.ReadOnly);
    try {
      // 큰 영상도 파일 전체를 읽지 않고 앞쪽 128바이트까지만 검사한다.
      return validateGallery(
        asset,
        size,
        handle.readBytesSync(Math.min(size, 128)),
      );
    } finally {
      handle.close();
    }
  } catch {
    return {
      status: "error",
      code: "INVALID_FILE",
      message: strings.common.invalidFile,
    };
  }
}

export async function selectMedia(action: MediaAction): Promise<MediaResult> {
  try {
    if (action === "gallery") {
      return readSelection(
        await Picker.launchImageLibraryAsync({
          mediaTypes: ["images", "videos"],
          // 사진을 선택한 시각 대신 실제 촬영 시각을 표시하기 위해 요청한다.
          exif: true,
          quality: 1,
          preferredAssetRepresentationMode:
            Picker.UIImagePickerPreferredAssetRepresentationMode.Current,
          videoExportPreset: Picker.VideoExportPreset.Passthrough,
        }),
      );
    }
    return { status: "error", message: strings.media.openCamera };
  } catch {
    return {
      status: "error",
      message: strings.media.pickerFailed,
      showSettings: true,
    };
  }
}
