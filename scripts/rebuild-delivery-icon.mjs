// Rebuild the delivery-truck sprite symbol with a tight viewBox so the icon
// doesn't carry wide internal margins (which made it look detached from the
// neighboring buttons).
//
// The sprite stores the SVG inside a double-quoted JS string, so each `"`
// appears as `\"` (backslash quote) on disk. Newlines appear as the two-char
// sequence `\r\n` (literal backslash-r backslash-n).
import fs from "node:fs";

const SPRITE = "F:/Programing/projects/shahre-sakhtemani-frontend/components/atoms/icons/svg-sprite.content.ts";
const SRC = "C:/Users/Mojtaba/Desktop/delivery_icon.svg";

const svg = fs.readFileSync(SRC, "utf-8");
const paths = [...svg.matchAll(/<path d="([^"]*)"/g)].map((m) => m[1]);

function walk(d) {
  const pts = [];
  let cur = [0, 0];
  let start = [0, 0];
  for (const m of d.matchAll(/([MmLlCcZz])\s*([^MmLlCcZz]*)/g)) {
    const cmd = m[1];
    const body = m[2];
    if (cmd === "Z" || cmd === "z") {
      cur = [...start];
      continue;
    }
    const vals = (body.match(/-?\d+\.?\d*/g) || []).map(Number);
    if (vals.length === 0) continue;
    if (cmd === "M" || cmd === "m") {
      cur = cmd === "M" ? [vals[0], vals[1]] : [cur[0] + vals[0], cur[1] + vals[1]];
      start = [...cur];
      pts.push([...cur]);
      for (let k = 2; k + 1 < vals.length; k += 2) {
        cur = cmd === "M" ? [vals[k], vals[k + 1]] : [cur[0] + vals[k], cur[1] + vals[k + 1]];
        pts.push([...cur]);
      }
    } else if (cmd === "L" || cmd === "l") {
      for (let k = 0; k + 1 < vals.length; k += 2) {
        cur = cmd === "L" ? [vals[k], vals[k + 1]] : [cur[0] + vals[k], cur[1] + vals[k + 1]];
        pts.push([...cur]);
      }
    } else if (cmd === "C" || cmd === "c") {
      for (let k = 0; k + 5 < vals.length; k += 6) {
        if (cmd === "C") {
          pts.push([vals[k], vals[k + 1]], [vals[k + 2], vals[k + 3]]);
          cur = [vals[k + 4], vals[k + 5]];
        } else {
          pts.push([cur[0] + vals[k], cur[1] + vals[k + 1]], [cur[0] + vals[k + 2], cur[1] + vals[k + 3]]);
          cur = [cur[0] + vals[k + 4], cur[1] + vals[k + 5]];
        }
        pts.push([...cur]);
      }
    }
  }
  return pts;
}

const all = [];
for (const p of paths) all.push(...walk(p));

// source: y-up. screen: x' = 0.1x, y' = 848 - 0.1y
const xs = all.map((p) => 0.1 * p[0]);
const ys = all.map((p) => 848 - 0.1 * p[1]);
let minX = Math.min(...xs);
let maxX = Math.max(...xs);
let minY = Math.min(...ys);
let maxY = Math.max(...ys);

const pad = 2;
minX = Math.max(0, minX - pad);
minY = Math.max(0, minY - pad);
maxX += pad;
maxY += pad;
const w = (maxX - minX).toFixed(0);
const h = (maxY - minY).toFixed(0);
console.log(`tight viewBox: ${minX.toFixed(0)} ${minY.toFixed(0)} ${w} ${h} (was 0 0 1247 848)`);
console.log(`points: ${all.length}`);

// Read the sprite file as a latin-1 string so we control escaping exactly.
let data = fs.readFileSync(SPRITE, "latin1");

// Build the escaped form used on disk: `"` -> `\"`, real newline -> `\r\n`.
function escAttr(s) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\r\\n")
    .replace(/\r/g, "");
}

// The path `d` values in the source already contain no quotes; escape only
// backslashes and newlines.
function escPath(d) {
  return d
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\r\\n")
    .replace(/\r/g, "");
}

const symbolLines = [
  `<symbol fill=\\"none\\" id=\\"delivery-truck\\" viewBox=\\"${minX.toFixed(0)} ${minY.toFixed(0)} ${w} ${h}\\"`,
  `            xmlns=\\"http://www.w3.org/2000/svg\\">`,
  `        <g transform=\\"translate(0,848) scale(0.1,-0.1)\\" fill=\\"currentColor\\" stroke=\\"none\\">`,
];
const inner = paths
  .map((p) => `        <path d=\\"${escPath(p)}\\"/>`)
  .join("\\r\\n");
const footer = `        </g>\\r\\n    </symbol>`;

const newBlock = symbolLines.join("\\r\\n") + "\\r\\n" + inner + "\\r\\n" + footer;

// locate the old symbol in the file
const marker = 'id=\\"delivery-truck\\"';
const idx = data.indexOf(marker);
if (idx === -1) throw new Error("delivery-truck symbol not found");
const start = data.lastIndexOf("<symbol", idx);
const symEnd = data.indexOf("</symbol>", idx) + "</symbol>".length;
console.log(`old block: ${symEnd - start} bytes, new block: ${newBlock.length} bytes`);

const out = data.slice(0, start) + newBlock + data.slice(symEnd);
fs.writeFileSync(SPRITE, out, "latin1");
console.log(`sprite: ${data.length} -> ${out.length} bytes`);
