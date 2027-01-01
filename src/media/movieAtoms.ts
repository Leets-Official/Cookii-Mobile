import type { FileHandle } from "expo-file-system";

export type MovieReader = Pick<FileHandle, "offset" | "readBytesSync">;
export type Atom = { type: string; start: number; end: number };

export function readAt(file: MovieReader, offset: number, length: number) {
  file.offset = offset;
  const bytes = file.readBytesSync(length);
  if (bytes.length !== length) throw new Error("잘린 영상 헤더");
  return new DataView(bytes.buffer, bytes.byteOffset, length);
}

// atom 크기만큼 건너뛰어 대용량 영상 데이터는 메모리에 올리지 않는다.
export function atoms(file: MovieReader, start: number, end: number) {
  const items: Atom[] = [];
  let pos = start;
  while (pos < end) {
    if (end - pos < 8 || items.length >= 128) return [];
    const header = readAt(file, pos, 8);
    const type = String.fromCharCode(
      ...new Uint8Array(header.buffer, header.byteOffset + 4, 4),
    );
    let size = header.getUint32(0);
    const headerSize = size === 1 ? 16 : 8;
    if (size === 1) {
      if (end - pos < 16) return [];
      const extended = readAt(file, pos + 8, 8);
      if (extended.getUint32(0) !== 0) return [];
      size = extended.getUint32(4);
    } else if (size === 0) size = end - pos;
    if (size < headerSize || size > end - pos) return [];
    items.push({ type, start: pos + headerSize, end: pos + size });
    pos += size;
  }
  return items;
}

export function isLegacyMov(file: MovieReader, size: number) {
  const root = atoms(file, 0, size);
  if (
    root.some((a) => a.type === "ftyp") ||
    !root.some((a) => a.type === "mdat" && a.end > a.start)
  )
    return false;
  const movie = root.find((a) => a.type === "moov");
  if (!movie) return false;
  const children = atoms(file, movie.start, movie.end);
  return (
    children.some((a) => a.type === "mvhd" && a.end - a.start >= 100) &&
    children.some((a) => a.type === "trak" && a.end - a.start >= 8)
  );
}
