/* ============================================
   TypeRacer Pro – Main Script
   ============================================ */

// ══════════════════════════════════════════
// THEME TOGGLE (Dark / Light)
// ══════════════════════════════════════════
const $html       = document.documentElement;
const $themeToggle = document.getElementById('theme-toggle');
const $themeIcon   = document.getElementById('theme-icon');

function safeGet(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}

function safeSet(key, value) {
  try { localStorage.setItem(key, value); } catch (_) {}
}

function safeRemove(key) {
  try { localStorage.removeItem(key); } catch (_) {}
}

function loadHistory() {
  const storedHistory = safeGet('typeracer_history');
  if (storedHistory === null) return [];

  try {
    const history = JSON.parse(storedHistory);
    if (!Array.isArray(history)) {
      safeRemove('typeracer_history');
      return [];
    }
    return history.filter(item => item !== null && typeof item === 'object' && !Array.isArray(item));
  } catch (_) {
    safeRemove('typeracer_history');
    return [];
  }
}

// Load saved theme
const savedTheme = safeGet('typeracer_theme') || 'dark';
setTheme(savedTheme);

function setTheme(theme) {
  $html.setAttribute('data-theme', theme);
  $themeIcon.textContent = theme === 'dark' ? '🌙' : '☀️';
  safeSet('typeracer_theme', theme);
}

$themeToggle.addEventListener('click', () => {
  const current = $html.getAttribute('data-theme');
  setTheme(current === 'dark' ? 'light' : 'dark');
});

// ══════════════════════════════════════════
// NAVIGATION / PAGE ROUTING
// ══════════════════════════════════════════
const pages = ['home', 'test', 'race'];

function navigateTo(pageName, updateHash = true) {
  if (!pages.includes(pageName)) return;
  const targetPage = document.getElementById('page-' + pageName);
  if (!targetPage) return;
  const currentPage = document.querySelector('.page.active');
  if (!updateHash && currentPage === targetPage) return;

  // Hide all pages
  pages.forEach(p => {
    const el = document.getElementById('page-' + p);
    if (el) el.classList.remove('active');
  });
  // Show target page
  targetPage.classList.add('active');

  // Update nav link states – desktop
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === pageName);
  });
  // Update nav link states – mobile
  document.querySelectorAll('.mobile-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === pageName);
  });

  if (updateHash && currentPage !== targetPage && window.history && window.history.pushState) {
    const nextHash = pageName === 'home' ? window.location.pathname : '#' + pageName;
    try { window.history.pushState(null, '', nextHash); } catch (_) {}
  }

  // Notify modules (e.g., Bike Race) of active page
  window.dispatchEvent(new CustomEvent('typeracer:pagechange', { detail: { page: pageName } }));

  // If switching to test page, focus the input
  if (pageName === 'test') {
    setTimeout(() => {
      if (!state.isFinished) $input.focus();
    }, 100);
  }

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Close mobile menu
  closeMobileMenu();
}

function bindSpaLink(link) {
  if (!link || !link.dataset.page) return;
  link.addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo(link.dataset.page);
  });
}

// Attach nav link clicks – desktop & mobile
document.querySelectorAll('.nav-link[data-page]').forEach(bindSpaLink);
document.querySelectorAll('.mobile-link[data-page]').forEach(bindSpaLink);
// Logo
bindSpaLink(document.querySelector('.nav-logo'));
// Footer links
document.querySelectorAll('.footer-links a[data-page]').forEach(bindSpaLink);
document.querySelectorAll('.footer-nav-col a[data-page]').forEach(bindSpaLink);
document.querySelectorAll('.footer-bottom-links a[data-page]').forEach(bindSpaLink);
// Buttons with data-page attribute (hero CTAs and spotlight CTA)
document.querySelectorAll('button[data-page]').forEach(el => {
  el.addEventListener('click', () => navigateTo(el.dataset.page));
});

