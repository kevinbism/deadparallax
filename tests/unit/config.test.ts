import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DELAY,
  DEFAULT_EASING,
  DEFAULT_SCALE,
  MAX_DELAY,
  MAX_SCALE,
  parseConfig,
} from '../../src/engine/config.ts';

const parse = (attrs: Record<string, string>) => parseConfig((name) => attrs[name] ?? null);

describe('parseConfig', () => {
  it('uses defaults when no attribute is present', () => {
    expect(parse({})).toEqual({
      horizontal: false,
      scale: DEFAULT_SCALE,
      delay: DEFAULT_DELAY,
      easing: DEFAULT_EASING,
    });
    expect(DEFAULT_SCALE).toBe(1.4);
    expect(DEFAULT_DELAY).toBe(0);
    expect(DEFAULT_EASING).toBe('ease-out');
  });

  it('reads every valid attribute', () => {
    expect(
      parse({
        'data-orientation': 'horizontal',
        'data-scale': '1.35',
        'data-delay': '0.25',
        'data-easing': 'ease-in-out',
      }),
    ).toEqual({ horizontal: true, scale: 1.35, delay: 0.25, easing: 'ease-in-out' });
  });

  describe('data-orientation', () => {
    it.each([
      ['vertical', false],
      ['horizontal', true],
      [' HORIZONTAL ', true],
      ['Horizontal', true],
      ['diagonal', false],
      ['', false],
      ['x', false],
    ])('%j → horizontal=%s', (value, expected) => {
      expect(parse({ 'data-orientation': value }).horizontal).toBe(expected);
    });
  });

  describe('data-scale', () => {
    it.each([
      ['1.5', 1.5],
      [' 2 ', 2],
      ['1.01', 1.01],
      ['3', 3],
      ['1e0', DEFAULT_SCALE],
      ['5', MAX_SCALE],
      ['Infinity', DEFAULT_SCALE],
      ['1', DEFAULT_SCALE],
      ['0.8', DEFAULT_SCALE],
      ['-2', DEFAULT_SCALE],
      ['0', DEFAULT_SCALE],
      ['', DEFAULT_SCALE],
      ['   ', DEFAULT_SCALE],
      ['abc', DEFAULT_SCALE],
      ['1.2x', DEFAULT_SCALE],
      ['NaN', DEFAULT_SCALE],
    ])('%j → %s', (value, expected) => {
      expect(parse({ 'data-scale': value }).scale).toBe(expected);
    });
  });

  describe('data-delay', () => {
    it.each([
      ['0', 0],
      ['0.15', 0.15],
      ['1', 1],
      [' .5 ', 0.5],
      ['2', MAX_DELAY],
      ['10', MAX_DELAY],
      ['-1', 0],
      ['', 0],
      ['0.2s', 0],
      ['150ms', 0],
      ['fast', 0],
      ['Infinity', 0],
    ])('%j → %s', (value, expected) => {
      expect(parse({ 'data-delay': value }).delay).toBe(expected);
    });
  });

  describe('data-easing', () => {
    it.each(['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'])('accepts %s', (name) => {
      expect(parse({ 'data-easing': name }).easing).toBe(name);
    });

    it.each([
      [' EASE-IN ', 'ease-in'],
      ['Linear', 'linear'],
      ['bounce', DEFAULT_EASING],
      ['cubic-bezier(0,0,1,1)', DEFAULT_EASING],
      ['', DEFAULT_EASING],
    ])('%j → %s', (value, expected) => {
      expect(parse({ 'data-easing': value }).easing).toBe(expected);
    });
  });
});
