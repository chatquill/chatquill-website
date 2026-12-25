import type { Discovery, Point } from '../../utils/mapDiscovery';
import { drawSign, drawWalker } from './mapSigns';

const FACE = "'IM Fell English', Georgia, serif";
/** On a small screen the sheet keeps this scale, so names stay readable, and the view follows the walker. */
const LEAST_SCALE = 0.62;
const BLOT_WIDTH = 70; // soft edge of a region while it spreads

export interface Scene {
  map: Discovery;
  me: Point;
  turn: number;
  /** For each region completed: where from, and how far the ink has spread, in pixels. */
  ink: Map<number, { from: Point; reach: number }>;
}

/** Draws the sheet: bare paper (the page behind it), with the painting where it is discovered. */
export class MapView {
  private readonly context: CanvasRenderingContext2D;
  private readonly mask: HTMLCanvasElement;
  private readonly layer: HTMLCanvasElement;
  private readonly size: Point;
  private scale = 1;
  private corner: Point = [0, 0];

  constructor(private readonly canvas: HTMLCanvasElement, private readonly painting: HTMLImageElement, columns: number, rows: number) {
    this.context = context(canvas);
    this.mask = blank(columns, rows);
    this.layer = blank(painting.naturalWidth, painting.naturalHeight);
    this.size = [painting.naturalWidth, painting.naturalHeight];
  }

  /** A point of the page, in pixels of the sheet. */
  toSheet(clientX: number, clientY: number): Point {
    const box = this.canvas.getBoundingClientRect();
    return [(clientX - box.left) / this.scale + this.corner[0], (clientY - box.top) / this.scale + this.corner[1]];
  }

  fit() {
    const { clientWidth, clientHeight } = this.canvas;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(clientWidth * sharp);
    this.canvas.height = Math.round(clientHeight * sharp);
    this.scale = Math.max(clientWidth / this.size[0], clientHeight / this.size[1], LEAST_SCALE);
  }

  /** Paints what is discovered into the layer. Only needed when that has changed. */
  reveal({ map, ink }: Scene) {
    const { columns, rows, cell } = map.sheet;
    let shown = new Float32Array(columns * rows);
    for (let i = 0; i < shown.length; i++) {
      const blot = ink.get(map.regionOf(i));
      if (map.isWalked(i)) shown[i] = 1;
      else if (blot) {
        const away = Math.hypot((i % columns) * cell - blot.from[0], Math.floor(i / columns) * cell - blot.from[1]);
        shown[i] = Math.max(0, Math.min(1, (blot.reach - away) / BLOT_WIDTH));
      }
    }
    shown = soften(soften(shown, columns, rows), columns, rows);
    const c = context(this.mask);
    const pixels = c.createImageData(columns, rows);
    shown.forEach((v, i) => { pixels.data[i * 4 + 3] = 255 * v; });
    c.putImageData(pixels, 0, 0);

    const l = context(this.layer);
    l.globalCompositeOperation = 'copy';
    l.drawImage(this.painting, 0, 0);
    l.globalCompositeOperation = 'destination-in';
    l.imageSmoothingQuality = 'high';
    l.drawImage(this.mask, 0, 0, columns * cell, rows * cell);
  }

  draw({ map, me, turn }: Scene) {
    const c = this.context;
    const { clientWidth, clientHeight } = this.canvas;
    this.corner = [follow(me[0], clientWidth / this.scale, this.size[0]), follow(me[1], clientHeight / this.scale, this.size[1])];
    const zoom = (this.canvas.width / clientWidth) * this.scale;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(zoom, 0, 0, zoom, -this.corner[0] * zoom, -this.corner[1] * zoom);
    c.drawImage(this.layer, 0, 0);

    for (const { name, line } of map.sheet.streams) this.alongStream(name, line.filter((p) => map.isDrawn(p)));
    for (const { name, at } of map.sheet.waters) if (map.isDrawn(at)) this.word(name, at, 46, '#d9f1f2', '#123a4d');
    const signs = map.sheet.signs.filter((s) => map.isDrawn(s.at));
    for (const { kind, name, at, label } of signs) {
      const isMountain = kind === 'peak';
      this.word(name, [at[0] + label[0], at[1] + label[1]], isMountain ? 42 : 30, isMountain ? '#ffd98a' : '#fdeec4', '#1c1009');
    }
    for (const { kind, at } of signs) drawSign(c, kind, at[0], at[1]);
    drawWalker(c, me[0], me[1], turn);
  }

  private word(text: string, [x, y]: Point, size: number, colour: string, edge: string) {
    const c = this.context;
    c.font = `${size}px ${FACE}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = Math.max(5, size * 0.2);
    c.strokeStyle = edge;
    c.strokeText(text, x, y);
    c.fillStyle = colour;
    c.fillText(text, x, y);
  }

  /** Writes a river's name on the straightest part of its drawn course that has room for it. */
  private alongStream(name: string, line: Point[]) {
    const c = this.context;
    c.font = `italic 27px ${FACE}`;
    const room = c.measureText(name).width;
    let best: { from: Point; to: Point; bend: number } | null = null;
    for (let i = 0; i < line.length; i++) {
      let course = 0;
      for (let j = i + 1; j < line.length; j++) {
        course += Math.hypot(line[j][0] - line[j - 1][0], line[j][1] - line[j - 1][1]);
        if (course < room) continue;
        const bend = course - Math.hypot(line[j][0] - line[i][0], line[j][1] - line[i][1]);
        if (!best || bend < best.bend) best = { from: line[i], to: line[j], bend };
        break;
      }
    }
    if (!best) return;
    const [from, to] = best.from[0] < best.to[0] ? [best.from, best.to] : [best.to, best.from];
    c.save();
    c.translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
    c.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.lineWidth = 5.5;
    c.strokeStyle = '#0f3444';
    c.strokeText(name, 0, -16);
    c.fillStyle = '#d9f1f2';
    c.fillText(name, 0, -16);
    c.restore();
  }
}

/** Where the view begins so that `at` lies in its middle, without leaving the sheet. */
function follow(at: number, view: number, whole: number): number {
  return Math.max(0, Math.min(whole - view, at - view / 2));
}

function blank(width: number, height: number): HTMLCanvasElement {
  return Object.assign(document.createElement('canvas'), { width, height });
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const found = canvas.getContext('2d');
  if (!found) throw new Error('This browser cannot draw on a canvas');
  return found;
}

function soften(from: Float32Array, columns: number, rows: number): Float32Array<ArrayBuffer> {
  return Float32Array.from(from, (_, i) => {
    const [column, row] = [i % columns, Math.floor(i / columns)];
    let [sum, count] = [0, 0];
    for (let y = Math.max(0, row - 1); y <= Math.min(rows - 1, row + 1); y++) {
      for (let x = Math.max(0, column - 1); x <= Math.min(columns - 1, column + 1); x++) {
        sum += from[y * columns + x];
        count++;
      }
    }
    return sum / count;
  });
}