function navigateFromLocation() {
  const hashPage = window.location.hash.replace(/^#/, '');
  const page = hashPage === '' ? 'home' : pages.includes(hashPage) ? hashPage : 'home';
  navigateTo(page, false);
}

window.addEventListener('popstate', navigateFromLocation);
window.addEventListener('hashchange', navigateFromLocation);

// ══════════════════════════════════════════
// HAMBURGER MENU
// ══════════════════════════════════════════
const $hamburger   = document.getElementById('hamburger');
const $mobileMenu  = document.getElementById('mobile-menu');

$hamburger.addEventListener('click', () => {
  const isOpen = $mobileMenu.classList.toggle('open');
  $hamburger.classList.toggle('open', isOpen);
});

function closeMobileMenu() {
  $mobileMenu.classList.remove('open');
  $hamburger.classList.remove('open');
}

// Close mobile menu when clicking outside
document.addEventListener('click', (e) => {
  if (!$hamburger.contains(e.target) && !$mobileMenu.contains(e.target)) {
    closeMobileMenu();
  }
});

// ══════════════════════════════════════════
// TYPING TEST
// ══════════════════════════════════════════

// ── Text Libraries by Difficulty
const textLibraries = {
  easy: [
    "the cat sat on the mat and looked at the big red ball near the door",
    "she ran to the bus stop and got on just in time to see the sun rise",
    "he ate the hot soup and drank cold milk while the dog slept by the fire",
    "the old man sat by the sea and watched the waves roll in all day long",
    "my dog likes to run and play in the yard when the sun is out and warm",
    "it was a good day to walk in the park and feed the ducks by the pond",
    "the kids ate cake and ice cream at the party and had a lot of fun there",
    "she put her coat and bag by the door so she would not be late for work",
    "the big red truck drove past our house and made a very loud noise",
    "he took his dog for a long walk in the park and then came back for lunch",
    "they sat by the fire and told old tales till the stars came out at night",
    "the sun set over the hill and the sky turned pink and gold and red",
    "she made a cup of hot tea and sat down to read her new book by the fire",
    "the boy drew a big blue fish and showed it to all his friends at school",
    "he picked up the box and put it on the high shelf by the back wall",
    "the girl held her red bag and walked fast down the long and busy road",
    "he woke up late and had to run to catch the last bus on the cold wet day",
    "the small bird sat on the top branch and sang a sweet song all morning",
    "she cut the cake and gave a big piece to each of her four happy friends",
    "the wind blew hard and sent all the dry leaves up into the cold dark sky",
    "he fed the dog and filled its bowl with cold clean water from the tap",
    "the boat moved slow on the wide calm lake under the bright warm sun",
    "she drew a red house with a blue roof and a big tree next to the door",
    "the little cat hid under the bed and would not come out for a long time",
    "he put the cold milk and the ripe fruit on the table for his kids to eat",
    "the old clock on the wall made a loud tick every time the hand moved",
    "she sat by the open window and felt the cool soft wind on her warm face",
    "the man drove his old car down the long dirt road to the far blue hills",
    "the dog ran fast to fetch the stick and dropped it at the old mans feet",
    "she tied her long hair back and went out into the bright cool morning air",
    // Extended passages for 5m/10m modes
    "the rain fell soft on the roof while the family sat by the warm fire inside",
    "he picked the ripe fruit from the tall tree and put it in the wide wicker basket",
    "the teacher wrote the long sum on the white board and the kids tried hard to solve it",
    "she found a small key in the old box and used it to open the red door at the end",
    "the clouds moved fast across the wide blue sky and the wind was cold and strong",
    "he put on his coat and hat and walked down the long road to the old stone bridge",
    "the big ship sailed slow past the rocky cliffs and the gulls cried out loud above it",
    "she wrote a long note and left it on the table for her mum to read when she got back",
    "the cat curled up on the warm soft chair and fell fast asleep by the sunny window",
    "he woke to hear the birds sing and the smell of fresh bread drifting up the stairs",
    "the kids ran out to the field and played till the sun dipped behind the far off hills",
    "she kept all her old stamps in a tin box that sat on the shelf above the small desk",
    "the lake was calm and still in the dawn light and a thin mist lay over the far shore",
    "he cut the long grass with the old mower and then raked it into a neat pile by the wall",
    "the train moved through the dark tunnel and came out into a bright open valley of green",
    "she poured the cold milk into the tall glass and drank it down in one long slow gulp",
    "the old dog lay in the sun and watched the kids throw the ball back and forth in the yard",
    "he read the short note twice and then put it back in the old brown envelope with care",
    "the shop was full of bright things and she did not know what to pick from the wide shelf",
    "the small boat rocked on the waves and he held the rope tight to keep it from drifting off",
  ],
  medium: [
    "Programming is the art of telling a computer what to do with precise and logical instructions.",
    "The best way to learn a new skill is to practice it every day with full focus and dedication.",
    "Technology connects people across the world and helps solve problems that once seemed impossible.",
    "Reading books every day expands your vocabulary, sharpens your mind, and builds your imagination.",
    "Every great journey starts with a single step taken in the right direction with courage and hope.",
    "Success comes to those who work hard, stay consistent, and never give up on their goals.",
    "A good night of sleep improves memory, focus, and mood more than most people realize.",
    "Learning to type faster saves hours every week and makes you far more productive at work.",
    "Creativity is not about talent alone; it is about curiosity, practice, and the willingness to fail.",
    "The secret to good writing is simple: write clearly, cut the extra words, and say what you mean.",
    "Great software is built by teams that communicate well, review each other's work, and stay humble.",
    "Staying healthy requires regular exercise, good food, enough sleep, and a positive mindset.",
    "The most valuable skill in any career is the ability to solve problems clearly and calmly.",
    "Typing speed improves quickly when you focus on accuracy first and then gradually build up pace.",
    "Design is not just how something looks; it is how something works and how it makes you feel.",
    "A clean and organized workspace helps you think more clearly and work more efficiently each day.",
    "The internet has changed the way we learn, communicate, shop, and interact with the world.",
    "Setting small daily goals is one of the most effective ways to make steady and lasting progress.",
    "A strong team is built on trust, clear communication, and a shared commitment to the same goal.",
    "Music has the power to change your mood, boost your focus, and bring back old memories.",
    "The key to a good presentation is knowing your audience and keeping your message short and clear.",
    "Spending time in nature reduces stress, clears your mind, and gives you a fresh perspective.",
    "Every mistake you make is a lesson that brings you one step closer to doing it the right way.",
    "Having a clear morning routine sets a positive tone and helps you start the day with energy.",
    "Learning a second language opens new doors and helps you connect with people from other cultures.",
    "Good leaders listen more than they speak and always consider the needs of their whole team.",
    "Regular breaks during long work sessions actually improve your focus and overall productivity.",
    "Keeping a daily journal helps you track your thoughts, reflect on your progress, and set goals.",
    "The ability to focus deeply on one task at a time is becoming one of the rarest and most valuable skills.",
    "Curiosity is the engine of achievement; the more questions you ask, the more you will learn.",
    // Extended passages for 5m/10m modes
    "The most powerful productivity habit is also the simplest: decide what matters most and do it first.",
    "Building confidence takes time but the fastest route is to take small actions consistently every single day.",
    "Every piece of software you use was written by someone who faced the same confusion you are feeling right now.",
    "The difference between an expert and a beginner is simply the number of hours spent in deliberate practice.",
    "A well-written function does one thing, does it clearly, and does not surprise the person who reads it later.",
    "Communication is the most underrated technical skill because the best code is useless if nobody can understand it.",
    "Deadlines create focus and focus creates momentum; the pressure of a deadline is often the start of real progress.",
    "Good documentation is a gift to your future self and a kindness to every developer who works on the code after you.",
    "The hardest part of any creative project is not the start or the finish; it is the long middle where doubt lives.",
    "Attention is the scarcest resource in the modern world; whoever earns it and holds it respectfully has real power.",
    "Version control is not just a backup system; it is a time machine that lets you understand how a project evolved.",
    "The ability to estimate effort accurately is one of the most valuable and rarest skills a software developer can have.",
    "Writing tests before you write the code forces you to think about what the code is supposed to do before you do it.",
    "A fast feedback loop between writing code and seeing results is the single biggest driver of learning in programming.",
    "Most bugs are not caused by complex algorithmic errors; they come from simple assumptions that turned out to be wrong.",
    "The best way to debug a problem is to explain it out loud, because the act of explaining often reveals the answer.",
    "Refactoring without tests is not refactoring at all; it is rewriting with hope and hope is not a reliable strategy.",
    "Code that is easy to delete is often more valuable than code that is easy to extend; simplicity outlasts cleverness.",
    "The gap between a working prototype and a production-ready system is where most of the real engineering work lives.",
    "Learning to read other people's code without judgment is one of the fastest ways to improve your own coding skills.",
  ],
  hard: [
    "Asynchronous programming in JavaScript requires a thorough understanding of Promises, async/await syntax, and the event loop mechanism.",
    "Polymorphism, encapsulation, and inheritance are three fundamental pillars of object-oriented programming that every developer must master.",
    "The Byzantine Generals Problem illustrates the core challenge of achieving consensus in distributed systems where nodes may fail or act maliciously.",
    "Refactoring legacy codebases demands patience, comprehensive test coverage, incremental changes, and meticulous documentation of every architectural decision.",
    "Quantum entanglement demonstrates that two particles can instantaneously affect each other regardless of the distance separating them in spacetime.",
    "The dichotomic relationship between computational complexity and algorithmic efficiency defines the boundaries of what problems are practically solvable.",
    "Implementing a balanced binary search tree requires careful attention to rotation algorithms, height balancing, and edge case management.",
    "Cryptographic hash functions must satisfy collision resistance, preimage resistance, and second preimage resistance to be considered secure.",
    "The observer pattern decouples the subject from its dependents, enabling flexible event-driven architectures in large-scale applications.",
    "Microservices architecture introduces significant operational complexity including service discovery, distributed tracing, and eventual consistency challenges.",
    "Regular expressions provide a powerful and concise syntax for pattern matching but can become catastrophically slow with backtracking on certain inputs.",
    "The CAP theorem states that a distributed system cannot simultaneously guarantee consistency, availability, and partition tolerance at all times.",
    "Memoization optimizes recursive algorithms by caching previously computed results, trading memory consumption for significantly reduced time complexity.",
    "Dependency injection inverts the control of object creation, promoting loose coupling, testability, and adherence to the single responsibility principle.",
    "The Liskov Substitution Principle requires that objects of a subclass must be replaceable with objects of the superclass without breaking functionality.",
    "Tail call optimization allows certain recursive functions to execute in constant stack space, preventing stack overflow in deeply recursive programs.",
    "Event sourcing persists application state as an immutable sequence of domain events, enabling full audit trails and temporal query capabilities.",
    "The halting problem proves that no algorithm can universally determine whether an arbitrary program will terminate or run forever on a given input.",
    "Concurrency bugs such as race conditions and deadlocks are notoriously difficult to reproduce and require careful synchronization of shared mutable state.",
    "Functional programming emphasizes pure functions, immutability, and higher-order abstractions to produce more predictable and testable software systems.",
    "Vectorized operations in NumPy leverage SIMD processor instructions to perform bulk array computations significantly faster than equivalent Python loops.",
    "Content delivery networks cache static assets at geographically distributed edge nodes to minimize latency and reduce origin server load globally.",
    "The facade pattern provides a simplified interface to a complex subsystem, reducing the cognitive overhead for clients interacting with that subsystem.",
    "Gradient descent iteratively adjusts model parameters in the direction that minimizes the loss function, forming the backbone of most machine learning training.",
    "Infrastructure as code tools like Terraform enable reproducible environment provisioning by expressing infrastructure topology in declarative configuration files.",
    "Zero-knowledge proofs allow one party to convince another that a statement is true without revealing any information beyond the validity of the claim itself.",
    "Domain-driven design advocates modeling software around the core business domain, using bounded contexts to isolate and manage complex domain logic.",
    "The actor model treats concurrent computation as a collection of isolated actors that communicate exclusively through asynchronous message passing.",
    "Bloom filters provide probabilistic set membership testing with a controllable false-positive rate, using significantly less memory than exact data structures.",
    "Static analysis tools examine source code without executing it, detecting potential bugs, security vulnerabilities, and style violations at compile time.",
    // Extended passages for 5m/10m modes
    "The principle of least privilege dictates that every process, user, and system component should have only the minimum permissions required to perform its function.",
    "Eventual consistency in distributed databases means that given enough time without new updates, all replicas will converge to the same value across every node.",
    "Service meshes like Istio offload cross-cutting concerns such as mutual TLS, circuit breaking, and telemetry collection from individual application services.",
    "The strategy pattern defines a family of interchangeable algorithms, encapsulates each one, and lets clients select the appropriate behavior at runtime without modification.",
    "Horizontal scaling distributes load across multiple identical instances while vertical scaling increases the resources of a single instance to handle greater throughput.",
    "Abstract syntax trees represent the hierarchical syntactic structure of source code and form the foundation of compilers, linters, and code transformation tools.",
    "The command pattern encapsulates a request as an object, allowing parameterization, queuing, logging, and undoable operations without coupling sender and receiver.",
    "Chaos engineering intentionally injects failures into production systems to discover weaknesses before they manifest as unplanned outages affecting real users.",
    "Idempotency ensures that executing the same operation multiple times produces the same result as executing it once, which is critical for reliable distributed systems.",
    "The open-closed principle states that software entities should be open for extension but closed for modification, promoting stability without sacrificing flexibility.",
    "Sharding partitions a database horizontally across multiple nodes by distributing rows according to a shard key, enabling linear scaling of write throughput.",
    "Semantic versioning communicates compatibility guarantees through a three-part version number where major, minor, and patch increments have precise and agreed meanings.",
    "The mediator pattern reduces the complexity of many-to-many object interactions by routing all communication through a central mediator object that coordinates behavior.",
    "Language server protocol standardises communication between editors and language tooling, allowing a single language server implementation to power any compatible editor.",
    "Circuit breakers in microservice architectures prevent cascading failures by temporarily halting requests to an unresponsive service until it recovers to healthy status.",
    "Database connection pooling reuses a set of pre-established connections rather than opening and closing a new connection for every query, dramatically reducing overhead.",
    "The decorator pattern attaches additional responsibilities to an object dynamically, offering a flexible alternative to subclassing for extending functionality at runtime.",
    "Trunk-based development reduces long-lived feature branches by committing small incremental changes directly to the main branch behind feature flags for safe deployment.",
    "Observability in distributed systems goes beyond traditional monitoring by capturing logs, metrics, and distributed traces that together explain why a system behaves unexpectedly.",
    "The iterator pattern provides a uniform interface for traversing different collection types without exposing their underlying representation or internal data structure details.",
  ],
};

// ── State Object
let state = {
  currentText: '',
  words: [],
  currentWordIndex: 0,
  currentLetterIndex: 0,
  correctWords: 0,
  correctChars: 0,
  incorrectWords: 0,
  totalKeystrokes: 0,
  correctKeystrokes: 0,
  isRunning: false,
  isFinished: false,
  timer: 30,
  selectedTime: 30,
  startTime: null,
  intervalId: null,
  streak: 0,
  difficulty: 'easy',
  history: loadHistory(),
  usedTexts: { easy: [], medium: [], hard: [] },
};

// ── DOM References
const $textDisplay   = document.getElementById('text-display');
const $input         = document.getElementById('typing-input');
const $wpm           = document.getElementById('wpm');
const $accuracy      = document.getElementById('accuracy');
const $timerEl       = document.getElementById('timer');
const $streak        = document.getElementById('streak');
const $progressBar   = document.getElementById('progress-bar');
const $progressLabel = document.getElementById('progress-label');
const $modalOverlay  = document.getElementById('modal-overlay');
const $finalWpm      = document.getElementById('final-wpm');
const $finalAccuracy = document.getElementById('final-accuracy');
const $finalCorrect  = document.getElementById('final-correct');
const $finalErrors   = document.getElementById('final-errors');
const $ratingBadge   = document.getElementById('rating-badge');
const $ratingMessage = document.getElementById('rating-message');
const $historyList   = document.getElementById('history-list');

// ── Init Test
function init(newText = true) {
  clearInterval(state.intervalId);
  state.intervalId = null;

  if (newText) {
    if (state.selectedTime >= 300) {
      // Long modes: pre-load enough words for the full duration
      state.words = getLongText();
      state.currentText = state.words.join(' ');
    } else {
      state.currentText = getRandomText();
      state.words       = state.currentText.split(' ');
    }
  }

  state.currentWordIndex   = 0;
  state.currentLetterIndex = 0;
  state.correctWords       = 0;
  state.correctChars       = 0;
  state.incorrectWords     = 0;
  state.totalKeystrokes    = 0;
  state.correctKeystrokes  = 0;
  state.isRunning          = false;
  state.isFinished         = false;
  state.timer              = state.selectedTime;
  state.startTime          = null;
  state.streak             = 0;

  $wpm.textContent             = '0';
  $accuracy.textContent        = '100';
  $timerEl.textContent         = formatTimer(state.selectedTime);
  $streak.textContent          = '0';
  $progressBar.style.width     = '0%';
  $progressLabel.textContent   = '0%';
  $input.value                 = '';
  $input.disabled              = false;
  $input.classList.remove('error');
  $timerEl.classList.remove('timer-warning', 'timer-danger');
  document.getElementById('timer-card').classList.add('timer-highlight');
  $textDisplay.scrollTop = 0;

  renderText();
  $input.focus();
}

// ── Pick random text (no repeats until all used)
function getRandomText() {
  const lib   = textLibraries[state.difficulty];
  let available = lib.filter(t => !state.usedTexts[state.difficulty].includes(t));
  if (available.length === 0) { state.usedTexts[state.difficulty] = []; available = lib; }
  const text = available[Math.floor(Math.random() * available.length)];
  state.usedTexts[state.difficulty].push(text);
  return text;
}

function appendPassage() {
  const passageWords = getRandomText().split(' ');
  const firstIndex = state.words.length;
  const previousWord = $textDisplay.querySelector(`[data-index="${firstIndex - 1}"]`);

  if (previousWord) {
    const space = document.createElement('span');
    space.classList.add('letter', 'space-letter');
    space.textContent = ' ';
    previousWord.appendChild(space);
  }

  state.words.push(...passageWords);
  state.currentText += ' ' + passageWords.join(' ');

  passageWords.forEach((word, index) => {
    const wordIndex = firstIndex + index;
    const wordEl = document.createElement('span');
    wordEl.classList.add('word');
    wordEl.dataset.index = wordIndex;

    [...word].forEach(char => {
      const el = document.createElement('span');
      el.classList.add('letter');
      el.textContent = char;
      wordEl.appendChild(el);
    });

    $textDisplay.appendChild(wordEl);
    if (wordIndex < state.words.length - 1) {
      const space = document.createElement('span');
      space.classList.add('letter', 'space-letter');
      space.textContent = ' ';
      wordEl.appendChild(space);
    }
  });
}

// ── Build a long combined text for 5m / 10m modes
// Target ~300 words per minute buffer (conservative for any speed)
function getLongText() {
  // Words needed: assume max ~120 WPM to guarantee enough text
  const wordsNeeded = Math.ceil((state.selectedTime / 60) * 120);
  let combined = [];
  // Reset used list so we have maximum variety
  state.usedTexts[state.difficulty] = [];
  while (combined.length < wordsNeeded) {
    const passage = getRandomText();
    combined = combined.concat(passage.split(' '));
  }
  return combined;
}

// ── Render words/letters into display div
function renderText() {
  $textDisplay.innerHTML = '';
  state.words.forEach((word, wi) => {
    const wordEl = document.createElement('span');
    wordEl.classList.add('word');
    wordEl.dataset.index = wi;

    [...word].forEach((char, li) => {
      const el = document.createElement('span');
      el.classList.add('letter');
      el.textContent = char;
      if (wi === 0 && li === 0) el.classList.add('current');
      wordEl.appendChild(el);
    });

    $textDisplay.appendChild(wordEl);

    // Space between words
    if (wi < state.words.length - 1) {
      const sp = document.createElement('span');
      sp.classList.add('letter', 'space-letter');
      sp.textContent = ' ';
      wordEl.appendChild(sp);
    }
  });
}

// ── Update blinking cursor position
function updateCursor() {
  document.querySelectorAll('.letter.current').forEach(el => el.classList.remove('current'));
  const wordEl = $textDisplay.querySelector(`[data-index="${state.currentWordIndex}"]`);
  if (!wordEl) return;
  const letters = wordEl.querySelectorAll('.letter:not(.space-letter)');
  if (state.currentLetterIndex < letters.length) {
    letters[state.currentLetterIndex].classList.add('current');
  }

  // ── Scroll text-display so current line stays at top of the 3-line window
  // offsetTop of the current word relative to the text-display container
  const lineHeight  = parseFloat(getComputedStyle($textDisplay).lineHeight) || ($textDisplay.clientHeight / 3);
  const wordTop     = wordEl.offsetTop;
  // Snap to the start of the line that contains this word
  const targetScroll = Math.floor(wordTop / lineHeight) * lineHeight;
  // Only scroll forward — never scroll back (feels natural like a typewriter)
  if (targetScroll > $textDisplay.scrollTop) {
    $textDisplay.scrollTop = targetScroll;
  }
}

// ── Format timer display: MM:SS for ≥60s, raw seconds otherwise
function formatTimer(secs) {
  if (secs >= 60) {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m + ':' + String(s).padStart(2, '0');
  }
  return String(secs);
}

// ── Start countdown timer
function startTimer() {
  if (state.intervalId) return;
  state.isRunning = true;
  state.startTime = Date.now();

  state.intervalId = setInterval(() => {
    const elapsedMs = Date.now() - state.startTime;
    const elapsedSeconds = elapsedMs / 1000;
    const remaining = Math.max(0, state.selectedTime - elapsedSeconds);
    const displayRemaining = Math.ceil(remaining);
    if (displayRemaining !== state.timer) pulseStat('timer-card');
    state.timer = displayRemaining;
    $timerEl.textContent = formatTimer(displayRemaining);

    // Dynamic warning thresholds — scale with test length
    const warnAt   = Math.min(20, Math.round(state.selectedTime * 0.1));
    const dangerAt = Math.min(10, Math.round(state.selectedTime * 0.05));

    if (remaining <= dangerAt) {
      $timerEl.classList.add('timer-danger');
      $timerEl.classList.remove('timer-warning');
    } else if (remaining <= warnAt) {
      $timerEl.classList.add('timer-warning');
    }

    updateLiveStats();

    if (remaining <= 0) endTest();
  }, 250);
}

// ── Update WPM / Accuracy while running
function updateLiveStats() {
  if (!state.startTime) return;
  const elapsedMs = Math.min(Date.now() - state.startTime, state.selectedTime * 1000);
  const minutes = Math.max(elapsedMs / 60000, 1 / 60);
  const progress = Math.min(100, Math.round((elapsedMs / (state.selectedTime * 1000)) * 100));
  $wpm.textContent = Math.round((state.correctChars / 5) / minutes);
  $accuracy.textContent = state.totalKeystrokes
    ? Math.round((state.correctKeystrokes / state.totalKeystrokes) * 100)
    : 100;
  $progressBar.style.width = progress + '%';
  $progressLabel.textContent = progress + '%';
}

// ── Input Handler
// Mobile virtual keyboards don't reliably fire keydown for Space.
// So Space is detected in the 'input' event (works on all devices).
// keydown is only used for Tab (restart) and to block Backspace on empty input.

let _processingSpace = false;

$input.addEventListener('keydown', (e) => {
  if (e.key === 'Backspace' && $input.value === '') { e.preventDefault(); return; }
  if (e.key === 'Tab') { e.preventDefault(); resetTest(); return; }
});

$input.addEventListener('input', () => {
  if (_processingSpace || state.isFinished) return;

  const typed = $input.value;

  // ── Space detected → submit current word
  if (typed.endsWith(' ') || typed.includes(' ')) {
    const word = typed.trim();
    if (!state.isRunning) startTimer();

    // Don't submit if nothing typed yet
    if (word.length === 0) {
      state.totalKeystrokes++;
      _processingSpace = true;
      $input.value = '';
      _processingSpace = false;
      state.currentLetterIndex = 0;
      updateLiveStats();
      return;
    }

    const current = state.words[state.currentWordIndex];
    for (let i = state.currentLetterIndex; i < word.length; i++) {
      state.totalKeystrokes++;
      if (word[i] === current[i]) state.correctKeystrokes++;
    }
    state.totalKeystrokes++;

    if (word === current) {
      state.correctWords++;
      state.correctChars += current.length + 1;
      state.correctKeystrokes++;
      state.streak++;
      markWordCorrect(state.currentWordIndex);
    } else {
      state.incorrectWords++;
      state.streak = 0;
      markWordIncorrect(state.currentWordIndex, word);
      shakeInput();
    }

    $streak.textContent = state.streak;
    pulseStat('streak-card');

    state.currentWordIndex++;
    state.currentLetterIndex = 0;

    _processingSpace = true;
    $input.value = '';
    _processingSpace = false;

    if (state.words.length - state.currentWordIndex < 10) appendPassage();

    updateLiveStats();
    updateCursor();
    return;
  }

  // ── Normal typing → highlight letters live
  // Start timer on first keystroke
  if (!state.isRunning && typed.length > 0) startTimer();

  const current = state.words[state.currentWordIndex];
  for (let i = state.currentLetterIndex; i < typed.length; i++) {
    state.totalKeystrokes++;
    if (typed[i] === current[i]) state.correctKeystrokes++;
  }
  highlightLetters(state.currentWordIndex, typed);

  state.currentLetterIndex = typed.length;
  updateLiveStats();
  updateCursor();
});

// ── Highlight each letter in current word
function highlightLetters(wordIndex, typed) {
  const wordEl = $textDisplay.querySelector(`[data-index="${wordIndex}"]`);
  if (!wordEl) return;
  const letters = wordEl.querySelectorAll('.letter:not(.space-letter)');
  letters.forEach((el, i) => {
    el.classList.remove('correct', 'incorrect', 'current');
    if (i < typed.length) {
      el.classList.add(typed[i] === el.textContent ? 'correct' : 'incorrect');
    }
  });
  if (typed.length < letters.length) letters[typed.length].classList.add('current');
}

function markWordCorrect(wordIndex) {
  const wordEl = $textDisplay.querySelector(`[data-index="${wordIndex}"]`);
  if (!wordEl) return;
  wordEl.querySelectorAll('.letter:not(.space-letter)').forEach(el => {
    el.classList.remove('current', 'incorrect');
    el.classList.add('correct');
  });
}

function markWordIncorrect(wordIndex, typedWord) {
  const wordEl = $textDisplay.querySelector(`[data-index="${wordIndex}"]`);
  if (!wordEl) return;
  const letters = wordEl.querySelectorAll('.letter:not(.space-letter)');
  letters.forEach((el, i) => {
    el.classList.remove('current');
    if (i < typedWord.length) {
      el.classList.add(typedWord[i] === el.textContent ? 'correct' : 'incorrect');
    } else {
      el.classList.add('incorrect');
    }
  });
}

function shakeInput() {
  $input.classList.add('error');
  setTimeout(() => $input.classList.remove('error'), 400);
}

function pulseStat(cardId) {
  const card = document.getElementById(cardId);
  if (!card) return;
  card.classList.remove('pulse');
  void card.offsetWidth;
  card.classList.add('pulse');
  setTimeout(() => card.classList.remove('pulse'), 400);
}

// ── End Test
function endTest() {
  clearInterval(state.intervalId);
  state.isRunning  = false;
  state.isFinished = true;
  $input.disabled  = true;

  const elapsedMs = state.startTime
    ? Math.min(Date.now() - state.startTime, state.selectedTime * 1000)
    : 0;
  const minutes = Math.max(elapsedMs / 60000, 1 / 60);
  const finalWpm = Math.round((state.correctChars / 5) / minutes);
  const finalAcc = state.totalKeystrokes
    ? Math.round((state.correctKeystrokes / state.totalKeystrokes) * 100)
    : 100;

  $wpm.textContent           = finalWpm;
  $accuracy.textContent      = finalAcc;
  $progressBar.style.width   = '100%';
  $progressLabel.textContent = '100%';

  // Save FIRST so chart includes this result
  saveHistory(finalWpm, finalAcc);
  // Then show modal (chart reads from updated history)
  showResults(finalWpm, finalAcc);
}

// ── Show Results Modal
function showResults(wpm, acc) {
  $finalWpm.textContent      = wpm;
  $finalAccuracy.textContent = acc + '%';
  $finalCorrect.textContent  = state.correctWords;
  $finalErrors.textContent   = state.incorrectWords;

  const { label, message, cls } = getRating(wpm);
  $ratingBadge.textContent   = label;
  $ratingBadge.className     = 'rating-badge ' + cls;
  $ratingMessage.textContent = message;

  renderChart(wpm);
  $modalOverlay.classList.add('active');
}

function getRating(wpm) {
  if (wpm >= 100) return { label:'⚡ Expert',        cls:'expert',       message:"Incredible! Expert-level typing speed." };
  if (wpm >=  70) return { label:'🚀 Professional',  cls:'professional', message:"Outstanding! You type faster than most professionals." };
  if (wpm >=  50) return { label:'🔥 Fast',           cls:'fast',         message:"Great speed! You're well above the average typist." };
  if (wpm >=  35) return { label:'✅ Good',           cls:'good',         message:"Good job! Slightly above average. Keep it up!" };
  if (wpm >=  20) return { label:'📈 Average',        cls:'average',      message:"Practice daily to push past the average." };
  return                  { label:'🌱 Beginner',      cls:'beginner',     message:"Everyone starts somewhere. Keep practicing!" };
}

// ── History
function saveHistory(wpm, acc) {
  const entry = {
    wpm, acc,
    correct: state.correctWords,
    errors:  state.incorrectWords,
    duration: state.selectedTime,
    diff: state.difficulty,
    date: new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }),
  };
  state.history.unshift(entry);
  if (state.history.length > 10) state.history.pop();
  safeSet('typeracer_history', JSON.stringify(state.history));
  renderHistory();
}

