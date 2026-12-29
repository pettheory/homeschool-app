# School books: practise the words a student's own book is on

- **Slug:** school-books
- **Status:** building   <!-- draft → ready → building → done -->
- **Owner:** dnichol

## Outcome
A student's rounds bring in the words their school book is teaching now, so practice here goes with the
lessons there. Without a list of books, nothing changes and nothing about it is shown.

## The list stays at home
Books belong to their publishers and this repo is public, so **no book's list is ever in it**: not in the
code, the tests, a commit or a PR. A home keeps its own in `.data/books/books.txt` (gitignored, and backed
up through `service.json`). `GET /api/books` hands it to the page. Tests use made-up books.

What it looks like is at the top of `src/lib/books.js`. A book has parts (a unit, or a run of lessons), and
a part can name the Word Lab lessons that go with it. Write the sentences and clues yourself; don't copy
the book's. A word Word Lab has already needs only its name, and keeps its own sentence and clue.

A line that can't be used is skipped, with a warning in the browser's console, and the rest still works.

## How it's used
- **Choosing:** "School book" on a student's page (Edit), one part of one book, or none. It's saved as
  `settings.book`, such as `blue:2`. A new student gets a guess from their age: the last book that isn't too
  old for them, from its start. A guess is only that, so a grown-up can always change it, and it only
  follows the age until a level or a book is picked by hand.
- **Rounds:** words due for review still come first, up to 60% of a round. Then the book's new words, in the
  book's order, then the theme's, then the level's. Once every word in the part has been tried, rounds go
  back to the level's words until a grown-up picks the next part.
- **Reading and spelling** both use it. Math doesn't.
- **Lessons:** one that goes with the part is suggested until it's been taken. One their spelling needs
  comes first.
- **Progress** shows how many of the part's words are learned and started.
- **Bolt's voice** has the lines ready for the parts students are on, not for every book.
- Grading is the same as for any other word.

## Adding a book
1. Write its words in `books.txt`. Mark a word that sounds like another (“write”) with `say`.
2. Listen to every sound and clue in the local voice. “gen” comes out as “jen”; write `gen=ghen`.
3. Never reorder or remove a part a student is on: their setting is its place in the book.

## Open
- Lessons for more of the rules books teach, such as CK or K, TCH or CH, and dropping the E.
- Moving on to the next part by itself.
- Words that need a capital, such as days and months.
- Matching the math games to a math book.
