/**
 * How the map of the game is discovered, without any drawing. Same rules as in the game: walking draws the ground
 * around you, a named place or a good walk draws the rest of its region, and the sea is drawn from its own beach.
 * All positions are in pixels of the painted sheet.
 */
export type Point = [number, number];

export interface MapSheet {
  columns: number;
  rows: number;
  /** Side of a cell of the grid. */
  cell: number;
  /** Pixels in a metre. */
  metre: number;
  walkedShare: number;
  start: Point;
  regions: { name: string; fromStart: boolean; marks: [x: number, y: number, reach: number][] }[];
  signs: { kind: string; name: string; at: Point; label: Point }[];
  streams: { name: string; line: Point[] }[];
  waters: { name: string; at: Point }[];
  /** One character for each cell: "1" where you can walk. */
  play: string;
  /** One character for each cell: the region, or "." for none. */
  region: string;
  /** For each cell of the sea, the cell of the beach that draws it. */
  shore: [sea: number, beach: number][];
}

const SIGHT_METRES = 120;
const NONE = -1;

export class Discovery {
  readonly walked: Uint8Array;
  readonly complete: Set<number>;
  private readonly region: Int8Array;
  private readonly shore: Int32Array;
  private readonly ground: number[];
  private readonly walkedGround: number[];

  constructor(readonly sheet: MapSheet) {
    const count = sheet.columns * sheet.rows;
    this.walked = new Uint8Array(count);
    this.region = Int8Array.from(sheet.region, (c) => (c === '.' ? NONE : Number(c)));
    this.shore = new Int32Array(count).fill(NONE);
    for (const [sea, beach] of sheet.shore) this.shore[sea] = beach;
    this.ground = sheet.regions.map(() => 0);
    this.walkedGround = sheet.regions.map(() => 0);
    for (let i = 0; i < count; i++) if (sheet.play[i] === '1' && this.region[i] !== NONE) this.ground[this.region[i]]++;
    this.complete = new Set(sheet.regions.flatMap((r, i) => (r.fromStart ? [i] : [])));
  }

  cellAt([x, y]: Point): number {
    const { columns, rows, cell } = this.sheet;
    const column = Math.min(columns - 1, Math.max(0, Math.floor(x / cell)));
    return Math.min(rows - 1, Math.max(0, Math.floor(y / cell))) * columns + column;
  }

  regionOf(cell: number): number {
    return this.region[cell];
  }

  /** Drawn by walking: the cell itself, or the beach of this piece of sea. */
  isWalked(cell: number): boolean {
    return this.walked[cell] === 1 || (this.shore[cell] !== NONE && this.walked[this.shore[cell]] === 1);
  }

  isDrawn(point: Point): boolean {
    const cell = this.cellAt(point);
    return this.complete.has(this.region[cell]) || this.isWalked(cell);
  }

  get isAllDrawn(): boolean {
    return this.complete.size === this.sheet.regions.length;
  }

  /** Stand here: draws the ground around, and returns the region this completes, or null. */
  visit([x, y]: Point): number | null {
    this.drawAround(x, y);
    const here = this.region[this.cellAt([x, y])];
    if (here === NONE || this.complete.has(here)) return null;
    const isAtPlace = this.sheet.regions[here].marks.some(([mx, my, reach]) => Math.hypot(mx - x, my - y) <= reach);
    if (!isAtPlace && this.walkedGround[here] < this.sheet.walkedShare * this.ground[here]) return null;
    this.complete.add(here);
    return here;
  }

  private drawAround(x: number, y: number): void {
    const { columns, rows, cell, metre, play } = this.sheet;
    const reach = (SIGHT_METRES * metre) / cell;
    const [cx, cy] = [x / cell, y / cell];
    for (let row = Math.max(0, Math.floor(cy - reach)); row < Math.min(rows, cy + reach + 1); row++) {
      for (let column = Math.max(0, Math.floor(cx - reach)); column < Math.min(columns, cx + reach + 1); column++) {
        const i = row * columns + column;
        if (this.walked[i] || Math.hypot(column + 0.5 - cx, row + 0.5 - cy) > reach) continue;
        this.walked[i] = 1;
        if (play[i] === '1' && this.region[i] !== NONE) this.walkedGround[this.region[i]]++;
      }
    }
  }

  /** The way on foot to the walkable ground nearest to a point. */
  route(from: Point, to: Point): Point[] {
    const { columns, rows, cell, play } = this.sheet;
    const start = this.nearestGround(from);
    const end = this.nearestGround(to);
    const before = new Int32Array(columns * rows).fill(NONE);
    const distance = new Float32Array(columns * rows).fill(Infinity);
    const open: number[][] = [[start]]; // open[d]: cells about d / 2 cells away
    distance[start] = 0;
    for (let d = 0; d < open.length && before[end] === NONE && start !== end; d++) {
      for (const i of open[d] ?? []) {
        if (Math.floor(distance[i] * 2) < d) continue;
        for (const [step, length] of this.neighbours(i)) {
          const next = distance[i] + length;
          if (play[step] !== '1' || next >= distance[step] - 1e-4) continue;
          distance[step] = next;
          before[step] = i;
          (open[Math.floor(next * 2)] ??= []).push(step);
        }
      }
    }
    const way: Point[] = [];
    for (let i = end; i !== start && i !== NONE; i = before[i]) {
      way.unshift([((i % columns) + 0.5) * cell, (Math.floor(i / columns) + 0.5) * cell]);
    }
    return before[end] === NONE ? [] : way;
  }

  private neighbours(i: number): [cell: number, length: number][] {
    const { columns, rows } = this.sheet;
    const [column, row] = [i % columns, Math.floor(i / columns)];
    const found: [number, number][] = [];
    for (let v = -1; v <= 1; v++) {
      for (let u = -1; u <= 1; u++) {
        const isInside = column + u >= 0 && column + u < columns && row + v >= 0 && row + v < rows;
        if ((u || v) && isInside) found.push([i + v * columns + u, Math.hypot(u, v)]);
      }
    }
    return found;
  }

  private nearestGround([x, y]: Point): number {
    const { columns, cell, play } = this.sheet;
    let best = NONE;
    let least = Infinity;
    for (let i = 0; i < play.length; i++) {
      if (play[i] !== '1') continue;
      const away = Math.hypot(((i % columns) + 0.5) * cell - x, (Math.floor(i / columns) + 0.5) * cell - y);
      if (away < least) [best, least] = [i, away];
    }
    return best;
  }
}
