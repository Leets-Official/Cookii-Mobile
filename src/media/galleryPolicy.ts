import { strings } from "../strings";
import type { ImagePickerAsset } from "expo-image-picker";

const formats = {
  jpg: ["image/jpeg", "image/jpg"],
  png: ["image/png"],
  heic: ["image/heic", "image/heif"],
  mp4: ["video/mp4"],
  mov: ["video/quicktime", "video/mov"],
};
function detect(bytes: Uint8Array): keyof typeof formats | undefined {
  const tag = (i: number) => String.fromCharCode(...bytes.subarray(i, i + 4));
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v))
    return "png";
  if (tag(4) !== "ftyp") return;
  const brand = tag(8);
  if (brand === "qt  ") return "mov";
  if (/^(mp4[12]|isom|iso[2-9]|avc1|M4V )$/.test(brand)) return "mp4";
  if (/^hei[csx]$/.test(brand)) return "heic";
  if (brand === "mif1") {
    const end = Math.min(
      bytes.length,
      new DataView(bytes.buffer, bytes.byteOffset).getUint32(0),
    );
    for (let i = 16; i + 4 <= end; i += 4)
      if (/^hei[csx]$/.test(tag(i))) return "heic";
  }
}
export function validateGallery(
  asset: ImagePickerAsset,
  size: number,
  bytes: Uint8Array,
) {
  const format = detect(bytes);
  const video = asset.type === "video";
  const ext = asset.fileName?.split(".").pop()?.toLowerCase();
  const mime = asset.mimeType?.toLowerCase();
  const invalid = {
    status: "error",
    code: "INVALID_FILE",
    message: strings.common.invalidFile,
  } as const;
  if (
    !format ||
    (asset.type !== "image" && !video) ||
    video !== (format === "mp4" || format === "mov") ||
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    Math.max(size, asset.fileSize ?? 0) > (video ? 100 : 20) * 1_000_000 ||
    (asset.fileName?.includes(".") &&
      (ext === "jpeg" ? "jpg" : ext) !== format) ||
    (mime &&
      mime !== "application/octet-stream" &&
      !formats[format].includes(mime))
  )
    return invalid;
  if (video) {
    if (
      !asset.duration ||
      !Number.isFinite(asset.duration) ||
      asset.duration < 0
    )
      return invalid;
    if (asset.duration > 30000)
      return {
        status: "error",
        code: "VIDEO_TOO_LONG",
        message: strings.common.tooLong,
      } as const;
  }
  return {
    status: "success",
    asset: {
      ...asset,
      fileSize: size,
      mimeType: formats[format][0],
      fileName: asset.fileName || "record." + format,
    },
  } as const;
}
