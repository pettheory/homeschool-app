# Themes, and a celebration for every right answer

- **Slug:** themes
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Outcome
A right answer gets a little celebration. The pages have a theme that changes every week, such as
princesses, and a student can pick a favorite instead.

## The celebration (`src/screens/party.jsx`)
- Shapes fly out of the picture and a visitor from the theme turns up in the row underneath, which is
  empty once an answer is right. Reading, spelling, the exercises and all three math games have it.
- Three visitors a theme, in turn. Never by luck, and the same whether it took one try or five.
- Nothing happens for a mistake, and nothing is taken away.
- It's over in about 3 seconds, before Next goes on by itself, and it can't be pressed, so it never
  holds anyone up. No sound: Bolt is talking.
- It only moves and fades things, which a TV can do smoothly. With reduced motion the visitor is just there.
- The end of a round has a bigger one, if anything was right.

## Themes (`src/lib/themes.js`)
Comic (the plain look), Princess, Space and Ocean. Each has colours, visitors, shapes and words.
- **Weekly** is the usual choice: a new one every Monday, in that order. A student picks another with the
  Theme button on their own page. It's saved as `settings.theme`. Guests choose one with the round.
- Grown-ups' pages have no theme.
- **Words:** when it's time for a new word, the theme's come first. Reviews still come before new words, and
  a student only gets words from their own level.
- The color of a mistake and of an open mic never changes.

## Adding a theme
1. Add it to `THEMES`. Never reuse or remove an id: students have it saved.
2. Three visitors, each with a drawing in `src/lib/word-art.js`.
3. Words at levels 2 to 5 at least, each with a line in `words.js` and `word-sounds.js`.
`test/themes.test.js` checks all of that, and that writing can be read on the colours.

## Open
- Word lists from a curriculum, by week. Those would come before a theme’s words.
- Not seen on the TV yet: is it smooth, and is it still fun after a hundred words?