function renderHistory() {
  if (state.history.length === 0) {
    $historyList.innerHTML = '<p class="history-empty">No tests yet. Start typing above!</p>';
    return;
  }
  const diffColors = { easy:'#34d364', medium:'#fbbf24', hard:'#fc4b4b' };
  $historyList.innerHTML = state.history.map((e, i) => `
    <div class="history-item">
      <div class="history-meta">
        <span class="history-num">#${i + 1}</span>
        <span class="history-wpm">${e.wpm} WPM</span>
        ${e.diff ? `<span style="font-size:0.68rem;padding:2px 8px;border-radius:50px;background:${diffColors[e.diff]}22;color:${diffColors[e.diff]};border:1px solid ${diffColors[e.diff]}55;font-weight:600;text-transform:capitalize">${e.diff}</span>` : ''}
      </div>
      <div class="history-stats">
        <span class="history-stat">Accuracy: <strong>${e.acc}%</strong></span>
        <span class="history-stat">Correct: <strong>${e.correct}</strong></span>
        <span class="history-stat">Errors: <strong>${e.errors}</strong></span>
        <span class="history-stat">Time: <strong>${e.duration}s</strong></span>
      </div>
      <span class="history-time">${e.date}</span>
    </div>
  `).join('');
}

function resetTest(newText = false) {
  $modalOverlay.classList.remove('active');
  init(newText);
}

