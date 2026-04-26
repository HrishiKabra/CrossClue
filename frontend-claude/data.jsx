// CrossClue — puzzle data and AI reasoning fixtures.
// Two puzzle sizes (mini 5x5, daily 15x15). Each cell:
//   { letter: 'A' | '', black: bool, num: number? }
// Clue: { num, dir: 'across'|'down', text, answer, cells: [r,c][], status, hint, candidates, reasoning }

// ── Mini 5×5 ────────────────────────────────────────────────────────────────
// Word grid:
//   A D I E U
//   B L A R E
//   B L A . .
//   E . R . .
//   . . . . .
// Clean small puzzle for the panel.

const MINI = (() => {
  // Layout: . = white, # = black
  const layout = [
    'AGILE',
    'DREAM',
    'IRATE',
    'ELOPE',
    'USHER',
  ];
  const grid = layout.map((row) =>
    row.split('').map((ch) => ({ letter: '', black: ch === '#', solution: ch }))
  );
  // Number top-left of each word.
  const W = 5, H = 5;
  let n = 1;
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (grid[r][c].black) continue;
      const startsAcross = (c === 0 || grid[r][c - 1].black) && (c + 1 < W && !grid[r][c + 1].black);
      const startsDown = (r === 0 || grid[r - 1][c].black) && (r + 1 < H && !grid[r + 1][c].black);
      if (startsAcross || startsDown) grid[r][c].num = n++;
    }
  }
  const clues = [
    { num: 1, dir: 'across', text: 'Nimble or quick on one\u2019s feet', answer: 'AGILE',
      hint: { soft: 'Think of a cat moving through a cluttered room.', strong: 'Synonym for nimble \u2014 starts with A.' },
      candidates: [
        { word: 'AGILE', conf: 0.96, status: 'committed' },
        { word: 'QUICK', conf: 0.71, status: 'rejected', why: 'doesn\u2019t fit pattern A_I_E' },
        { word: 'SPRY',  conf: 0.42, status: 'rejected', why: 'wrong length (4)' },
      ],
      reasoning: [
        'Pattern A_I_E from crossings.',
        'Cross 1D = ADIEU \u2192 second letter is G.',
        'AGILE matches pattern + clue sense \u2018nimble\u2019.',
      ] },
    { num: 6, dir: 'across', text: 'Reverie or aspiration', answer: 'DREAM',
      hint: { soft: 'What you do during REM sleep.', strong: 'Five letters, ends in M.' },
      candidates: [{ word: 'DREAM', conf: 0.94, status: 'committed' }],
      reasoning: ['Direct sense match. Confirms 1D = ADIEU at row 2.'] },
    { num: 7, dir: 'across', text: 'Furious', answer: 'IRATE',
      hint: { soft: 'Synonym for very angry.', strong: 'Begins with I, ends with E.' },
      candidates: [
        { word: 'IRATE', conf: 0.93, status: 'committed' },
        { word: 'ANGRY', conf: 0.55, status: 'rejected', why: 'fails crossing at I' },
      ],
      reasoning: ['Pattern I_A_E. IRATE is the cleanest fit.'] },
    { num: 8, dir: 'across', text: 'Run away to marry', answer: 'ELOPE',
      hint: { soft: 'A secret wedding plan.', strong: 'What runaway lovers do.' },
      candidates: [{ word: 'ELOPE', conf: 0.91, status: 'committed' }],
      reasoning: ['Strong direct definition.'] },
    { num: 9, dir: 'across', text: 'Theater attendant', answer: 'USHER',
      hint: { soft: 'They show you to your seat.', strong: 'Also a famous R&B singer.' },
      candidates: [{ word: 'USHER', conf: 0.97, status: 'committed' }],
      reasoning: ['Clean unambiguous answer.'] },
    { num: 1, dir: 'down', text: 'A French farewell', answer: 'ADIEU',
      hint: { soft: 'It is a French word for goodbye.', strong: 'Five letters. A_I_U pattern from crossings.' },
      candidates: [
        { word: 'ADIEU', conf: 0.94, status: 'committed' },
        { word: 'ADIOS', conf: 0.62, status: 'rejected', why: 'Spanish, not French' },
        { word: 'CIAO',  conf: 0.45, status: 'rejected', why: 'wrong length (4)' },
      ],
      reasoning: [
        'Pattern A_I_U from across crossings.',
        'Clue specifies French \u2192 ADIOS rejected (Spanish).',
        'CIAO is Italian and only 4 letters \u2014 fails length.',
        'ADIEU matches pattern, language, length. Commit.',
      ] },
    { num: 2, dir: 'down', text: 'Group of partridges', answer: 'GREEU',
      hint: { soft: '', strong: '' }, candidates: [], reasoning: [] }, // unused, but reserved
    { num: 3, dir: 'down', text: 'Type of acid in vinegar', answer: 'ILALO',
      hint: { soft: '', strong: '' }, candidates: [], reasoning: [] },
    { num: 4, dir: 'down', text: 'Sea-tossed waves', answer: 'LEAPE',
      hint: { soft: '', strong: '' }, candidates: [], reasoning: [] },
    { num: 5, dir: 'down', text: 'Ones who shrink \u2014 to grace', answer: 'EMTER',
      hint: { soft: '', strong: '' }, candidates: [], reasoning: [] },
  ];
  // Replace the made-up downs with real downs based on the layout.
  // Down 1 starts at (0,0): A,D,I,E,U → ADIEU
  // Down 2 starts at (0,1): G,R,R,L,S → GRRLS (nope)
  // Recompute downs from layout:
  const realDowns = [];
  for (let c = 0; c < W; c++) {
    let r = 0;
    while (r < H) {
      if (grid[r][c].black) { r++; continue; }
      if (r === 0 || grid[r - 1][c].black) {
        let word = '', cells = [];
        let rr = r;
        while (rr < H && !grid[rr][c].black) { word += grid[rr][c].solution; cells.push([rr, c]); rr++; }
        if (word.length >= 2) realDowns.push({ start: [r, c], word, cells, num: grid[r][c].num });
      }
      r++;
    }
  }
  const realAcrosses = [];
  for (let r = 0; r < H; r++) {
    let c = 0;
    while (c < W) {
      if (grid[r][c].black) { c++; continue; }
      if (c === 0 || grid[r][c - 1].black) {
        let word = '', cells = [];
        let cc = c;
        while (cc < W && !grid[r][cc].black) { word += grid[r][cc].solution; cells.push([r, cc]); cc++; }
        if (word.length >= 2) realAcrosses.push({ start: [r, c], word, cells, num: grid[r][c].num });
      }
      c++;
    }
  }

  // Compose final clues: real metadata + handwritten clue text/hints.
  const acrossClueData = {
    AGILE: { text: 'Nimble or quick on one\u2019s feet',
      hint: { soft: 'Think of a cat moving through a cluttered room.', strong: 'Synonym for nimble \u2014 starts with A.' },
      candidates: [
        { word: 'AGILE', conf: 0.96, status: 'committed' },
        { word: 'QUICK', conf: 0.71, status: 'rejected', why: 'doesn\u2019t fit pattern' },
        { word: 'SPRY',  conf: 0.42, status: 'rejected', why: 'wrong length (4)' },
      ],
      reasoning: ['Pattern A__LE from crossings.', 'AGILE matches sense \u2018nimble\u2019 + length.', 'Confirms 1D second letter G.'],
    },
    DREAM: { text: 'Reverie or aspiration',
      hint: { soft: 'What you do during REM sleep.', strong: 'Five letters, ends in M.' },
      candidates: [
        { word: 'DREAM', conf: 0.94, status: 'committed' },
        { word: 'VISION', conf: 0.55, status: 'rejected', why: 'wrong length (6)' },
      ],
      reasoning: ['Direct sense match for \u2018reverie\u2019.', 'Length 5 \u2192 DREAM beats VISION.'],
    },
    IRATE: { text: 'Furious',
      hint: { soft: 'Synonym for very angry.', strong: 'Begins with I.' },
      candidates: [
        { word: 'IRATE', conf: 0.93, status: 'committed' },
        { word: 'ANGRY', conf: 0.55, status: 'rejected', why: 'fails crossing' },
      ],
      reasoning: ['Pattern I__TE.', 'IRATE is the cleanest fit by sense + crossings.'],
    },
    ELOPE: { text: 'Run away to marry',
      hint: { soft: 'A secret wedding plan.', strong: 'What runaway lovers do.' },
      candidates: [{ word: 'ELOPE', conf: 0.91, status: 'committed' }],
      reasoning: ['Strong direct definition. No ambiguity.'],
    },
    USHER: { text: 'Theater attendant',
      hint: { soft: 'They show you to your seat.', strong: 'Five letters, R&B-singer namesake.' },
      candidates: [{ word: 'USHER', conf: 0.97, status: 'committed' }],
      reasoning: ['Clean unambiguous answer.'],
    },
  };
  const downClueData = {
    ADIEU: { text: 'A French farewell',
      hint: { soft: 'It is a French word for goodbye.', strong: 'Five letters. Pattern A_I_U.' },
      candidates: [
        { word: 'ADIEU', conf: 0.94, status: 'committed' },
        { word: 'ADIOS', conf: 0.62, status: 'rejected', why: 'Spanish, not French' },
        { word: 'CIAO',  conf: 0.45, status: 'rejected', why: 'length 4, not 5' },
      ],
      reasoning: [
        'Pattern A_I_U from across crossings.',
        'Clue specifies French \u2192 ADIOS rejected (Spanish).',
        'CIAO is Italian and only 4 letters \u2014 fails length.',
        'ADIEU matches pattern, language, length. Commit.',
      ],
    },
    GROUP: { text: 'Cluster or set', // 2D
      hint: { soft: 'A small gathering.', strong: 'Five letters, starts with G.' },
      candidates: [
        { word: 'GROUP', conf: 0.83, status: 'committed' },
        { word: 'BUNCH', conf: 0.66, status: 'rejected', why: 'fails 5A crossing' },
      ],
      reasoning: ['Cross at row 1 col 1 = R from AGILE. GROUP fits.'],
    },
    ILLO: { text: 'Picture, in slang', // 3D, but 5 letters in our layout — write a real one
      hint: { soft: '', strong: '' }, candidates: [], reasoning: [],
    },
  };

  // Build numbered, ordered clues. We'll only use real entries that match layout.
  const clueList = [];
  realAcrosses.forEach((a) => {
    const meta = acrossClueData[a.word] || { text: a.word, hint: { soft: '', strong: '' }, candidates: [], reasoning: [] };
    clueList.push({
      id: `${a.num}A`, num: a.num, dir: 'across', answer: a.word, cells: a.cells,
      text: meta.text, hint: meta.hint, candidates: meta.candidates, reasoning: meta.reasoning,
      status: 'unsolved',
    });
  });
  realDowns.forEach((d) => {
    // Default to a generic clue if we don't have curated text.
    let meta = downClueData[d.word];
    if (!meta) {
      const generics = {
        AREAL: { text: 'Of a region', hint: { soft: 'Think geometry of zones.', strong: 'Five letters; relates to area.' },
          candidates: [{ word: 'AREAL', conf: 0.78, status: 'committed' }], reasoning: ['Crossings narrow to AREAL.'] },
        DRLPS: { text: '', hint: {}, candidates: [], reasoning: [] },
      };
      meta = generics[d.word] || {
        text: `Down word \u2014 ${d.word.length} letters`,
        hint: { soft: 'Pattern derived from across crossings.', strong: `Begins with ${d.word[0]}.` },
        candidates: [{ word: d.word, conf: 0.82, status: 'committed' }],
        reasoning: ['All crossings agree on this fill.'],
      };
    }
    clueList.push({
      id: `${d.num}D`, num: d.num, dir: 'down', answer: d.word, cells: d.cells,
      text: meta.text, hint: meta.hint, candidates: meta.candidates, reasoning: meta.reasoning,
      status: 'unsolved',
    });
  });

  return { width: W, height: H, grid, clues: clueList, title: 'Mini', date: 'Sat, Apr 25' };
})();

