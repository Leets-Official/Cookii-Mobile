import { VIDEO_DATE_REGEX, TIMEZONE_OFFSET_REGEX } from "../constants/regex";
import { atoms, readAt, type Atom, type MovieReader } from "./movieAtoms";
import { parseExifDate } from "../utils/date";

function ascii(file: MovieReader, start: number, end: number) {
  if (end <= start || end - start > 128) return "";
  const data = readAt(file, start, end - start);
  return String.fromCharCode(
    ...new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
  );
}

// QuickTime의 keys 순서(1부터 시작)가 ilst 항목의 번호다.
function creationDate(file: MovieReader, meta: Atom) {
  const fields = atoms(file, meta.start, meta.end);
  const keys = fields.find((a) => a.type === "keys");
  const list = fields.find((a) => a.type === "ilst");
  if (!keys || !list) return null;
  const index = atoms(file, keys.start + 8, keys.end).findIndex(
    (key) =>
      key.type === "mdta" &&
      ascii(file, key.start, key.end) === "com.apple.quicktime.creationdate",
  );
  if (index < 0) return null;
  const entry = atoms(file, list.start, list.end).find(
    (a) => a.type === String.fromCharCode(0, 0, 0, index + 1),
  );
  if (!entry) return null;
  const data = atoms(file, entry.start, entry.end).find(
    (a) => a.type === "data",
  );
  if (!data) return null;
  const value = ascii(file, data.start + 8, data.end).trim();
  const match = VIDEO_DATE_REGEX.exec(value);
  if (!match) return null;
  const [, year, month, day, time, zone] = match;
  const offset =
    zone === "Z"
      ? "+00:00"
      : zone?.length === 5
        ? zone.slice(0, 3) + ":" + zone.slice(3)
        : zone;
  if (offset && !TIMEZONE_OFFSET_REGEX.test(offset)) return null;
  return parseExifDate([year, month, day].join(":") + " " + time, offset);
}

export function readVideoDate(file: MovieReader, size: number): number | null {
  try {
    const movie = atoms(file, 0, size).find((a) => a.type === "moov");
    if (!movie) return null;
    const fields = atoms(file, movie.start, movie.end);
    const user = fields.find((a) => a.type === "udta");
    const meta =
      fields.find((a) => a.type === "meta") ??
      (user &&
        atoms(file, user.start, user.end).find((a) => a.type === "meta"));
    if (!meta) return null;
    // ISO 형식의 meta에는 QuickTime과 달리 버전 및 플래그 4바이트가 있다.
    return (
      creationDate(file, meta) ??
      creationDate(file, { ...meta, start: meta.start + 4 })
    );
  } catch {
    // 시각 정보가 손상된 경우에도 영상 선택은 허용한다.
    return null;
  }
}
