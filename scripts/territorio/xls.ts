/**
 * Minimal, dependency-free reader for legacy Excel 97-2003 (.xls, BIFF8) workbooks.
 *
 * It exists so the data pipeline does not depend on a spreadsheet library (the npm build of
 * SheetJS is unmaintained and has open advisories). It supports exactly what the official
 * SUBDERE CUT workbook uses: a Compound File container, the shared string table (SST,
 * including strings split across CONTINUE records) and LABELSST / LABEL / NUMBER / RK /
 * MULRK cells. Anything else is ignored.
 */

export type Cell = string | number;
export type Sheet = Cell[][];

const ENDOFCHAIN = 0xfffffffe;
const FREESECT = 0xffffffff;

function readCompoundStream(buf: Uint8Array, wanted: readonly string[]): Uint8Array {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const signature = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  if (!signature.every((b, i) => buf[i] === b)) throw new Error('Not a Compound File (.xls)');
  const sectorSize = 1 << dv.getUint16(0x1e, true);
  const miniSectorSize = 1 << dv.getUint16(0x20, true);
  const firstDirSector = dv.getUint32(0x30, true);
  const miniCutoff = dv.getUint32(0x38, true);
  const firstMiniFat = dv.getUint32(0x3c, true);
  let difatSector = dv.getUint32(0x44, true);
  const sectorOffset = (s: number) => (s + 1) * sectorSize;

  const fatSectors: number[] = [];
  for (let i = 0; i < 109; i++) {
    const s = dv.getUint32(0x4c + i * 4, true);
    if (s !== FREESECT) fatSectors.push(s);
  }
  while (difatSector !== ENDOFCHAIN && difatSector !== FREESECT) {
    const off = sectorOffset(difatSector);
    const per = sectorSize / 4 - 1;
    for (let i = 0; i < per; i++) {
      const s = dv.getUint32(off + i * 4, true);
      if (s !== FREESECT) fatSectors.push(s);
    }
    difatSector = dv.getUint32(off + per * 4, true);
  }
  const fat: number[] = [];
  for (const s of fatSectors) {
    const off = sectorOffset(s);
    for (let i = 0; i < sectorSize / 4; i++) fat.push(dv.getUint32(off + i * 4, true));
  }
  const chain = (start: number, table: readonly number[]): number[] => {
    const out: number[] = [];
    for (let s = start; s !== ENDOFCHAIN && s !== FREESECT; s = table[s] ?? ENDOFCHAIN) {
      if (out.length > table.length) throw new Error('Corrupt FAT chain');
      out.push(s);
    }
    return out;
  };
  const readChain = (start: number): Uint8Array => {
    const sectors = chain(start, fat);
    const out = new Uint8Array(sectors.length * sectorSize);
    sectors.forEach((s, i) => {
      out.set(buf.subarray(sectorOffset(s), sectorOffset(s) + sectorSize), i * sectorSize);
    });
    return out;
  };

  const dir = readChain(firstDirSector);
  const ddv = new DataView(dir.buffer);
  interface Entry {
    name: string;
    type: number;
    start: number;
    size: number;
  }
  const entries: Entry[] = [];
  for (let off = 0; off + 128 <= dir.length; off += 128) {
    const nameLen = ddv.getUint16(off + 0x40, true);
    let name = '';
    for (let i = 0; i < Math.max(0, nameLen / 2 - 1); i++)
      name += String.fromCharCode(ddv.getUint16(off + i * 2, true));
    entries.push({
      name,
      type: dir[off + 0x42] ?? 0,
      start: ddv.getUint32(off + 0x74, true),
      size: ddv.getUint32(off + 0x78, true),
    });
  }
  const root = entries[0];
  const entry = entries.find((e) => e.type === 2 && wanted.includes(e.name));
  if (root === undefined || entry === undefined)
    throw new Error(`Stream ${wanted.join('/')} not found`);

  if (entry.size >= miniCutoff) return readChain(entry.start).subarray(0, entry.size);

  const miniStream = readChain(root.start);
  const miniFatBytes = readChain(firstMiniFat);
  const mdv = new DataView(miniFatBytes.buffer);
  const miniFat: number[] = [];
  for (let i = 0; i < miniFatBytes.length / 4; i++) miniFat.push(mdv.getUint32(i * 4, true));
  const sectors = chain(entry.start, miniFat);
  const out = new Uint8Array(sectors.length * miniSectorSize);
  sectors.forEach((s, i) => {
    out.set(miniStream.subarray(s * miniSectorSize, (s + 1) * miniSectorSize), i * miniSectorSize);
  });
  return out.subarray(0, entry.size);
}

interface BiffRecord {
  type: number;
  data: Uint8Array;
}

