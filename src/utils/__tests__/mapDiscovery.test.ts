import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { Discovery, type MapSheet, type Point } from '../mapDiscovery';

const sheet: MapSheet = JSON.parse(readFileSync('public/cartographer/map-grand-port.json', 'utf-8'));
const regionNamed = (name: string) => sheet.regions.findIndex((r) => r.name === name);
const placeIn = (name: string): Point => {
  const [x, y] = sheet.regions[regionNamed(name)].marks[0];
  return [x, y];
};
const middle = (i: number): Point => [((i % sheet.columns) + 0.5) * sheet.cell, (Math.floor(i / sheet.columns) + 0.5) * sheet.cell];

describe('discovering the map', () => {
  let map: Discovery;
  beforeEach(() => {
    map = new Discovery(sheet);
  });

  it('begins with the camp only', () => {
    expect([...map.complete]).toEqual([regionNamed('The Beach Camp')]);
    expect(map.isDrawn(sheet.start)).toBe(true);
    expect(map.isDrawn(placeIn('Lion Mountain'))).toBe(false);
  });

  it('draws the whole region at a named place, and only that one', () => {
    for (const [i, region] of sheet.regions.entries()) {
      if (region.fromStart) continue;
      const fresh = new Discovery(sheet);
      expect(fresh.visit(placeIn(region.name))).toBe(i);
      expect(fresh.complete.size).toBe(2);
    }
  });

  it('completes a region once', () => {
    const top = placeIn('Lion Mountain');
    map.visit(top);
    expect(map.visit(top)).toBeNull();
  });

  it('draws all the sea from a walk along the beach', () => {
    for (const beach of new Set(sheet.shore.map(([, b]) => b))) map.visit(middle(beach));
    expect(sheet.shore.filter(([sea]) => !map.isDrawn(middle(sea)))).toEqual([]);
  });

  it('draws no sea from the top of the mountain', () => {
    const before = sheet.shore.filter(([sea]) => map.isDrawn(middle(sea))).length;
    map.visit(placeIn('Lion Mountain'));
    expect(sheet.shore.filter(([sea]) => map.isDrawn(middle(sea))).length).toBe(before);
  });

  it('completes a region by walking enough of it, away from its places', () => {
    const forest = regionNamed('The Ebony Forest');
    const away = [...sheet.play].flatMap((p, i) => {
      const [x, y] = middle(i);
      const isNear = sheet.regions[forest].marks.some(([mx, my, r]) => Math.hypot(mx - x, my - y) <= r);
      return p === '1' && map.regionOf(i) === forest && !isNear ? [i] : [];
    });
    expect(map.visit(middle(away[0]))).toBeNull();
    for (const i of away) map.visit(middle(i));
    expect(map.complete.has(forest)).toBe(true);
  });

  it('finds a way on foot from the camp to every region', () => {
    for (const region of sheet.regions.filter((r) => !r.fromStart)) {
      const way = map.route(sheet.start, placeIn(region.name));
      expect(way.length, region.name).toBeGreaterThan(3);
      expect(way.every((p) => sheet.play[map.cellAt(p)] === '1')).toBe(true);
      const walker = new Discovery(sheet);
      for (const p of way) walker.visit(p);
      expect(walker.complete.has(regionNamed(region.name)), `${region.name} is drawn on arrival`).toBe(true);
    }
  });

  it('goes to the nearest ground when a point at sea is asked for', () => {
    const way = map.route(sheet.start, [1590, 890]);
    expect(sheet.play[map.cellAt(way[way.length - 1] ?? sheet.start)]).toBe('1');
  });

  it('gives no way to where you already are, and stays on the sheet', () => {
    expect(map.route(sheet.start, sheet.start)).toEqual([]);
    expect(map.cellAt([-50, -50])).toBe(0);
    expect(map.cellAt([9999, 9999])).toBe(sheet.columns * sheet.rows - 1);
  });

  it('is all drawn after every region', () => {
    for (const region of sheet.regions) map.visit(placeIn(region.name));
    expect(map.isAllDrawn).toBe(true);
  });
});

describe('the map file', () => {
  it('keeps the surprises of the game out', () => {
    const names = sheet.signs.map((s) => s.name).join();
    expect(names).not.toMatch(/Cave|Mouth|Cold Camp|Inland/);
  });
});