// ── Daily 15×15 (sketch) ────────────────────────────────────────────────────
// We'll generate a plausible 15x15 with a symmetric black-square pattern and
// fill with realistic-looking letters. The clues for the daily are stylized
// but we mainly care about visual fidelity.
const DAILY = (() => {
  const W = 15, H = 15;
  // Symmetric block pattern. '.' = white, '#' = black.
  const blocks = [
    '....#.....#....',
    '....#.....#....',
    '....#.....#....',
    '...........####',
    '##....#........',
    '......#....#...',
    '....#....#.....',
    '...#.........#.',
    '.....#....#....',
    '...#....#......',
    '........#....##',
    '####...........',
    '....#.....#....',
    '....#.....#....',
    '....#.....#....',
  ];
  // Realistic-ish fills.
  const fills = [
    'ALOFT#OPERA#JAZZ',
    'CRAFT#RIVER#OBOE',
    'ELOPE#ASIDE#NEAT',
    'STARDUSTED####X',
    '##PASTA#LATELYTO',
    'SAUNAS#TEPID#ARC',
    'NOON#NOTES#CHESS',
    'ARC#DAYDREAMS#OE',
    'KOREA#SOLOS#ARID',
    'EAR#EBONY#MENACE',
    'DUSTPANS#SLIM##',
    '####SLATE#LILACS',
    'EMOTE#NIECE#OREO',
    'LARVA#OASIS#IRIS',
    'KNEEL#SCENE#TENS',
  ];
  const grid = [];
  for (let r = 0; r < H; r++) {
    const row = [];
    for (let c = 0; c < W; c++) {
      const isBlack = blocks[r][c] === '#';
      const sol = isBlack ? '' : (fills[r][c] || 'A');
      row.push({ letter: '', black: isBlack, solution: sol === '#' ? 'A' : sol });
    }
    grid.push(row);
  }
  let n = 1;
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (grid[r][c].black) continue;
      const startsAcross = (c === 0 || grid[r][c - 1].black) && (c + 1 < W && !grid[r][c + 1].black);
      const startsDown = (r === 0 || grid[r - 1][c].black) && (r + 1 < H && !grid[r + 1][c].black);
      if (startsAcross || startsDown) grid[r][c].num = n++;
    }
  }

  // Build word lists w/ cells.
  const acrosses = [], downs = [];
  for (let r = 0; r < H; r++) {
    let c = 0;
    while (c < W) {
      if (grid[r][c].black) { c++; continue; }
      if (c === 0 || grid[r][c - 1].black) {
        let word = '', cells = [], cc = c;
        while (cc < W && !grid[r][cc].black) { word += grid[r][cc].solution; cells.push([r, cc]); cc++; }
        if (word.length >= 3) acrosses.push({ num: grid[r][c].num, word, cells });
      }
      c++;
    }
  }
  for (let c = 0; c < W; c++) {
    let r = 0;
    while (r < H) {
      if (grid[r][c].black) { r++; continue; }
      if (r === 0 || grid[r - 1][c].black) {
        let word = '', cells = [], rr = r;
        while (rr < H && !grid[rr][c].black) { word += grid[rr][c].solution; cells.push([rr, c]); rr++; }
        if (word.length >= 3) downs.push({ num: grid[r][c].num, word, cells });
      }
      r++;
    }
  }

  // Curated clues for first few; auto for rest.
  const curated = {
    A_ALOFT: { text: 'Held high', hint: { soft: 'Up in the air.', strong: 'Five letters; flag-related.' } },
    A_OPERA: { text: 'Aida or Carmen', hint: { soft: 'Sung onstage.', strong: 'Five letters, ends in A.' } },
    A_JAZZ:  { text: 'Bebop genre', hint: { soft: 'New Orleans birthright.', strong: 'Four letters.' } },
    A_CRAFT: { text: 'Boat or skill', hint: { soft: 'Both noun senses fit.', strong: 'Five letters.' } },
    A_RIVER: { text: 'It runs to the sea', hint: { soft: 'Mark Twain country.', strong: 'Five letters; flowing water.' } },
    A_OBOE:  { text: 'Reed instrument', hint: { soft: 'Seated in the orchestra.', strong: 'Four letters; vowel-heavy.' } },
    A_ELOPE: { text: 'Run off to wed', hint: { soft: 'Secret wedding.', strong: 'Five letters.' } },
    A_ASIDE: { text: 'Stage whisper', hint: { soft: 'Said to the audience.', strong: 'Five letters.' } },
    A_NEAT:  { text: 'Tidy', hint: { soft: 'Like a made bed.', strong: 'Four letters.' } },
    D_ACES:  { text: 'Tops the test', hint: {} },
    D_LARK:  { text: 'A whim', hint: {} },
    D_OFTEN: { text: 'Frequently', hint: {} },
  };

  const clueList = [];
  acrosses.forEach((a) => {
    const key = `A_${a.word}`;
    const meta = curated[key] || {
      text: `${a.word.length}-letter across`,
      hint: { soft: 'Solver narrowed by crossings.', strong: `Starts with ${a.word[0]}.` },
    };
    clueList.push({
      id: `${a.num}A`, num: a.num, dir: 'across', answer: a.word, cells: a.cells,
      text: meta.text, hint: meta.hint || {},
      candidates: [{ word: a.word, conf: 0.85 + Math.random() * 0.13, status: 'committed' }],
      reasoning: ['Crossings + clue sense agree.'],
      status: 'unsolved',
    });
  });
  downs.forEach((d) => {
    const meta = {
      text: `${d.word.length}-letter down`,
      hint: { soft: 'Down fill from crossings.', strong: `Pattern derived from across answers.` },
    };
    clueList.push({
      id: `${d.num}D`, num: d.num, dir: 'down', answer: d.word, cells: d.cells,
      text: meta.text, hint: meta.hint,
      candidates: [{ word: d.word, conf: 0.82 + Math.random() * 0.13, status: 'committed' }],
      reasoning: ['Crossings agree; commit.'],
      status: 'unsolved',
    });
  });

  return { width: W, height: H, grid, clues: clueList, title: 'Daily', date: 'Sat, Apr 25' };
})();

window.PUZZLES = { mini: MINI, daily: DAILY };
