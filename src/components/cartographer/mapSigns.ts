/** The signs of the map, drawn as in the game: one simple shape for each kind, light on a dark edge. */
type Line = number[]; // x, y, x, y …

const LIGHT = '#fbeecb';
const DARK = '#2a1c10';
const HALO = '#1c1009d9';

const trace = (c: CanvasRenderingContext2D, line: Line) => {
  for (let i = 0; i < line.length; i += 2) c.lineTo(line[i], line[i + 1]);
};

function shape(c: CanvasRenderingContext2D, colour: string, outline: () => void) {
  c.beginPath();
  outline();
  for (const [style, width] of [[HALO, 7], [DARK, 4.4]] as const) {
    c.strokeStyle = style;
    c.lineWidth = width;
    c.stroke();
  }
  c.fillStyle = colour;
  c.fill();
  c.strokeStyle = LIGHT;
  c.lineWidth = 1.8;
  c.stroke();
}

const closed = (c: CanvasRenderingContext2D, line: Line) => () => { trace(c, line); c.closePath(); };

const SIGNS: Record<string, (c: CanvasRenderingContext2D) => void> = {
  camp(c) {
    shape(c, '#b5562c', closed(c, [-15, 11, 0, -13, 15, 11]));
    c.fillStyle = '#2a1508';
    c.beginPath();
    trace(c, [-5, 11, 0, -1, 5, 11]);
    c.fill();
  },
  peak(c) {
    shape(c, '#a3713f', closed(c, [-17, 11, -6, -6, -1, -1, 5, -14, 17, 11]));
    c.strokeStyle = '#4a2c14';
    for (const line of [[5, -14, 3, -4, 7, 2, 4, 11], [-6, -6, -7, 2, -4, 11]]) {
      c.beginPath();
      trace(c, line);
      c.stroke();
    }
  },
  lookout(c) {
    shape(c, '#8f7a5e', () => c.rect(-9, 4, 18, 8));
    shape(c, '#a08a6b', () => c.rect(-6, -4, 12, 8));
    shape(c, '#b39c7b', () => c.rect(-3.5, -12, 7, 8));
  },
  fall(c) {
    for (const [style, width] of [[HALO, 9], [DARK, 6], ['#bfe6ee', 2.8]] as const) {
      c.strokeStyle = style;
      c.lineWidth = width;
      c.beginPath();
      for (const x of [-7, 0, 7]) { c.moveTo(x, -13 + Math.abs(x) / 3); c.lineTo(x, 4); }
      c.moveTo(-12, 11);
      c.quadraticCurveTo(-6, 5, 0, 11);
      c.quadraticCurveTo(6, 5, 12, 11);
      c.stroke();
    }
  },
  pool(c) {
    shape(c, '#5aa3b5', () => {
      c.moveTo(-15, 1);
      c.quadraticCurveTo(-10, -9, 0, -6);
      c.quadraticCurveTo(13, -10, 15, 1);
      c.quadraticCurveTo(10, 10, 0, 8);
      c.quadraticCurveTo(-13, 11, -15, 1);
      c.closePath();
    });
  },
  tree(c) {
    shape(c, '#5b3a20', () => c.rect(-2.5, 2, 5, 11));
    shape(c, '#4f7a37', () => {
      for (const [x, y] of [[-6, -3], [6, -3], [0, -9]]) { c.moveTo(x + 7, y); c.arc(x, y, 7, 0, Math.PI * 2); }
    });
  },
  nest(c) {
    shape(c, '#fff7e0', () => c.ellipse(0, -3, 6, 8.5, 0, 0, Math.PI * 2));
    shape(c, '#8c5f30', () => {
      c.moveTo(-15, 0);
      c.quadraticCurveTo(0, 8, 15, 0);
      c.quadraticCurveTo(11, 13, 0, 13);
      c.quadraticCurveTo(-11, 13, -15, 0);
      c.closePath();
    });
  },
};

function star(c: CanvasRenderingContext2D) {
  const line = Array.from({ length: 10 }, (_, i) => {
    const [turn, out] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? 6 : 15];
    return [out * Math.cos(turn), out * Math.sin(turn)];
  }).flat();
  shape(c, '#e0a52c', closed(c, line));
}

export function drawSign(c: CanvasRenderingContext2D, kind: string, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.scale(1.24, 1.24);
  c.lineJoin = c.lineCap = 'round';
  (SIGNS[kind] ?? star)(c);
  c.restore();
}

/** The visitor: a red pointer, turned the way you walk. */
export function drawWalker(c: CanvasRenderingContext2D, x: number, y: number, turn: number) {
  c.save();
  c.translate(x, y);
  c.rotate(turn + Math.PI / 2);
  c.scale(1.2, 1.2);
  c.lineJoin = 'round';
  c.beginPath();
  closed(c, [0, -17, 12, 13, 0, 6, -12, 13])();
  c.strokeStyle = '#fff';
  c.lineWidth = 7;
  c.stroke();
  c.fillStyle = '#d8321e';
  c.fill();
  c.strokeStyle = '#5d120a';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}
