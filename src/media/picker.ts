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
