# Deadline.exe — Game Design Document

**Tagline:** Everything is due. Time isn't unlimited.  
**Genre:** 2D Top-Down Pixel-Art Student Survival & Time-Management RPG  
**Setting:** Contemporary Kerala-inspired Indian college campus and student bedroom

## 1. Core Experience & Problem Statement

Students routinely juggle overlapping academic deadlines, exams, group projects, attendance thresholds, part-time/financial limits, social expectations, and physical/mental well-being. **Deadline.exe** translates that lived pressure into tangible spatial and temporal gameplay:

- Walking between locations takes real in-game minutes; rushing across campus in heavy rain drains energy.
- Working exhausted or hungry slashes productivity via deterministic efficiency multipliers.
- Skipping sleep feels tempting to cram, but triggers brain fog, lower efficiency, and compounding stress.
- Events interrupt carefully laid plans with trade-offs where no single choice is strictly dominant.

## 2. Campaign Structure

- **Campaign Modes:**
  - **3-Day Semester Crunch (Standard):** Day 1 (_The Calm Before the Chaos_) → Day 2 (_Everything Is Due_) → Day 3 (_Deadline Day_). Starts Day 1, 07:00 AM; concludes Day 3, 21:00 PM (or earlier if final deadlines pass / exhaustion triggers recovery / campaign finishes).
  - **1-Day Demo Mode:** Compressed single-day crunch (07:00 AM – 22:00 PM) showcasing all core loops.
  - **Difficulty Presets:** _Balanced_, _Crunch_ (tighter deadlines/higher stress), _Relaxed_ (gentler drains).
- **Opening Sequence:** Player wakes in bedroom at 07:00 AM to smartphone notifications from Prof. Nair (assignment due Day 2 18:00), Arjun (group project due Day 3 18:00), and exam reminder (Day 3 10:00 AM), with morning classes starting at 09:00 AM.

## 3. World Locations & Interactions

1. **Bedroom (`BedroomScene`)**
   - **Objects:** Bed (Sleep 8h / Power Nap 30m), Study Desk (Study 60m / Assignment Work 60m), Laptop (Code Project 90m / Submit Project when 100%), Bookshelf (Review Notes), Window (shows daylight/rain), Door (Commute to Campus — 20m).
   - **Phone (`F`):** Messages, Notifications, Calendar, Teammate Requests, Focus Mode toggle, Social Media.
2. **Campus Courtyard (`CampusScene`)**
   - **Features:** Kerala-inspired laterite/plaster college buildings, coconut palms, gulmohar/rain trees, noticeboard (live task/attendance/weather summary), benches (rest 15m), NPCs moving between buildings, entrances to Bedroom (Bus Stop/Gate), Classroom, Library, Cafeteria.
3. **Classroom (`ClassroomScene`)**
   - **Objects:** Student Desks (Attend Lecture 60m, Take Notes), Blackboard/Podium (Submit Assignment when 100%, Take Final Exam on Day 3 10:00–13:00), Prof. Nair NPC (Ask for Clarification / Deadline Advice).
4. **Library (`LibraryScene`)**
   - **Objects:** Quiet Study Carrels (Deep Study 60m — +28 Exam Prep), Reference Shelves (Research Assignment 60m), Computers (Focused Coding), Librarian / Maya NPC (Borrow Notes).
5. **Cafeteria (`CafeteriaScene`)**
   - **Objects:** Food Counter (Meals: Tea & Pazham Pori ₹30, Meals ₹60, Coffee ₹40, Free Water/Biscuit emergency fallback), Dining Tables (Eat & Rest), Rahul & Cafeteria Manager NPCs (Socialize 30m — reduces stress, builds relationship).

## 4. Core Simulation Rules

### Resources

- **Energy (0–100, start 85):** Drained by work/commuting; restored by Sleep (+70), Nap (+20), Meals (+15).
- **Focus (0–100, start 75):** Drained by prolonged work & social media; restored by Sleep (+50), Nap (+10), Focus Mode, Library quiet.
- **Stress (0–100, start 20):** Increased by work, looming deadlines, negative events; reduced by Sleep (-30), Socialize (-15), Submissions (-12), Nap (-10).
- **Hunger (0–100, start 20):** Rises passively over time (+3/hour); reduced by meals (-45 / -25).
- **Money (₹, start ₹500):** Spent on meals/transport/events. Free tap water & hostel snack fallback ensures soft-lock immunity when ₹0.
- **Attendance:** Classes attended / scheduled classes (`>= 75%` target).
- **Task Progresses (0–100):** Exam Preparation, Academic Assignment, Group Project.

### Productivity Formula

```text
energyFactor = 0.4 + 0.6 * (energy / 100)
focusFactor  = 0.4 + 0.6 * (focus / 100)
stressFactor = 1.0 - 0.5 * (stress / 100)
hungerFactor = 1.0 - 0.3 * (hunger / 100)
efficiency   = clamp(energyFactor * focusFactor * stressFactor * hungerFactor, 0.2, 1.0)
actualGain   = round(baseProgress * efficiency)
```

### Tasks & Deadlines

1. **Academic Assignment:** Due Day 2, 18:00. Must reach 100% AND be submitted at Classroom Podium / Prof. Nair.
2. **Final Examination:** Scheduled Day 3, 10:00 (window 10:00–13:00) in Classroom. Score scaled by Academic Prep + Exam mini-game/focus.
3. **Group Project:** Due Day 3, 18:00. Must reach 100% AND be submitted on Bedroom Laptop / Classroom Lab.
4. **Mandatory Lectures:** Scheduled blocks (Day 1: 09:00, 14:00; Day 2: 09:00, 11:00, 14:00; Day 3: 09:00 review). Attending boosts Attendance & Exam Prep.

## 5. Procedural Event Engine & NPCs

- **Mulberry32 PRNG** seeded per campaign and persisted in save state.
- **24+ Data-Driven Events** across Academic, Project, Personal, and Positive categories with preconditions, cooldowns, max occurrences, contextual probability weights, immediate effects, and delayed follow-ups scheduled via Min-Heap Priority Queue.
- **5 Named NPCs:**
  1. **Arjun** (Project Teammate — Bedroom phone / Campus / Library)
  2. **Maya** (Academic Peer — Library / Classroom)
  3. **Prof. Nair** (Faculty — Classroom / Campus)
  4. **Rahul** (Social Friend — Cafeteria / Campus)
  5. **Chechi / Cafeteria Manager** (Cafeteria Counter)

## 6. Scoring & Endings

**Composite Score (0–100):**

- Examination Performance: 25%
- Project Submission: 25%
- Assignment Submission: 15%
- Attendance: 15%
- Time-Weighted Campaign Well-Being: 20%

**Deterministic Ending Precedence:**

1. **The Strategic Student** (Score >= 78, Exam >= 70, Project submitted, Assignment submitted, Delegation/Planning flags used, Well-Being >= 60)
2. **The Balanced Achiever** (Project & Assignment submitted, Exam >= 65, Attendance >= 75%, Well-Being >= 60)
3. **The Burnout Champion** (Project & Assignment submitted, Exam >= 60, Well-Being < 40 or final Energy < 20 & Stress > 75)
4. **The Last-Minute Legend** (Major tasks submitted within 3 hours of deadlines, Score >= 55)
5. **The Deadline Survivor** (At least 1 major deliverable missed or low exam, but Well-Being >= 45)
6. **The Overcommitted Student** (Multiple deadlines missed / low completion / high burnout)
