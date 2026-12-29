/* main.jsx — entry point.
   The validated prototype loads plain-JS logic + JSX components that attach to
   `window` (window.PHON, window.CK, window.Bolt, window.SetupScreen, …). We
   preserve that exact pattern: each module below runs for its side-effects and
   populates those globals, in the same order the prototype's <script> tags did.
   App reads them at render time, after every import has executed. */

// 1 · tolerance engine + content + engine profiles (plain JS, load first)
import './lib/phonetics.js';
import './lib/words.js';
import './lib/word-sounds.js'; // how each word sounds, for the reading clues
import './lib/books.js'; // the words in the family's own school books
import './lib/lessons.js'; // short spelling lessons, and their exercises
import './lib/math.js'; // the math games' questions, checks and listening
import './lib/word-art.js'; // comic drawings for some of the words
import './lib/voice.js'; // Bolt's voice: Gemini, or this computer's
import './lib/judge.js'; // reading evaluation: real OpenAI/Gemini judge (with PHON fallback)
import './lib/eval-policy.js'; // per-mode AI policy: AI may grade reading only, never spelling
import './lib/capture.js'; // session capture & replay helpers (window.Capture)
import './lib/students.js'; // student profiles: review schedule, round building, progress
import './lib/play-time.js'; // how long a student practised
import './lib/family.js'; // opened from a child's page in FamilyOS?
import './lib/themes.js'; // how a player's pages look
import './lib/lines.js'; // what Bolt says most, made ahead of time
import './lib/ears.js'; // the page's own microphone, so no letter is lost
import './lib/home-ears.js'; // spelling heard by the home computer
import './lib/remote.js'; // playing with a TV remote, and the Back button
import './lib/records.js'; // the record of each day: time, words, progress
import './lib/letter-bank.js'; // letter blocks + source-aware spelling verdicts
import './lib/page-tools.js'; // what Bolt can do on each page
import './lib/live.js'; // live conversation (OpenAI or Gemini), guest rounds only
import './lib/say.js'; // the one way the page speaks

// 2 · comic kit + screens (attach components to window)
import './screens/comic-kit.jsx';
import './screens/live-panel.jsx';
import './screens/profile.jsx';
import './screens/party.jsx';
import './screens/round.jsx';
import './screens/lesson.jsx';
import './screens/sort.jsx';
import './screens/spelling.jsx';
import './screens/reading.jsx';
import './screens/math-kit.jsx';
import './screens/math-tray.jsx';
import './screens/math-frog.jsx';
import './screens/math-shop.jsx';
import './screens/finish.jsx';
import './screens/students.jsx';
import './screens/play.jsx';
import './screens/star-shop.jsx';
import './screens/records.jsx';
import './screens/hello.jsx';
import './screens/setup.jsx';
import './screens/cards.jsx';
import './screens/costs.jsx';
import './screens/voice-lab.jsx';

// 3 · app shell
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
const makeAhead = () => window.VoiceEngine.makeAhead(window.commonLines());
setTimeout(makeAhead, 4000); // after the first page has what it needs
setInterval(makeAhead, 15 * 60_000); // in case the server restarted or gave up; lines already made are skipped
