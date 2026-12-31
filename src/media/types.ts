export type MediaAction = "photo" | "video";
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
  | { status: "success"; asset: CaptureAsset }
  | { status: "cancelled" }
  | { status: "error"; message: string };
