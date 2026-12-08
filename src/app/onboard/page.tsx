import type { Metadata } from "next";
import { Suspense } from "react";
import { Button, Card, PageShell, TextField } from "@/components/ui";
import { mission } from "@mission";
import { getProfile } from "@/lib/store";
import { saveOnboarding } from "./actions";

export const metadata: Metadata = { title: "Get to know me" };

const LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

// Screen 1 of 4: who the app is for. Prefilled from mission.config.ts; saved
// to data/profile.json. Home redirects here until it's done.
export default function OnboardPage() {
  return (
    <Suspense
      fallback={
        <PageShell step={1} title="Tell us about yourself">
          <p className="text-ink-muted">Loading…</p>
        </PageShell>
      }
    >
      <OnboardScreen />
    </Suspense>
  );
}

async function OnboardScreen() {
  const profile = await getProfile();
  const defaults = {
    name: profile?.learnerName ?? mission.learner.name,
    persona: profile?.persona ?? mission.learner.persona,
    goal: profile?.goal ?? mission.learner.goal,
    topic: profile?.topic ?? mission.topic,
    level: (profile?.level ?? mission.level) as string,
  };

  return (
    <PageShell step={1} title="Tell us about yourself" learnerName={defaults.name}>
      <form action={saveOnboarding} className="grid gap-5">
        <input type="hidden" name="persona" value={defaults.persona} />
        <Card className="grid gap-4">
          <TextField label="Name" name="name" required maxLength={40} defaultValue={defaults.name} autoComplete="off" />
          <TextField label="What are you learning?" name="topic" maxLength={120} defaultValue={defaults.topic} autoComplete="off" />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="goal" className="field-label">
              Why are you learning?
            </label>
            <textarea
              id="goal"
              name="goal"
              rows={3}
              maxLength={200}
              defaultValue={defaults.goal}
              className="resize-none rounded-control border border-line bg-surface-muted px-3 py-3 text-ink focus:border-accent"
            />
          </div>
        </Card>

        <Card className="grid gap-3">
          <fieldset className="grid gap-3">
            <legend className="field-label mb-3">Your level</legend>
            <div className="flex gap-2">
              {LEVELS.map((l) => (
                <label
                  key={l.value}
                  className="flex-1 cursor-pointer rounded-full border border-line bg-surface py-3 text-center text-sm font-bold text-ink-muted has-checked:border-accent has-checked:bg-accent has-checked:text-accent-ink has-focus-visible:outline-2 has-focus-visible:outline-focus"
                >
                  <input type="radio" name="level" value={l.value} defaultChecked={defaults.level === l.value} className="sr-only" />
                  {l.label}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-sm leading-relaxed text-ink-muted">You know some Spanish already — Intermediate is a great starting point!</p>
        </Card>

        <div className="flex justify-center py-1">
          <div className="flex items-center gap-3 rounded-card bg-surface px-5 py-4 shadow-card">
            <span className="rounded-[12px_12px_12px_4px] border-2 border-accent bg-accent-soft px-2 py-2.5 text-[15px] font-bold text-accent">¡Wepa!</span>
            <span className="text-sm text-ink">You&apos;re on your way to speaking like a true Boricua!</span>
          </div>
        </div>

        <Button type="submit" size="lg" data-step="save-profile" className="h-13 w-full">
          Save &amp; Continue →
        </Button>
      </form>
    </PageShell>
  );
}
