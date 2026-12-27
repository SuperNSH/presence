import { inflateSync } from "zlib";
import type { App } from "nsh/test";

export const RED = 0;
export const GREEN = 1;
export const WHITE = 250;
export const FULL = 65;

const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 4: 2, 6: 4 };

export async function channel(app: App, png: Uint8Array, id: string, index: number) {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const width = view.getUint32(16);
  const sample = png[24] / 8;
  const step = CHANNELS[png[25]] * sample;
  const scale = width / app.layout("id:root")!.width;
  const frame = app.layout(id)!;
  const x = Math.round((frame.x + frame.width / 2) * scale);
  const y = Math.round((frame.y + frame.height / 2) * scale);
  const parts: Uint8Array[] = [];
  for (let at = 8; at < png.length; at += 12 + view.getUint32(at)) {
    if (String.fromCharCode(...png.subarray(at + 4, at + 8)) !== "IDAT") continue;
    parts.push(png.subarray(at + 8, at + 8 + view.getUint32(at)));
  }
  const joined = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  parts.reduce((at, part) => (joined.set(part, at), at + part.length), 0);
  const raw = new Uint8Array(inflateSync(joined));
  const stride = width * step;
  let above = new Uint8Array(stride);
  for (let row = 0; row <= y; row++) {
    if (row % 24 === 23) await app.wait(0);
    const filter = raw[row * (stride + 1)];
    const line = raw.slice(row * (stride + 1) + 1, (row + 1) * (stride + 1));
    for (let i = 0; i < stride && filter !== 0; i++) {
      const a = i >= step ? line[i - step] : 0;
      const b = above[i];
      const c = i >= step ? above[i - step] : 0;
      const p = a + b - c;
      const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      line[i] += filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : paeth;
    }
    above = line;
  }
  return above[x * step + index * sample];
}

export async function shade(app: App, id: string, index: number) {
  return channel(app, await app.screenshot(), id, index);
}

export const isBetween = (value: number) => value > 75 && value < 245;