// ── Render WPM Bar Chart
// Layout identical to reference image:
//   [ zone-labels overlay | bars row | y-axis numbers overlay ]
// All overlays use absolute positioning inside .chart-bars
function renderChart(currentWpm) {
  const $bars = document.getElementById('chart-bars');
  if (!$bars) return;

  const recent  = state.history.slice(0, 6).reverse(); // oldest first
  const allWpms = recent.map(e => e.wpm);
  const ceiling = Math.ceil(Math.max(100, ...allWpms) / 20) * 20;

  $bars.innerHTML = '';

  // ── 1) DASHED ZONE LINES at 25, 45, 65 WPM (absolute, behind bars)
  [[25,'#f87171'],[45,'#fbbf24'],[65,'#818cf8']].forEach(([wpm, color]) => {
    const line = document.createElement('div');
    line.className = 'cz-line';
    line.style.cssText = `bottom:${(wpm/ceiling)*100}%;border-color:${color};`;
    $bars.appendChild(line);
  });

  // ── 2) ZONE LABELS on the left side (absolute, each centred in its band)
  [
    { label:'Slow',    bot:0,  top:25,     color:'#f87171' },
    { label:'Average', bot:25, top:45,     color:'#fbbf24' },
    { label:'Fast',    bot:45, top:65,     color:'#34d399' },
    { label:'Expert',  bot:65, top:ceiling,color:'#818cf8' },
  ].forEach(z => {
    const el = document.createElement('div');
    el.className   = 'cz-zlabel';
    el.textContent = z.label;
    el.style.cssText = `
      bottom:${(z.bot/ceiling)*100}%;
      height:${((z.top-z.bot)/ceiling)*100}%;
      color:${z.color};
    `;
    $bars.appendChild(el);
  });

  // ── 3) Y-AXIS NUMBERS on right side (absolute)
  [0, 25, 45, 65, ceiling].forEach(val => {
    const el = document.createElement('div');
    el.className   = 'cz-ynum';
    el.textContent = val;
    el.style.bottom = `${(val/ceiling)*100}%`;
    $bars.appendChild(el);
  });

  // ── 4) BAR COLUMNS ROW (flex, sits above overlays via z-index)
  const row = document.createElement('div');
  row.className = 'cz-row';
  $bars.appendChild(row);

  // Reference bar — Avg Typist (grey)
  row.appendChild(buildBar({ wpm:40, ceiling, isRef:true,  isCurrent:false, lbl:'Avg Typist' }));

  // History bars
  recent.forEach((entry, idx) => {
    row.appendChild(buildBar({
      wpm: entry.wpm, ceiling,
      isRef: false,
      isCurrent: idx === recent.length - 1,
      lbl: idx === recent.length - 1 ? '⬆ Now' : entry.date,
    }));
  });

  // Empty placeholder slots
  for (let i = 0; i < Math.max(0, 5 - recent.length); i++) {
    const w = document.createElement('div');
    w.className = 'cz-bar-wrap';
    w.innerHTML = `
      <div class="cz-val" style="opacity:.15">—</div>
      <div class="cz-col" style="background:var(--border);opacity:.12;border-radius:6px;flex:1"></div>
      <div class="cz-lbl" style="opacity:.15">—</div>`;
    row.appendChild(w);
  }
}

