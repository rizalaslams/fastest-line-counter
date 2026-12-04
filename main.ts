import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// Fastest Line Counter: read the one case mounted in /input, write three lines
// to /output/<id>.out — line count, distinct count, most repeated line + count.
// Lines are raw byte runs between LF / CRLF breaks; equality and the tie-break
// for the most repeated line are both byte order, so everything below works on
// bytes (a UTF-8 byte comparison, never a decoded JavaScript string one).

const inDir = process.env.MF_INPUT_DIR ?? "/input";
const outDir = process.env.MF_OUTPUT_DIR ?? "/output";

const id = readdirSync(inDir)[0];
const data = readFileSync(`${inDir}/${id}`);

// Open-addressed table over line spans in `data`. Slots hold the two hash
// lanes, the span, and the repeat count; occupancy is count > 0. Grown by
// rehashing the spans (offsets stay valid, so a rehash never re-reads bytes).
let cap = 1 << 13;
let mask = cap - 1;
let slotH1 = new Int32Array(cap);
let slotH2 = new Int32Array(cap);
let slotStart = new Int32Array(cap);
let slotEnd = new Int32Array(cap);
let slotCount = new Int32Array(cap);
let used = 0;

function grow() {
  const ncap = cap * 4;
  const nmask = ncap - 1;
  const nH1 = new Int32Array(ncap);
  const nH2 = new Int32Array(ncap);
  const nS = new Int32Array(ncap);
  const nE = new Int32Array(ncap);
  const nC = new Int32Array(ncap);
  for (let i = 0; i < cap; i++) {
    if (slotCount[i] === 0) continue;
    let j = slotH1[i] & nmask;
    while (nC[j] !== 0) j = (j + 1) & nmask;
    nH1[j] = slotH1[i];
    nH2[j] = slotH2[i];
    nS[j] = slotStart[i];
    nE[j] = slotEnd[i];
    nC[j] = slotCount[i];
  }
  cap = ncap;
  mask = nmask;
  slotH1 = nH1;
  slotH2 = nH2;
  slotStart = nS;
  slotEnd = nE;
  slotCount = nC;
}

function sameBytes(aStart, aEnd, bStart, bEnd) {
  if (aEnd - aStart !== bEnd - bStart) return false;
  const d = data;
  for (let i = 0; i < aEnd - aStart; i++) {
    if (d[aStart + i] !== d[bStart + i]) return false;
  }
  return true;
}

function addLine(start, end) {
  const d = data;
  let h1 = 0x811c9dc5 | 0;
  let h2 = 0x27d4eb2f | 0;
  for (let i = start; i < end; i++) {
    const b = d[i];
    h1 = Math.imul(h1 ^ b, 0x01000193) | 0;
    h2 = Math.imul(h2 ^ b, 0x9e3779b1) | 0;
  }
  let j = h1 & mask;
  for (;;) {
    const c = slotCount[j];
    if (c === 0) {
      slotH1[j] = h1;
      slotH2[j] = h2;
      slotStart[j] = start;
      slotEnd[j] = end;
      slotCount[j] = 1;
      used++;
      if (used * 5 > cap * 3) grow();
      return;
    }
    if (slotH1[j] === h1 && slotH2[j] === h2 && sameBytes(slotStart[j], slotEnd[j], start, end)) {
      slotCount[j] = c + 1;
      return;
    }
    j = (j + 1) & mask;
  }
}

// Byte order: the first differing byte decides, and a line that is a
// beginning of another is the smaller one.
function lessBytes(aStart, aEnd, bStart, bEnd) {
  const alen = aEnd - aStart;
  const blen = bEnd - bStart;
  const m = alen < blen ? alen : blen;
  for (let i = 0; i < m; i++) {
    const x = data[aStart + i];
    const y = data[bStart + i];
    if (x !== y) return x < y;
  }
  return alen < blen;
}

const total = data.length;
let lines = 0;
let pos = 0;
for (;;) {
  const lf = data.indexOf(10, pos);
  if (lf === -1) break;
  let end = lf;
  if (end > pos && data[end - 1] === 13) end--;
  addLine(pos, end);
  lines++;
  pos = lf + 1;
}
if (pos < total) {
  addLine(pos, total);
  lines++;
}

let best = -1;
let bestCount = 0;
for (let i = 0; i < cap; i++) {
  const c = slotCount[i];
  if (c === 0) continue;
  if (
    c > bestCount ||
    (c === bestCount && lessBytes(slotStart[i], slotEnd[i], slotStart[best], slotEnd[best]))
  ) {
    bestCount = c;
    best = i;
  }
}

const bestStart = slotStart[best];
const bestEnd = slotEnd[best];
const bestLen = bestEnd - bestStart;
const s1 = String(lines);
const s2 = String(used);
const s3 = String(bestCount);
const out = Buffer.allocUnsafe(s1.length + 1 + s2.length + 1 + bestLen + 1 + s3.length + 1);
let o = 0;
out.write(s1, o);
o += s1.length;
out[o++] = 10;
out.write(s2, o);
o += s2.length;
out[o++] = 10;
data.copy(out, o, bestStart, bestEnd);
o += bestLen;
out[o++] = 32;
out.write(s3, o);
o += s3.length;
out[o++] = 10;

const outId = id.endsWith(".in") ? id.slice(0, -3) + ".out" : id + ".out";
writeFileSync(`${outDir}/${outId}`, out);
