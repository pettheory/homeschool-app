import { describe, it, expect } from 'vitest';
import { exact, plain, say, toIPA, toKokoro } from '../src/lib/exact-sounds.js';

const A = '<say as="eɪ">A</say>';
describe('letters named in a line', () => {
  it.each([
    ['A I, or A Y?', `${A} I, or ${A} Y?`],
    ['So it’s A Y.', `So it’s ${A} Y.`],
    ['Before A, O or U, it’s C.', `Before ${A}, O or U, it’s C.`],
    ['A-Y in the first part.', `${A} Y in the first part.`],
    ['The end is T-I-O-N.', 'The end is T I O N.'],
    ['Bell has two L’s.', 'Bell has two <say as="ɛlz">L’s</say>.'],
    ['Two S’s.', 'Two <say as="ɛsɪz">S’s</say>.'],
    ['It rhymes with no.', 'It rhymes with <say as="noʊ">no</say>.'],
    ['“tele” means far away.', '<say as="tɛlə">tele</say> means far away.'],
  ])('%s', (line, marked) => { expect(exact(line)).toBe(marked); });
  it('leave the word "a", and everything else, alone', () => {
    for (const line of ['A few words do.', 'Yes! A bat.', 'train. <break time="0.6s" /> A snail carries its home.', 'I heard “cat”.', 'It’s a dog.', 'There’s no beat.', 'We sat. A dog ran.']) expect(exact(line)).toBe(line);
  });
  it('marking a line twice changes nothing', () => { const once = exact('The A says its name. Two L’s.'); expect(exact(once)).toBe(once); });
});

describe('exact sounds', () => {
  it('are written the way each voice takes them', () => {
    const line = `${say('stay')}... ${say('shun')}.`;
    expect(toKokoro(line)).toBe('[stay](/stˈA/)... [shun](/ʃˈʌn/).');
    expect(toIPA(line)).toBe('/ˈsteɪ/... /ˈʃʌn/.');
    expect(plain(line)).toBe('stay... shun.');
    expect(toKokoro(exact('It’s A. Two W’s.'))).toBe('It’s [ay](/ˈA/). Two [ws](/dˈʌbəljuz/).');
  });
  it('a part nobody has listed is read as it is written', () => { expect(say('bloop')).toBe('bloop'); });
});
