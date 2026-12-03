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
        'data-dp-orientation': 'horizontal',
        'data-dp-scale': '1.35',
        'data-dp-delay': '0.25',
        'data-dp-easing': 'ease-in-out',
      }),
    ).toEqual({ horizontal: true, scale: 1.35, delay: 0.25, easing: 'ease-in-out' });
  });

  describe('data-dp-orientation', () => {
    it.each([
      ['vertical', false],
      ['horizontal', true],
      [' HORIZONTAL ', true],
      ['Horizontal', true],
      ['diagonal', false],
      ['', false],
      ['x', false],
    ])('%j → horizontal=%s', (value, expected) => {
      expect(parse({ 'data-dp-orientation': value }).horizontal).toBe(expected);
    });
  });

  describe('data-dp-scale', () => {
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
      expect(parse({ 'data-dp-scale': value }).scale).toBe(expected);
    });
  });

  describe('data-dp-delay', () => {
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
      expect(parse({ 'data-dp-delay': value }).delay).toBe(expected);
    });
  });

  describe('data-dp-easing', () => {
    it.each(['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'])('accepts %s', (name) => {
      expect(parse({ 'data-dp-easing': name }).easing).toBe(name);
    });

    it.each([
      [' EASE-IN ', 'ease-in'],
      ['Linear', 'linear'],
      ['bounce', DEFAULT_EASING],
      ['cubic-bezier(0,0,1,1)', DEFAULT_EASING],
      ['', DEFAULT_EASING],
    ])('%j → %s', (value, expected) => {
      expect(parse({ 'data-dp-easing': value }).easing).toBe(expected);
    });
  });

  describe('warnings', () => {
    const warnings = (attrs: Record<string, string>): string[] => {
      const messages: string[] = [];
      parseConfig((name) => attrs[name] ?? null, (message) => messages.push(message));
      return messages;
    };

    it('reports nothing for absent or valid attributes', () => {
      expect(warnings({})).toEqual([]);
      expect(
        warnings({
          'data-dp-orientation': ' Vertical ',
          'data-dp-scale': '3',
          'data-dp-delay': '0',
          'data-dp-easing': ' EASE-IN ',
        }),
      ).toEqual([]);
      expect(warnings({ 'data-dp-orientation': 'horizontal', 'data-dp-scale': '1.01', 'data-dp-delay': '2' })).toEqual([]);
    });

    it('names the value, the accepted values and the value used', () => {
      expect(warnings({ 'data-dp-easing': 'mango' })).toEqual([
        'DeadParallax: invalid data-dp-easing="mango" (expected linear | ease | ease-in | ease-out | ease-in-out), using ease-out',
      ]);
      expect(warnings({ 'data-dp-orientation': 'diagonal' })).toEqual([
        'DeadParallax: invalid data-dp-orientation="diagonal" (expected vertical | horizontal), using vertical',
      ]);
      expect(warnings({ 'data-dp-scale': '5' })).toEqual([
        'DeadParallax: invalid data-dp-scale="5" (expected a number > 1 and <= 3), using 3',
      ]);
      expect(warnings({ 'data-dp-delay': '0.2s' })).toEqual([
        'DeadParallax: invalid data-dp-delay="0.2s" (expected seconds from 0 to 2, without unit), using 0',
      ]);
    });

    it.each([
      ['data-dp-orientation', ''],
      ['data-dp-scale', '1'],
      ['data-dp-scale', ''],
      ['data-dp-scale', 'abc'],
      ['data-dp-delay', '-1'],
      ['data-dp-delay', '10'],
      ['data-dp-delay', '150ms'],
      ['data-dp-easing', 'cubic-bezier(0,0,1,1)'],
    ])('reports %s=%j', (name, value) => {
      expect(warnings({ [name]: value })).toHaveLength(1);
    });

    it('reports each invalid attribute separately', () => {
      expect(warnings({ 'data-dp-scale': 'big', 'data-dp-easing': 'bounce' })).toHaveLength(2);
    });
  });
});
