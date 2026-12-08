// T19's "Match the Audio!": a clip plays (the browser's Spanish voice), and
// the learner taps the Spanish + English pair that matches it. A right match
// earns stars and a Puerto Rican tip; a wrong one costs a heart and shows the
// right answer, with Try Again or Skip to Next.
import Phaser from "phaser";
import { defineGame, makeEffects, sound, type AnswerResult, type GameChoice, type GameQuestion } from "../core";

const INK = "#1A1A1A";
const MUTED = "#888888";
const GREEN = 0x00843d;
const RED = 0xce1126;
const GOLD = "#DAA520";
const LINE = 0xe8e8e8;

/** "¿Qué es la que hay? — What's up?" → Spanish and English halves. */
function pair(label: string): { es: string; en: string } {
  const [es, ...rest] = label.split(" — ");
  return { es: es.trim(), en: rest.join(" — ").trim() };
}

/** The phrase the clip says: the prompt without its "Clip N:" label. */
const phraseOf = (q: GameQuestion) => q.prompt.replace(/^\s*clip\s*\d+\s*[:.\-–—]\s*/i, "").trim();

function speak(text: string, onEnd: () => void): () => void {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  let done = false;
  const finish = () => {
    if (!done) {
      done = true;
      onEnd();
    }
  };
  const fallback = setTimeout(finish, 1200 + text.length * 90);
  if (!synth || sound.isMuted()) return () => clearTimeout(fallback);
  const u = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const voice =
    voices.find((v) => /^es[-_]PR/i.test(v.lang)) ??
    voices.find((v) => /^es[-_](US|MX|419)/i.test(v.lang)) ??
    voices.find((v) => /^es/i.test(v.lang));
  u.lang = voice?.lang ?? "es-PR";
  if (voice) u.voice = voice;
  u.rate = 0.9;
  u.onend = finish;
  u.onerror = finish;
  synth.cancel();
  synth.speak(u);
  return () => {
    clearTimeout(fallback);
    synth.cancel();
  };
}

/** Points for a right match: full on the first try, half on a retry (the wrapper's rule). */
const earnedFor = (right: number, r: AnswerResult) => (r.firstTry ? right : Math.floor(right / 2));

interface Card {
  choice: GameChoice;
  box: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  w: number;
  h: number;
  baseY: number;
  phase: number;
}

