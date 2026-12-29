/* books.js — the words in the family's own school books (window.BOOKS), so practice here goes with the
   lessons there. The books belong to their publishers and this repo is public, so none of it is here: a
   home keeps its list in .data/books/books.txt, and without one nothing changes.
   See docs/specs/school-books.md.

     # blue | Blue Book | 8             a book: a short id, its name, the age it is for
     ## Part one | double               a part of it, and the Word Lab lessons that go with it
     = {oa} makes the sound in “go”.    the clue for the words that follow
     moat | 🏰 | m-[oa]t | like mow, note | The castle has a moat.
     rabbit                             a word Word Lab has already

   A word: word | picture | parts | sounds | sentence | its own clue | say. Parts, sounds and clues are
   written as in word-sounds.js. “say” is for words that sound like another: Bolt says the sentence too. */
import './words.js';
import { WordSounds } from './word-sounds.js';

export function readBooks(text, WORDS = window.WORDS) {
  const books = [], problems = [];
  let book = null, unit = null, clue = '';
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim(), bits = (from) => line.slice(from).split('|').map((s) => s.trim());
    if (!line) return;
    try {
      if (line.startsWith('## ')) {
        const [name, lessons = ''] = bits(3);
        unit = { name, lessons: lessons.split(' ').filter(Boolean), words: [] }; clue = '';
        book.units.push(unit);
      } else if (line.startsWith('# ')) {
        const [id, name, age] = bits(2);
        if (!/^[a-z][a-z0-9]{0,7}$/.test(id) || !name) throw new Error('a book needs an id and a name');
        book = { id, name, age: Number(age) || null, units: [] }; unit = null; books.push(book);
      } else if (line.startsWith('= ')) clue = line.slice(2).trim();
      else {
        const [word, emoji, parts, sounds, sentence, ...rest] = bits(0);
        // Word Lab's own words keep their own sentences and clues. (Those from a lesson have no clue yet.)
        if (!WordSounds.of(word)) {
          const about = rest.find((r) => r && r !== 'say') || clue, plain = (parts || '').replace(/[[\]]/g, '');
          if (!about || !sounds || plain.replace(/-/g, '') !== word) throw new Error('it needs a clue, its sounds, and parts that spell the word');
          if (!WORDS.find(word)) {
            if (!new RegExp(`\\b${word}\\b`, 'i').test(sentence)) throw new Error('its sentence needs the word in it');
            // “like …” is for words of one beat, where the parts are only its start and its end.
            WORDS.add([word, emoji, sounds.startsWith('like ') ? word : plain, about.replace(/\{(\w+)\}/g, '“$1”'), sentence, rest.includes('say') ? 'say' : ''].join(' | '));
          }
          WordSounds.add(`${word} | ${parts} | ${sounds} | ${about}`);
        }
        const known = WORDS.find(word);
        if (!unit.words.includes(known)) unit.words.push(known);
      }
    } catch (e) { problems.push(`Line ${i + 1} (${line.slice(0, 30)}): ${e.message}`); } // one bad line doesn't cost the rest
  });
  return { books, problems };
}

export function createBooks({ get = () => fetch('api/books').then((r) => (r.ok ? r.text() : '')), WORDS } = {}) {
  let books = [], using = [], loading = null;
  // `ref` is a book and a part of it, as kept in a student's settings: "blue:2".
  const find = (ref) => {
    const [id, n] = String(ref || '').split(':'), book = books.find((b) => b.id === id), unit = book?.units[n - 1];
    return unit ? { ref, book, unit, name: `${book.name}, ${unit.name.toLowerCase()}`, words: unit.words, lessons: unit.lessons } : null;
  };
  return {
    load: () => (loading ||= get().then((text) => {
      const read = readBooks(text, WORDS); books = read.books.sort((x, y) => (x.age || 99) - (y.age || 99)); // in any order in the file
      if (read.problems.length) console.warn(`School books:\n${read.problems.join('\n')}`);
    }).catch(() => { loading = null; })), // practice goes on without them
    get all() { return books; },
    find,
    words: (ref) => find(ref)?.words || [],
    // A starting guess, which a grown-up can change: the last book for their age or younger.
    guess(age) {
      const b = books.filter((x) => x.age && x.age <= age).sort((x, y) => y.age - x.age)[0];
      return b ? `${b.id}:1` : '';
    },
    // Whose words Bolt should have ready.
    use(refs) { using = refs; },
    get inUse() { return [...new Set(using.flatMap((r) => find(r)?.words || []))]; },
  };
}

if (typeof window !== 'undefined') window.BOOKS = createBooks();
