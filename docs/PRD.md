# 📄 PRODUCT REQUIREMENTS DOCUMENT (PRD)

## Product Name

**CrossClue**

## Product Type

Chrome Extension (Side Panel) + Backend AI Solver

## Goal

Help users solve NYT-style crosswords by:

* Reconstructing the puzzle
* Suggesting answers with reasoning
* Visually solving the grid step-by-step
* Letting users manually transfer answers

## Core Value

Fast, accurate, explainable crossword assistance — **without breaking the solving experience**

---

## Target User

* Casual crossword solvers
* NYT daily players
* Students / puzzle enthusiasts
* People stuck mid-puzzle

---

## Key User Flow

```text
1. User opens NYT crossword
2. Opens CrossClue side panel
3. Clicks “Scan Puzzle”
4. CrossClue reconstructs grid + clues
5. User clicks “Solve” or selects a clue
6. Solver streams results
7. Grid updates live
8. User copies answers manually
```

---

## Core Features

### 1. Puzzle Extraction

* Read:

  * grid layout
  * filled letters
  * clue text
  * clue numbers
  * across/down mapping

---

### 2. Board Reconstruction

* Render identical grid:

  * black cells
  * white cells
  * letters
* Highlight active clue

---

### 3. Solver Engine

* Hybrid system:

  * RAG retrieval
  * constraint solver
  * LLM fallback
* Returns:

  * candidates
  * final answer
  * confidence
  * explanation

---

### 4. Live Solve Visualization

* Fill grid progressively
* Show solving steps
* Highlight current clue

---

### 5. Hint System

```text
Level 1: vague hint
Level 2: strong hint
Level 3: answer
```

---

### 6. Explanation System

```text
“This clue is a pun using ‘bank’ as riverbank.”
```

---

### 7. Clue Interaction

User can:

* click a clue
* request help
* see candidates
* copy answer

---

## Non-Goals (Important)

* ❌ Auto-filling NYT grid
* ❌ Full autonomous solving without user awareness
* ❌ Scraping beyond visible puzzle
* ❌ Reproducing NYT content externally

---

## Success Metrics

* Solve accuracy (>85% on standard clues)
* Latency (<1.5s per clue)
* User engagement (time in panel)
* Hint usage vs answer reveal ratio

---

# 🧠 SYSTEM DESIGN DOC

## Architecture

```text
Chrome Extension
├── content script (DOM extraction)
├── side panel (React UI)
├── background worker (API calls)

Backend (FastAPI)
├── LangGraph workflow
├── solver engine
├── retrieval system
├── ranking system

Data Layer
├── SQLite (clue DB)
├── FAISS (vector search)
```

---

## Solver Pipeline

```text
Input
→ Parse puzzle
→ Classify clue
→ Retrieve candidates (RAG)
→ Pattern filter
→ Constraint solver
→ LLM fallback (if needed)
→ Rank candidates
→ Generate explanation
→ Output events
```

---

## Data Models

### Clue Object

```json
{
  "id": "14A",
  "text": "French farewell",
  "length": 5,
  "pattern": "A_I_U",
  "direction": "across"
}
```

### Cell Object

```json
{
  "row": 3,
  "col": 5,
  "letter": "A",
  "isBlack": false
}
```

### Solver Event

```json
{
  "type": "answer_committed",
  "clue_id": "14A",
  "answer": "ADIEU",
  "confidence": 0.94
}
```

---


courses from unis
cross check courses on list - to make sure offered from catalogue of other uni
sometimes they are renamed - need to state that this has been renamed
