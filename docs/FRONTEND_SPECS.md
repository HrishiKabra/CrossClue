
# 🎨 FRONTEND SPEC DOCUMENT

## Platform

Chrome Extension → Side Panel

## Tech Stack

```text
React
TypeScript
Tailwind CSS
```

---

## Layout Structure

```text
┌────────────────────────────┐
│ Header                     │
├────────────────────────────┤
│ Controls                   │
├────────────────────────────┤
│ Crossword Grid             │
├────────────────────────────┤
│ Clue List (Across/Down)    │
├────────────────────────────┤
│ Clue Detail Panel          │
└────────────────────────────┘
```

---

## 1. Header

```text
CrossClue

[ Scan Puzzle ] [ Solve ]
```

---

## 2. Controls

```text
[ Hint Mode Toggle ]
[ Solve Speed: Slow | Medium | Fast ]
```

---

## 3. Crossword Grid

### Requirements

* Square grid
* Black cells
* White cells
* Letters centered
* Highlight selected clue
* Highlight intersections

### Visual States

```text
Empty cell → blank
Filled cell → letter
Active word → highlighted row/column
Recently solved → animated fill
```

---

## 4. Clue List Panel

### Layout

```text
Across
1. Clue text
2. Clue text

Down
3. Clue text
```

### States

```text
Solved → green dot
Partial → yellow dot
Unsolved → gray dot
```

Clickable → updates grid highlight

---

## 5. Clue Detail Panel

```text
Clue: “French farewell”

Pattern: A _ I _ U

Hint:
“It is a French word for goodbye.”

Candidates:
1. ADIEU (94%)
2. ADIOS (rejected)

[ Show Strong Hint ]
[ Show Answer ]
[ Copy Answer ]
```

---

## 6. Animation Behavior

When solving:

```text
- highlight clue
- fill letters one by one (50–150ms delay)
- fade-in effect
```

---

## 7. Interaction Rules

* Clicking grid → selects clue
* Clicking clue → highlights grid
* Solve button → triggers streaming solve
* Copy button → copies answer

---

## 8. State Management

```text
gridState
clueList
selectedClue
solverState
eventsStream
```

---

## 9. Streaming Updates

UI listens for:

```text
candidate_found
answer_committed
grid_updated
```

---

## 10. Design Style

```text
Minimal
Light background
NYT-inspired typography
Subtle animations
No clutter
```

Colors:

```text
Black: grid
White: cells
Blue: active clue
Green: solved
Yellow: partial
Gray: unsolved
```


