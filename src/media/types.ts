import type { ImagePickerAsset } from "expo-image-picker";
export type GalleryAsset = ImagePickerAsset & {
  videoCapturedAt?: number | null;
};
export type GalleryRequest = {
  galleryLimit: number;
  dailyLimit: number;
  onViewAlbum: () => void;
};
export type GalleryIssue = "VIDEO_TOO_LONG" | "INVALID_FILE" | "LIMIT_REACHED";
export type MediaAction = "photo" | "video" | GalleryRequest;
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
  | { status: "selected"; assets: GalleryAsset[]; issues: GalleryIssue[] }
  | { status: "cancelled" }
  | {
      status: "error";
      message: string;
      showSettings?: boolean;
      issues?: GalleryIssue[];
    };
