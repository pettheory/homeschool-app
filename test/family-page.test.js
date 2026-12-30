import { describe, it, expect, vi, afterEach } from 'vitest';
import { familyPage } from '../src/lib/family.js';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); Object.defineProperty(document, 'referrer', { value: '', configurable: true }); });
const cameFrom = (url) => Object.defineProperty(document, 'referrer', { value: url, configurable: true });

describe('opened from a child’s page in FamilyOS', () => {
  it('is known by its address', () => {
    expect(familyPage({ pathname: '/', search: '' })).toBeNull();
    expect(familyPage({ pathname: '/learn/nobody/', search: '' })).toBeNull();
    expect(familyPage({ pathname: '/learn/P2/', search: '' })).toMatchObject({ id: 'P2', back: '/kid/P2' });
    expect(familyPage({ pathname: '/learn/P2/', search: '?token=a%26b&x=1' }).back).toBe('/kid/P2?token=a%26b');
  });
  it('goes back over its own pages to the one that opened it, and there directly if that fails', () => {
    vi.useFakeTimers(); cameFrom('http://hub/kid/P2');
    const go = vi.fn(), assign = vi.fn();
    vi.stubGlobal('window', { location: { assign }, history: { go, state: { wordLab: 2 } }, addEventListener: () => {} });
    familyPage({ pathname: '/learn/P2/', search: '' }).leave();
    window.history.state = { wordLab: 1 }; // a card was just closing
    vi.advanceTimersByTime(200);
    expect([go.mock.calls, assign.mock.calls]).toEqual([[[-2]], []]);
    vi.advanceTimersByTime(1000);
    expect(assign).toHaveBeenCalledWith('/kid/P2');
  });
  it('goes to the child’s page when something else opened it', () => {
    cameFrom('http://hub/dashboard'); const go = vi.fn(), assign = vi.fn();
    vi.stubGlobal('window', { location: { assign }, history: { go, state: null }, addEventListener: () => {} });
    familyPage({ pathname: '/learn/P2/', search: '' }).leave();
    expect([go.mock.calls, assign.mock.calls]).toEqual([[], [['/kid/P2']]]);
  });
});