function buildBar({ wpm, ceiling, isRef, isCurrent, lbl }) {
  const pct = Math.max(2, Math.round((wpm / ceiling) * 100));

  const wrap = document.createElement('div');
  wrap.className = 'cz-bar-wrap' + (isCurrent ? ' cz-bar-now' : '');

  const val = document.createElement('div');
  val.className   = 'cz-val' + (isCurrent ? ' cz-val-now' : '');
  val.textContent = wpm;

  const col = document.createElement('div');
  col.className = 'cz-col' + (isCurrent ? ' cz-col-now' : '');

  const empty = document.createElement('div');
  empty.style.flex = String(100 - pct);
  empty.className  = isRef ? 'cz-ref-top' : 'cz-top';

  const filled = document.createElement('div');
  filled.style.flex = String(pct);
  filled.className  = isRef ? 'cz-ref-bot' : 'cz-bot' + (isCurrent ? ' cz-bot-now' : '');

  col.appendChild(empty);
  col.appendChild(filled);

  const label = document.createElement('div');
  label.className   = 'cz-lbl' + (isCurrent ? ' cz-lbl-now' : '');
  label.textContent = lbl;

  wrap.appendChild(val);
  wrap.appendChild(col);
  wrap.appendChild(label);
  return wrap;
}

// ── Event Listeners
document.querySelectorAll('.time-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.time-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    state.selectedTime = parseInt(tab.dataset.time);
    $timerEl.textContent = formatTimer(state.selectedTime);
    resetTest(true);
  });
});