function* records(stream: Uint8Array): Generator<BiffRecord> {
  const dv = new DataView(stream.buffer, stream.byteOffset, stream.byteLength);
  let off = 0;
  while (off + 4 <= stream.length) {
    const type = dv.getUint16(off, true);
    const len = dv.getUint16(off + 2, true);
    yield { type, data: stream.subarray(off + 4, off + 4 + len) };
    off += 4 + len;
  }
}

/** Reads the SST, whose strings may continue across CONTINUE records. */
function parseSst(parts: readonly Uint8Array[]): string[] {
  let p = 0;
  let pos = 8; // skip cstTotal, cstUnique
  let part = parts[0] ?? new Uint8Array();
  const ensure = () => {
    while (pos >= part.length && p + 1 < parts.length) {
      part = parts[++p] ?? new Uint8Array();
      pos = 0;
    }
  };
  const u8 = () => {
    ensure();
    return part[pos++] ?? 0;
  };
  const u16 = () => u8() | (u8() << 8);
  const u32 = () => (u16() | (u16() << 16)) >>> 0;
  const skip = (n: number) => {
    for (let i = 0; i < n; i++) u8();
  };
  const out: string[] = [];
  const total = (() => {
    const d = parts[0];
    return d === undefined ? 0 : new DataView(d.buffer, d.byteOffset).getUint32(4, true);
  })();
  for (let k = 0; k < total; k++) {
    const cch = u16();
    let flags = u8();
    const runs = flags & 0x08 ? u16() : 0;
    const ext = flags & 0x04 ? u32() : 0;
    let s = '';
    for (let i = 0; i < cch; i++) {
      if (pos >= part.length && p + 1 < parts.length) {
        // A string split across CONTINUE: the new record starts with a fresh flags byte.
        part = parts[++p] ?? new Uint8Array();
        pos = 0;
        flags = u8();
      }
      s += String.fromCharCode(flags & 0x01 ? u16() : u8());
    }
    skip(runs * 4 + ext);
    out.push(s);
  }
  return out;
}

function rkValue(rk: number): number {
  let v: number;
  if (rk & 0x02) v = rk >> 2;
  else {
    const b = new DataView(new ArrayBuffer(8));
    b.setUint32(4, rk & 0xfffffffc, true);
    v = b.getFloat64(0, true);
  }
  return rk & 0x01 ? v / 100 : v;
}

/** Parses every worksheet of a BIFF8 .xls file into a dense matrix of cells. */
export function readXls(buf: Uint8Array): Sheet[] {
  const stream = readCompoundStream(buf, ['Workbook', 'Book']);
  const sheets: Sheet[] = [];
  let sst: string[] = [];
  let sstParts: Uint8Array[] | undefined;
  let current: Sheet | undefined;
  let depth = 0;
  const set = (r: number, c: number, v: Cell) => {
    if (current === undefined) return;
    const row = (current[r] ??= []);
    row[c] = v;
  };
  for (const { type, data } of records(stream)) {
    const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
    if (sstParts !== undefined) {
      if (type === 0x003c) {
        sstParts.push(data);
        continue;
      }
      sst = parseSst(sstParts);
      sstParts = undefined;
    }
    switch (type) {
      case 0x0809: // BOF
        depth++;
        if (dv.getUint16(2, true) === 0x0010) {
          current = [];
          sheets.push(current);
        }
        break;
      case 0x000a: // EOF
        depth--;
        if (depth <= 0) current = undefined;
        break;
      case 0x00fc: // SST
        sstParts = [data];
        break;
      case 0x00fd: // LABELSST
        set(dv.getUint16(0, true), dv.getUint16(2, true), sst[dv.getUint32(6, true)] ?? '');
        break;
      case 0x0203: // NUMBER
        set(dv.getUint16(0, true), dv.getUint16(2, true), dv.getFloat64(6, true));
        break;
      case 0x027e: // RK
        set(dv.getUint16(0, true), dv.getUint16(2, true), rkValue(dv.getUint32(6, true)));
        break;
      case 0x00bd: {
        // MULRK
        const row = dv.getUint16(0, true);
        const first = dv.getUint16(2, true);
        const count = (data.length - 6) / 6;
        for (let i = 0; i < count; i++)
          set(row, first + i, rkValue(dv.getUint32(4 + i * 6 + 2, true)));
        break;
      }
      default:
        break;
    }
  }
  // Rows and cells are sparse arrays at runtime (holes for empty cells); densify them.
  return sheets.map((rows) =>
    Array.from(rows as (Cell[] | undefined)[], (r) =>
      Array.from((r ?? []) as (Cell | undefined)[], (c) => c ?? ''),
    ),
  );
}
