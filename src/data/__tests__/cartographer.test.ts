import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { ANIMALS, FOLLOW_LINK, GALLERY, toFollowHref } from '../cartographer';

describe('toFollowHref', () => {
  it('gives no link while the setting is empty', () => {
    expect(toFollowHref('')).toBeNull();
  });

  it('gives the address of an https link', () => {
    expect(toFollowHref('https://example.com/game')).toBe('https://example.com/game');
  });

  it('refuses anything that is not an https address', () => {
    expect(toFollowHref('http://example.com')).toBeNull();
    expect(toFollowHref('javascript:alert(1)')).toBeNull();
    expect(toFollowHref('example.com')).toBeNull();
  });

  it('accepts the present setting, or finds it empty', () => {
    expect(FOLLOW_LINK === '' || toFollowHref(FOLLOW_LINK) !== null).toBe(true);
  });
});

describe('pictures', () => {
  it('has a file for every animal and gallery picture', () => {
    const missing = [...ANIMALS, ...GALLERY].filter((p) => !existsSync(`public/cartographer/img/${p.file}.webp`));
    expect(missing).toEqual([]);
  });
});