// Difficulty tabs
const diffDescMap = {
  easy:   'Short, common words — great for beginners',
  medium: 'Sentences with moderate vocabulary',
  hard:   'Complex words and technical passages',
};
document.querySelectorAll('.diff-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.diff-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    state.difficulty = tab.dataset.diff;
    document.getElementById('diff-desc').textContent = diffDescMap[state.difficulty];
    resetTest(true); // load new text for chosen difficulty
  });
});

document.getElementById('restart-btn').addEventListener('click', () => resetTest(false));
document.getElementById('new-text-btn').addEventListener('click', () => resetTest(true));
document.getElementById('modal-restart-btn').addEventListener('click', () => resetTest(false));
document.getElementById('modal-new-btn').addEventListener('click', () => resetTest(true));
document.getElementById('modal-back-btn').addEventListener('click', () => {
  $modalOverlay.classList.remove('active');
  navigateTo('test');
});

$modalOverlay.addEventListener('click', (e) => {
  if (e.target === $modalOverlay) $modalOverlay.classList.remove('active');
});

document.getElementById('clear-history-btn').addEventListener('click', () => {
  state.history = [];
  safeRemove('typeracer_history');
  renderHistory();
});

document.getElementById('test-area-box').addEventListener('click', () => {
  if (!state.isFinished) $input.focus();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $modalOverlay.classList.remove('active');
});

