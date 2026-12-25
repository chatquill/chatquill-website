import { Discovery, type MapSheet, type Point } from '../../utils/mapDiscovery';
import { MapView, type Scene } from './mapView';

const WALK_SPEED = 190; // pixels of the sheet a second: far quicker than in the game
const INK_SPEED = 620;
const KEY_STEP = 48;
const STEPS: Record<string, Point> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

interface Parts {
  canvas: HTMLCanvasElement;
  note: HTMLElement;
  tour: HTMLButtonElement;
  again: HTMLButtonElement;
}

/** Lets the visitor walk over the sheet. Nothing moves until they ask for it. */
export function startWalk({ canvas, note, tour, again }: Parts, sheet: MapSheet, painting: HTMLImageElement) {
  const invitation = note.textContent ?? '';
  const isStill = matchMedia('(prefers-reduced-motion: reduce)');
  const view = new MapView(canvas, painting, sheet.columns, sheet.rows);
  const inkEnd = Math.hypot(painting.naturalWidth, painting.naturalHeight) + 100;
  let scene: Scene;
  let way: Point[] = [];
  let toVisit: Point[] = [];
  let last = 0;
  let isRunning = false;

  function reset() {
    const map = new Discovery(sheet);
    scene = { map, me: sheet.start, turn: 0, ink: new Map([...map.complete].map((i) => [i, { from: sheet.start, reach: inkEnd }])) };
    way = [];
    toVisit = [];
    note.textContent = invitation;
    refresh();
  }

  function refresh() {
    view.reveal(scene);
    view.draw(scene);
  }

  function arrive(point: Point) {
    scene.me = point;
    const found = scene.map.visit(point);
    if (found === null) return;
    scene.ink.set(found, { from: point, reach: isStill.matches ? inkEnd : 0 });
    const { regions } = sheet;
    note.textContent = scene.map.isAllDrawn
      ? 'All of Grand Port is on your map.'
      : `${regions[found].name} is on your map: ${scene.map.complete.size} of ${regions.length} regions.`;
  }

  function step(length: number) {
    let left = length;
    while (left > 0) {
      if (!way.length) {
        const next = toVisit.shift();
        if (!next) return;
        way = scene.map.route(scene.me, next);
        continue;
      }
      const [x, y] = scene.me;
      const [tx, ty] = way[0];
      const far = Math.hypot(tx - x, ty - y);
      if (far > 0) scene.turn = Math.atan2(ty - y, tx - x);
      if (far <= left) way.shift();
      arrive(far <= left ? [tx, ty] : [x + ((tx - x) / far) * left, y + ((ty - y) / far) * left]);
      left -= far;
    }
  }

  function spread(length: number): boolean {
    let isSpreading = false;
    for (const blot of scene.ink.values()) {
      if (blot.reach >= inkEnd) continue;
      blot.reach += length;
      isSpreading = true;
    }
    return isSpreading;
  }

  function frame(now: number) {
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(WALK_SPEED * seconds);
    const isSpreading = spread(INK_SPEED * seconds);
    refresh();
    isRunning = isSpreading || way.length > 0 || toVisit.length > 0;
    if (isRunning) requestAnimationFrame(frame);
  }

  function go() {
    if (isStill.matches) {
      step(Infinity);
      refresh();
    } else if (!isRunning) {
      isRunning = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }

  function walkTo(point: Point) {
    toVisit = [];
    way = scene.map.route(scene.me, point);
    go();
  }

  canvas.addEventListener('click', (event) => walkTo(view.toSheet(event.clientX, event.clientY)));
  canvas.addEventListener('keydown', (event) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    walkTo([scene.me[0] + step[0] * KEY_STEP, scene.me[1] + step[1] * KEY_STEP]);
  });
  again.addEventListener('click', reset);
  tour.addEventListener('click', () => {
    if (scene.map.isAllDrawn) reset();
    way = [];
    toVisit = sheet.regions.flatMap(({ marks }, i) => (scene.map.complete.has(i) ? [] : [[marks[0][0], marks[0][1]] as Point]));
    go();
  });
  new ResizeObserver(() => { view.fit(); view.draw(scene); }).observe(canvas);

  view.fit();
  reset();
}
