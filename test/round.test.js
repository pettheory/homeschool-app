import { describe, it, expect } from 'vitest';
import '../src/screens/round.jsx';

describe('leaving a round', () => {
  const run = (won, how) => {
    const log = [], hud = { stars: 3, onExit: () => log.push('left'), onSwitch: () => log.push('switched') };
    const h = window.counted(hud, won, () => log.push('counted'));
    h[how]();
    expect(h.stars).toBe(3);
    return log;
  };
  it('counts an answer that was right, even if Next was never pressed', () => {
    expect(run(true, 'onExit')).toEqual(['counted', 'left']);
    expect(run(true, 'onSwitch')).toEqual(['counted', 'switched']);
  });
  it('counts nothing when the question isn’t finished', () => { expect(run(false, 'onExit')).toEqual(['left']); });
});