export default defineGame({
  id: "t19-match-the-audio",
  create(scene, ctx) {
    const fx = makeEffects(scene, ctx);
    const earned = (r: AnswerResult) => earnedFor(ctx.config.points.right, r);
    const { width: W, height: H, u } = ctx.layout;
    const pad = 4 * u;
    const font = ctx.theme.font;
    const text = (x: number, y: number, s: string, size: number, color = INK, bold = false, wrap?: number) =>
      scene.add
        .text(x, y, s, {
          fontFamily: font,
          fontSize: `${size}px`,
          color,
          fontStyle: bold ? "bold" : "normal",
          wordWrap: wrap ? { width: wrap, useAdvancedWrap: true } : undefined,
          align: "left",
        })
        .setResolution(1);

    const roundRect = (g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, fill: number, stroke?: number, r = 3 * u) => {
      g.fillStyle(0x000000, 0.05).fillRoundedRect(x, y + 0.5 * u, w, h, r);
      g.fillStyle(fill, 1).fillRoundedRect(x, y, w, h, r);
      if (stroke !== undefined) g.lineStyle(0.6 * u, stroke, 1).strokeRoundedRect(x, y, w, h, r);
    };

    // ---- The clip card: play button and a waveform that moves while the clip plays
    const clipH = 24 * u;
    const clipW = W - 2 * pad;
    const clip = scene.add.container(pad, pad);
    const clipBg = scene.add.graphics();
    roundRect(clipBg, 0, 0, clipW, clipH, 0xffffff);
    const playR = 6.5 * u;
    const playX = 4 * u + playR;
    const playY = 3.5 * u + playR;
    const play = scene.add.circle(playX, playY, playR, GREEN);
    const tri = scene.add.triangle(playX + 0.6 * u, playY, 0, 0, 0, 5 * u, 4.3 * u, 2.5 * u, 0xffffff);
    const bars: Phaser.GameObjects.Rectangle[] = [];
    const barBase = [12, 24, 18, 32, 28, 14, 36, 20, 30, 10, 26, 38, 16, 22, 34, 12, 28, 18, 24, 8];
    const waveX = playX + playR + 4 * u;
    const waveW = clipW - waveX - 4 * u;
    const n = barBase.length;
    for (let i = 0; i < n; i++) {
      bars.push(scene.add.rectangle(waveX + (i + 0.5) * (waveW / n), playY + 5 * u, Math.max(1, 0.9 * u), 1, GREEN).setOrigin(0.5, 1));
    }
    const caption = text(4 * u, clipH - 7 * u, "", 3.6 * u, "#666666");
    clip.add([clipBg, play, tri, ...bars, caption]);
    const hit = scene.add.zone(pad, pad, clipW, clipH).setOrigin(0).setInteractive({ useHandCursor: true });

    let playing = false;
    let stopSpeech: (() => void) | null = null;
    const playClip = () => {
      const q = ctx.question();
      if (!q) return;
      stopSpeech?.();
      playing = true;
      stopSpeech = speak(phraseOf(q), () => (playing = false));
    };
    hit.on("pointerdown", () => {
      if (!panel) playClip();
    });

    // ---- The answer cards: a 2-column grid of Spanish + English pairs
    let cards: Card[] = [];
    let busy = false;
    const answered = new Set<string>();
    const gridTop = pad + clipH + 4 * u;
    const gap = 3 * u;
    const cardW = (W - 2 * pad - gap) / 2;

    const drawCard = (c: Card, state: "idle" | "selected" | "right" | "wrong") => {
      c.bg.clear();
      const stroke = state === "selected" ? GREEN : state === "right" ? GREEN : state === "wrong" ? RED : undefined;
      const fill = state === "right" ? 0xe8f5e9 : state === "wrong" ? 0xfdecee : 0xffffff;
      roundRect(c.bg, 0, 0, c.w, c.h, fill, stroke);
    };

    const tryChoice = async (choice: GameChoice) => {
      const q = ctx.question();
      if (!q || busy || panel) return;
      busy = true;
      sound.action();
      const card = cards.find((c) => c.choice.key === choice.key);
      const r = await ctx.answer(q.id, choice.key);
      answered.add(q.id);
      busy = false;
      if (!card) return;
      if (r.correct) {
        drawCard(card, "right");
        fx.burst(card.box.x + card.w / 2, card.box.y + card.h / 2, GREEN);
        fx.popup(card.box.x + card.w / 2, card.box.y, `+${earned(r)} ⭐`, GOLD);
        scene.time.delayedCall(350, () => showPanel("right", q, choice, r));
        // Move on underneath right away; the panel stays up a moment so the learner can read it.
        scene.time.delayedCall(1200, () => {
          if (ctx.question()?.id === q.id) ctx.next();
        });
      } else {
        drawCard(card, "wrong");
        fx.shake();
        scene.time.delayedCall(350, () => showPanel("wrong", q, choice, r));
      }
    };

    const buildCards = (q: GameQuestion) => {
      cards.forEach((c) => c.box.destroy());
      const rows = Math.ceil(q.choices.length / 2);
      const cardH = Math.min(24 * u, (H - gridTop - pad - gap * (rows - 1)) / rows);
      cards = q.choices.map((choice, i) => {
        const x = pad + (i % 2) * (cardW + gap);
        const y = gridTop + Math.floor(i / 2) * (cardH + gap);
        const box = scene.add.container(x, y);
        const bg = scene.add.graphics();
        const { es, en } = pair(choice.label);
        const inner = cardW - 7 * u;
        const esText = text(3.5 * u, 3.5 * u, `${choice.key}. ${es}`, 4.4 * u, INK, true, inner);
        const enText = text(3.5 * u, 3.5 * u + esText.height + 1.2 * u, en, 3.8 * u, MUTED, false, inner);
        const tap = scene.add.rectangle(0, 0, cardW, cardH, 0xffffff, 0.001).setOrigin(0).setInteractive({ useHandCursor: true });
        tap.on("pointerdown", () => void tryChoice(choice));
        box.add([tap, bg, esText, enText]);
        const c: Card = { choice, box, bg, w: cardW, h: cardH, baseY: y, phase: i * 1.3 };
        drawCard(c, "idle");
        return c;
      });
    };

    // ---- Feedback panels for a right and a wrong match
    let panel: Phaser.GameObjects.Container | null = null;
    let panelKind: "right" | "wrong" | null = null;
    let aim = -1;
    let lingering = false;
    let tapped = false;
    const advance = () => {
      tapped = true;
      ctx.next();
    };
    let lingerTimer: Phaser.Time.TimerEvent | null = null;

    const closePanel = () => {
      lingerTimer?.remove();
      lingerTimer = null;
      lingering = false;
      panel?.destroy();
      panel = null;
      panelKind = null;
    };

    const reveal = () => {
      closePanel();
      playClip();
    };

    const button = (y: number, label: string, k: number, filled: boolean, onTap: () => void) => {
      const w = W - 2 * pad;
      const h = 11 * k;
      const c = scene.add.container(pad, y);
      const g = scene.add.graphics();
      if (filled) g.fillStyle(GREEN, 1).fillRoundedRect(0, 0, w, h, h / 2);
      else g.lineStyle(0.6 * k, GREEN, 1).strokeRoundedRect(0, 0, w, h, h / 2);
      const t = text(w / 2, h / 2, label, 4.4 * k, filled ? "#FFFFFF" : "#00843D", true).setOrigin(0.5);
      const tap = scene.add.rectangle(0, 0, w, h, 0xffffff, 0.001).setOrigin(0).setInteractive({ useHandCursor: true });
      tap.on("pointerdown", onTap);
      c.add([tap, g, t]);
      return { c, h };
    };

    const pairBox = (y: number, k: number, label: string, choice: GameChoice, color: number, fill: number) => {
      const w = W - 2 * pad;
      const { es, en } = pair(choice.label);
      const items: Phaser.GameObjects.GameObject[] = [];
      const g = scene.add.graphics();
      items.push(g);
      let cy = y + 3 * k;
      if (label) {
        const l = text(pad + 4 * k, cy, label, 3.2 * k, color === RED ? "#CE1126" : "#00843D", true);
        items.push(l);
        cy += l.height + 0.8 * k;
      }
      const a = text(pad + 4 * k, cy, es, 4.4 * k, label ? INK : "#00843D", true, w - 8 * k);
      cy += a.height + 0.6 * k;
      const b = text(pad + 4 * k, cy, en, 3.8 * k, "#555555", false, w - 8 * k);
      items.push(a, b);
      cy += b.height + 3 * k;
      if (!label) {
        a.setX(pad + w / 2).setOrigin(0.5, 0).setAlign("center");
        b.setX(pad + w / 2).setOrigin(0.5, 0).setAlign("center");
      }
      g.fillStyle(fill, 1).fillRoundedRect(pad, y, w, cy - y, 3 * k);
      g.lineStyle(0.6 * k, color, 1).strokeRoundedRect(pad, y, w, cy - y, 3 * k);
      if (label) {
        // ✕ on the learner's pick, ✓ on the right answer, in the corner
        const mx = pad + w - 5 * k;
        const my = y + 5 * k;
        g.fillStyle(color, 0.15).fillCircle(mx, my, 2.8 * k);
        g.lineStyle(0.7 * k, color, 1).beginPath();
        if (color === RED) {
          g.moveTo(mx - 1.2 * k, my - 1.2 * k).lineTo(mx + 1.2 * k, my + 1.2 * k);
          g.moveTo(mx + 1.2 * k, my - 1.2 * k).lineTo(mx - 1.2 * k, my + 1.2 * k);
        } else {
          g.moveTo(mx - 1.3 * k, my).lineTo(mx - 0.3 * k, my + 1.1 * k).lineTo(mx + 1.5 * k, my - 1.1 * k);
        }
        g.strokePath();
      }
      return { items, bottom: cy };
    };

    const tipBox = (y: number, k: number, tip: string, fill: number, stroke: number) => {
      const w = W - 2 * pad;
      const g = scene.add.graphics();
      const t = text(pad + 4 * k, y + 3 * k, `💡 ${tip}`, 3.6 * k, "#333333", false, w - 8 * k).setLineSpacing(0.6 * k);
      const h = t.height + 6 * k;
      g.fillStyle(fill, 1).fillRoundedRect(pad, y, w, h, 3 * k);
      g.lineStyle(0.3 * k, stroke, 1).strokeRoundedRect(pad, y, w, h, 3 * k);
      return { items: [g, t], bottom: y + h };
    };

    const layoutPanel = (kind: "right" | "wrong", q: GameQuestion, picked: GameChoice, r: AnswerResult, k: number) => {
      const c = scene.add.container(0, 0);
      const veil = scene.add.rectangle(0, 0, W, H, 0xf5f5f0, 0.98).setOrigin(0).setInteractive();
      c.add(veil);
      let y = 3 * k;
      const cx = W / 2;
      const iconR = 6 * k;
      const icon = scene.add.graphics();
      if (kind === "right") {
        icon.fillStyle(GREEN, 1).fillCircle(cx, y + iconR, iconR);
        icon.lineStyle(1.2 * k, 0xffffff, 1).beginPath();
        icon.moveTo(cx - 2.6 * k, y + iconR + 0.2 * k).lineTo(cx - 0.6 * k, y + iconR + 2.4 * k).lineTo(cx + 3 * k, y + iconR - 2 * k).strokePath();
      } else {
        icon.fillStyle(RED, 0.12).fillCircle(cx, y + iconR, iconR);
        icon.lineStyle(1 * k, RED, 1).beginPath();
        icon.moveTo(cx - 2.4 * k, y + iconR - 2.4 * k).lineTo(cx + 2.4 * k, y + iconR + 2.4 * k);
        icon.moveTo(cx + 2.4 * k, y + iconR - 2.4 * k).lineTo(cx - 2.4 * k, y + iconR + 2.4 * k).strokePath();
      }
      c.add(icon);
      y += 2 * iconR + 2.5 * k;
      const title = text(cx, y, kind === "right" ? "¡Wepa! That's right! 🎉" : `Not quite, ${ctx.learnerName || "amigo"}!`, 6 * k, kind === "right" ? "#00843D" : "#CE1126", true).setOrigin(0.5, 0);
      c.add(title);
      y += title.height + 3 * k;
      const right = q.choices.find((ch) => ch.key === r.rightChoice) ?? picked;
      const tip = r.explanation ?? "";
      if (kind === "right") {
        const p = pairBox(y, k, "", picked, GREEN, 0xe8f5e9);
        c.add(p.items);
        y = p.bottom + 2.5 * k;
        if (tip) {
          const t = tipBox(y, k, tip, 0xffffff, LINE);
          c.add(t.items);
          y = t.bottom + 2 * k;
        }
        const stars = text(cx, y, `+${earned(r)} ⭐`, 8 * k, GOLD, true).setOrigin(0.5, 0);
        c.add(stars);
        y += stars.height + 2 * k;
        const done = answered.size;
        const total = ctx.questions.length;
        const prog = text(pad, y, `🏅 Badge progress: ${done}/${total} questions`, 3.6 * k, "#333333", true);
        c.add(prog);
        y += prog.height + 1.2 * k;
        const seg = (W - 2 * pad - (total - 1) * 0.5 * k) / total;
        const bar = scene.add.graphics();
        for (let i = 0; i < total; i++) bar.fillStyle(i < done ? GREEN : LINE, 1).fillRect(pad + i * (seg + 0.5 * k), y, seg, 2.4 * k);
        c.add(bar);
        y += 2.4 * k + 1.2 * k;
        const note = text(pad, y, "Complete 5 questions to earn your Boricua Greeter badge!", 3 * k, "#A0A0A0");
        c.add(note);
        y += note.height + 3 * k;
        const b = button(y, ctx.questions.length === q.number ? "See my results →" : "Next Question →", k, true, () => (lingering ? reveal() : advance()));
        c.add(b.c);
        y += b.h;
      } else {
        const mine = pairBox(y, k, "Your answer", picked, RED, 0xffffff);
        c.add(mine.items);
        y = mine.bottom + 2.5 * k;
        const theirs = pairBox(y, k, "Correct answer", right, GREEN, 0xffffff);
        c.add(theirs.items);
        y = theirs.bottom + 2.5 * k;
        if (tip) {
          const t = tipBox(y, k, tip, 0xfff9e6, 0xf0e0a0);
          c.add(t.items);
          y = t.bottom + 2 * k;
        }
        const hearts = Math.max(0, ctx.lives);
        const left = text(cx, y, `${"❤️".repeat(hearts)} ${hearts} ${hearts === 1 ? "life" : "lives"} left`, 3.8 * k, "#555555").setOrigin(0.5, 0);
        c.add(left);
        y += left.height + 3 * k;
        const again = button(y, "Try Again →", k, true, () => {
          closePanel();
          cards.forEach((cd) => drawCard(cd, "idle"));
          playClip();
        });
        c.add(again.c);
        y += again.h + 2.5 * k;
        const skip = button(y, "Skip to Next →", k, false, () => ctx.next());
        c.add(skip.c);
        y += skip.h;
      }
      return { c, bottom: y + 3 * k };
    };

    const showPanel = (kind: "right" | "wrong", q: GameQuestion, picked: GameChoice, r: AnswerResult) => {
      if (ctx.question()?.id !== q.id) return;
      closePanel();
      // Lay out at full size; if it doesn't fit, lay out again a little smaller.
      let k = u;
      let built = layoutPanel(kind, q, picked, r, k);
      if (built.bottom > H) {
        built.c.destroy();
        k = (u * H) / built.bottom;
        built = layoutPanel(kind, q, picked, r, k);
      }
      panel = built.c.setDepth(50);
      panelKind = kind;
      if (kind === "right" && !ctx.reducedMotion) {
        panel.setAlpha(0);
        scene.tweens.add({ targets: panel, alpha: 1, duration: 180 });
      }
    };

    return {
      showQuestion(q) {
        busy = false;
        aim = -1;
        caption.setText(q.prompt);
        buildCards(q);
        const linger = panelKind === "right" && !tapped;
        tapped = false;
        if (linger) {
          lingering = true;
          lingerTimer = scene.time.delayedCall(2600, reveal);
          return;
        }
        closePanel();
        scene.time.delayedCall(400, playClip);
      },
      select(i) {
        if (lingering) reveal();
        if (panelKind === "wrong") {
          closePanel();
          cards.forEach((cd) => drawCard(cd, "idle"));
        }
        if (panel) return;
        aim = i;
        cards.forEach((c, j) => drawCard(c, i === j ? "selected" : "idle"));
      },
      act() {
        if (lingering) return reveal();
        if (panelKind === "right") return advance();
        if (panelKind === "wrong") {
          closePanel();
          cards.forEach((cd) => drawCard(cd, "idle"));
          aim = -1;
          return playClip();
        }
        const c = cards[aim];
        if (c) void tryChoice(c.choice);
        else playClip();
      },
      update(time) {
        // The waveform dances while the clip plays and breathes gently otherwise.
        bars.forEach((b, i) => {
          const base = barBase[i] / 38;
          const amp = playing ? 0.35 + 0.65 * Math.abs(Math.sin(time * 0.012 + i * 0.9)) : 0.85 + (ctx.reducedMotion ? 0 : 0.15 * Math.sin(time * 0.002 + i));
          b.height = Math.max(0.8 * u, base * 10 * u * amp);
          b.setSize(b.width, b.height);
        });
        play.setScale(playing && !ctx.reducedMotion ? 1 + 0.06 * Math.sin(time * 0.01) : 1);
        // Answer cards float a little, like they're listening too.
        if (!ctx.reducedMotion && !panel) cards.forEach((c) => (c.box.y = c.baseY + Math.sin(time * 0.0025 + c.phase) * 0.5 * u));
      },
      destroy() {
        stopSpeech?.();
      },
    };
  },
});