// ══════════════════════════════════════════
// VIRTUAL KEYBOARD
// ══════════════════════════════════════════
(function () {
  const keyMap = {};
  document.querySelectorAll('.vkb-key').forEach(el => {
    const k = el.dataset.key.toLowerCase();
    if (!keyMap[k]) keyMap[k] = [];
    keyMap[k].push(el);
  });

  let activeTimers = {};

  function pressKey(key) {
    const k = key.toLowerCase();
    const els = keyMap[k];
    if (!els) return;
    if (activeTimers[k]) clearTimeout(activeTimers[k]);
    els.forEach(el => el.classList.add('vkb-active'));
    activeTimers[k] = setTimeout(() => {
      els.forEach(el => el.classList.remove('vkb-active'));
      delete activeTimers[k];
    }, 180);
  }

  document.getElementById('typing-input').addEventListener('keydown', (e) => {
    let key = e.key;
    if (key === ' ') key = ' ';
    pressKey(key);
  });
})();
// ══════════════════════════════════════════
document.querySelectorAll('.faq-q').forEach(btn => {
  btn.addEventListener('click', () => {
    const item   = btn.closest('.faq-item');
    const isOpen = btn.getAttribute('aria-expanded') === 'true';

    // Close all other open items first
    document.querySelectorAll('.faq-item.open').forEach(openItem => {
      if (openItem !== item) {
        openItem.classList.remove('open');
        openItem.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      }
    });

    // Toggle current item
    if (isOpen) {
      btn.setAttribute('aria-expanded', 'false');
      item.classList.remove('open');
    } else {
      btn.setAttribute('aria-expanded', 'true');
      item.classList.add('open');
    }
  });

  // Remove hidden from all answers on init so CSS max-height controls visibility
  btn.closest('.faq-item').querySelector('.faq-a').removeAttribute('hidden');
});

// ══════════════════════════════════════════
// BOOT
// ══════════════════════════════════════════
renderHistory();
init(true);
const initialHashPage = window.location.hash.replace('#', '');
if (pages.includes(initialHashPage) && initialHashPage !== 'home') {
  navigateTo(initialHashPage, false);
}
