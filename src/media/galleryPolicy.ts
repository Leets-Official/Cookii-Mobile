import { isLegacyMov, type MovieReader } from "./movieAtoms";
import { strings } from "../strings";
import type { ImagePickerAsset } from "expo-image-picker";

// 확장자가 바뀐 파일도 구분할 수 있도록 헤더의 시작 바이트를 확인한다.
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

export const MAX_IMAGE_SIZE_BYTES = 20_000_000;
export const MAX_VIDEO_SIZE_BYTES = 100_000_000;
const MAX_VIDEO_DURATION_MS = 30_000;

const formats = {
  jpg: ["image/jpeg", "image/jpg"],
  png: ["image/png"],
  heic: ["image/heic", "image/heif"],
  mp4: ["video/mp4"],
  mov: ["video/quicktime", "video/mov"],
};

export function detectMediaFormat(
  bytes: Uint8Array,
): keyof typeof formats | undefined {
  const startsWith = (signature: readonly number[]) =>
    signature.every((value, index) => bytes[index] === value);

  if (startsWith(JPEG_SIGNATURE)) return "jpg";
  if (startsWith(PNG_SIGNATURE)) return "png";

  // MOV, MP4, HEIC는 ftyp 영역의 형식 식별자로 구분한다.
  const tag = (i: number) => String.fromCharCode(...bytes.subarray(i, i + 4));
  if (tag(4) !== "ftyp") return;
  const brand = tag(8);
  if (brand === "qt  ") return "mov";
  if (/^(mp4[12]|isom|iso[2-9]|avc1|M4V )$/.test(brand)) return "mp4";
  if (/^hei[csx]$/.test(brand)) return "heic";
  // mif1은 여러 형식이 공유하므로 호환 목록에서 HEIC 식별자를 찾는다.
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
  file?: MovieReader,
) {
  let format = detectMediaFormat(bytes);
  const video = asset.type === "video";
  const maxSize = video ? MAX_VIDEO_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;
  const ext = asset.fileName?.split(".").pop()?.toLowerCase();
  const mime = asset.mimeType?.toLowerCase();
  const invalid = {
    status: "error",
    code: "INVALID_FILE",
    message: strings.common.invalidFile,
  } as const;
  // ftyp이 없는 구형 MOV는 파일 정보와 내부 구조를 함께 확인한다.
  if (
    !format &&
    file &&
    video &&
    size > 0 &&
    size <= maxSize &&
    (ext === "mov" || (mime && formats.mov.includes(mime))) &&
    isLegacyMov(file, size)
  ) {
    format = "mov";
  }
  // 헤더로 판별한 형식과 갤러리가 제공한 확장자·MIME 타입이 일치해야 한다.
  if (
    !format ||
    (asset.type !== "image" && !video) ||
    video !== (format === "mp4" || format === "mov") ||
    !Number.isSafeInteger(size) ||
    size <= 0 ||
    Math.max(size, asset.fileSize ?? 0) > maxSize ||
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
    // 30초 초과 영상은 파일 오류와 구분해 별도 안내를 띄운다.
    if (asset.duration > MAX_VIDEO_DURATION_MS)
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
