import type { ImagePickerAsset } from "expo-image-picker";
export type MediaAction = "photo" | "video" | { galleryLimit: number };
export type CaptureAsset = {
  uri: string;
  width: number;
  height: number;
  type: "image" | "video";
  duration?: number;
  mimeType: "image/jpeg" | "video/mp4";
  fileName: string;
};
export type MediaResult =
  | { status: "success"; asset: ImagePickerAsset }
  | { status: "selected"; assets: ImagePickerAsset[] }
  | { status: "cancelled" }
  | {
      status: "error";
      message: string;
      showSettings?: boolean;
      code?: "VIDEO_TOO_LONG" | "INVALID_FILE";
    };
