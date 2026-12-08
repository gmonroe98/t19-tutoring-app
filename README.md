# BoricuaLearn — T19's tutoring app

Practice built for George, an adult learning Spanish who wants to understand
Puerto Rican Spanish the way native speakers really talk. Every round is built
from a popular Bad Bunny song. It has four screens:

1. **Get to know me** — George's name, what he's learning, why, and his level.
2. **What I'm studying** — paste song lyrics (or a photo/PDF of them), or use the
   "Tití Me Preguntó" sample; the app pulls out the Puerto Rican phrases and slang.
3. **Practice — "Match the Audio!"** — a clip plays in a Spanish voice; tap the
   matching Spanish + English pair. Stars for a right match, a heart lost for a
   wrong one, and a Puerto Rican tip either way.
4. **How did I do** — score, points, the Boricua badge earned, each answer,
   a focus area and the next lesson.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No accounts, no keys — the built-in mock AI
(`AI_PROVIDER=mock`, the default) answers from the files in `fixtures/`, so
everything works offline. On the "What I'm studying" screen, click
**"Use this sample ✓"** to try it with nothing to upload.

## Make it yours

- `mission.config.ts` — the learner, topic, level, question types, colors. Start here.
- `prompts/teaching-style.md` and `prompts/feedback.md` — how the AI writes, in plain words.
- `fixtures/` — what the mock AI answers. Rewrite them for your learner so the demo shows your content.
- `src/features/` — add a feature and switch it on in the config.
- `src/theme/` — the look.

### Practice as a game

Set `practice.mode: "game"` (multiple choice only) and have your Devin build
your game from your stickies — see [`src/features/game/README.md`](src/features/game/README.md).
Paste this into your team's Devin:

> Our Practice is a game. Read the game stickies on our Practice card and build
> a new game from them in `src/features/game/team/`, following
> `src/features/game/README.md`.

## Check your work

```bash
npm run check        # the submission checklist (pass it before you're done)
npm run demo:record  # records submission/demo.webm of the whole flow
```

Some files are locked ("core" — the check will tell you if one changed).
Add new things in `src/features/` or `src/app/` instead.

## Real AI (optional)

Copy `.env.example` to `.env.local`, set `AI_PROVIDER` to `gemini`,
`anthropic` or `openai`, and add the matching key. The mock works without any.
