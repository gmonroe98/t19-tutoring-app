// Your mission, in one file. This is the first place to personalize: who the
// app is for, what they're learning, what the practice looks like, and which
// features (src/features/) are turned on. Nothing here needs a restart beyond
// the usual dev-server reload.

export type Level = "beginner" | "intermediate" | "advanced";
export type QuestionType = "multiple_choice" | "fill_in" | "short_answer" | "scenario" | "flashcard";
export type MaterialKind = "text" | "photo" | "pdf";
export type FeedbackTone = "encouraging" | "direct" | "playful";
/** "quiz": the question form. "game": the team's game from src/features/game/team/ (multiple choice only). */
export type PracticeMode = "quiz" | "game";

export interface MissionConfig {
  appName: string;
  tagline: string;
  learner: { name: string; persona: string; goal: string }; // screen 1
  topic: string;
  level: Level; // screen 1
  material: { kinds: MaterialKind[]; prompt: string; examples: string }; // screen 2
  practice: { questionTypes: QuestionType[]; count: number; mode?: PracticeMode }; // screen 3
  feedback: { tone: FeedbackTone }; // screen 4
  features: string[]; // ids from src/features
  theme: { accent: string; headingFont?: string };
}

export const mission: MissionConfig = {
  appName: "BoricuaLearn",
  tagline: "Learn to understand Puerto Rican Spanish, one song at a time.",
  learner: {
    name: "George",
    persona: "an adult native English speaker whose Spanish is very 'American scholastic' and who has trouble understanding Puerto Rican dialect",
    goal: "I want to connect with Puerto Rican culture and understand native speakers",
  },
  topic: "Puerto Rican dialect Spanish",
  level: "intermediate",
  material: {
    kinds: ["text", "photo", "pdf"],
    prompt: "What are you studying?",
    examples: "Paste the lyrics of a popular Bad Bunny song, or browse for a photo or PDF of them",
  },
  practice: {
    questionTypes: ["multiple_choice"],
    count: 5,
    mode: "game", // "Match the Audio!": src/features/game/team/
  },
  feedback: { tone: "playful" },
  features: [],
  theme: { accent: "#00843D", headingFont: "Arial" },
};
