// T19's "Match the Audio!" — words and numbers from our Practice stickies and
// the Practice prototype screens.
import { defineGameConfig } from "../core/contract";

export default defineGameConfig({
  title: "Match the Audio!",
  howToPlay: [
    "Tap the play button to hear the audio clip",
    "Choose the matching Spanish + English meaning",
    "Earn stars for each correct match",
    "Lose one heart for a wrong answer",
    "Complete all 5 questions to earn a Puerto Rican badge!",
  ],
  rightMessages: ["¡Wepa!", "¡Eso es!", "¡Brutal!"],
  wrongMessages: ["¡Ay, bendito!", "¡Casi, casi!"],
  gameOverMessage: "¡Ay, bendito! Out of hearts — your answers so far still count.",
  finishedMessage: "¡Wepa! You matched every clip.",
  lives: 3,
  points: { right: 30, comboBonus: 0 },
  difficulty: "easy",
  colors: {
    background: "#F5F5F0",
    primary: "#00843D",
    secondary: "#FFFFFF",
    right: "#00843D",
    wrong: "#CE1126",
    text: "#1A1A1A",
  },
  addedRules: [
    "The clip plays once by itself; tap ▶ to hear it again",
    "Only your first tap is graded; Try Again is for practice",
    "Out of hearts ends the round",
  ],
});
