import { EXIF_DATE_REGEX, TIMEZONE_OFFSET_REGEX } from "../constants/regex";

// 시차 정보가 없는 EXIF 촬영 시각은 기기의 현지 시각으로 해석한다.
export function parseExifDate(value: unknown, offset?: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = EXIF_DATE_REGEX.exec(value.trim());
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1).map(Number);

  // Date가 2월 30일 같은 잘못된 날짜를 자동 보정하므로 원본과 비교한다.
  const local = new Date(year, month - 1, day, hour, minute, second);
  if (
    local.getFullYear() !== year ||
    local.getMonth() !== month - 1 ||
    local.getDate() !== day ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  )
    return null;

  if (typeof offset === "string" && TIMEZONE_OFFSET_REGEX.test(offset)) {
    // ISO 형식에 필요한 앞자리 0을 유지하기 위해 원본 문자열을 사용한다.
    const datePart = match.slice(1, 4).join("-");
    const timePart = match.slice(4).join(":");
    const result = Date.parse(`${datePart}T${timePart}${offset}`);
    return Number.isFinite(result) ? result : null;
  }
  return local.getTime();
}
