import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, PageShell } from "@/components/ui";
import { mission } from "@mission";
import { getProfile, getSession, type Session } from "@/lib/store";
import { features } from "@/features";
import gameConfig from "@/features/game/team/game.config";
import { EvaluatingAnswers } from "./EvaluatingAnswers";
import { tryNewSet } from "./actions";

export const metadata: Metadata = { title: "How did I do" };

type Question = Session["practice"]["questions"][number];

// Screen 4 of 4: how each answer went, an overall summary, the badge earned,
// and what to practice next.
export default function ResultsPage({ params }: PageProps<"/sessions/[id]/results">) {
  return (
    <Suspense
      fallback={
        <PageShell step={4} title="How did I do">
          <p className="text-ink-muted">Loading…</p>
        </PageShell>
      }
    >
      {params.then(({ id }) => <Results id={id} />)}
    </Suspense>
  );
}

/** "¿Qué es la que hay? — What's up?" → Spanish and English halves. */
function pair(text: string): { es: string; en: string } {
  const [es, ...rest] = text.split(" — ");
  return { es: es.trim(), en: rest.join(" — ").trim() };
}

function choiceText(q: Question, letter: string | undefined): string {
  const answer = letter?.trim() ?? "";
  if (!answer) return "(no answer)";
  return q.choices?.[answer] ?? answer;
}

/** Puerto Rican badges by how many were right on the first try. */
function badgeFor(right: number, total: number): string {
  if (right === total) return "Boricua Pro";
  if (right >= Math.ceil(total * 0.6)) return "Boricua Beginner";
  return "Boricua Greeter";
}

async function Results({ id }: { id: string }) {
  const [session, profile] = await Promise.all([getSession(id), getProfile()]);
  if (!session) notFound();
  if (session.practice.status !== "ready") redirect(`/sessions/${id}/practice`);
  const name = (profile?.learnerName || mission.learner.name).trim().split(/\s+/)[0];
  const { results } = session;
  const ready = results.status === "ready";
  const questions = [...session.practice.questions].sort((a, b) => a.position - b.position);
  const byId = new Map(results.items.map((i) => [i.question_id, i]));
  const right = questions.filter((q) => byId.get(q.id)?.result === "right").length;
  const points = right * gameConfig.points.right;
  const [focus, ...more] = results.next_steps;
  const nextLesson = more.length > 0 ? more[more.length - 1] : null;
  const tips = more.slice(0, -1);
  const resultsFeatures = features.filter((f) => f.Results);

  return (
    <PageShell step={4} back={{ href: `/sessions/${id}/practice` }} learnerName={name}>
      {!ready ? (
        <EvaluatingAnswers sessionId={id} status={results.status} error={results.error} />
      ) : (
        <div className="grid gap-5">
          <section className="rounded-card bg-accent p-5 text-accent-ink" data-step="results-summary">
            <h1 className="mb-1 text-lg font-bold text-accent-ink">¡Buen trabajo, {name}!</h1>
            <p className="mb-2 text-[2rem] leading-tight font-bold">
              {right} out of {questions.length} correct
            </p>
            <p className="mb-3">
              <span aria-hidden>{"⭐".repeat(right)} </span>
              {points} points
            </p>
            <div className="flex items-center gap-3 rounded-control bg-white/15 px-4 py-3">
              <span aria-hidden className="grid size-11 place-items-center text-2xl">
                🛡️
              </span>
              <div>
                <p className="text-sm font-bold text-gold">{badgeFor(right, questions.length)}</p>
                <p className="text-xs">Badge earned!</p>
              </div>
            </div>
          </section>

          {resultsFeatures.map((f) => (f.Results ? <f.Results key={f.id} session={session} /> : null))}

          <section className="rounded-card bg-surface p-4 shadow-card">
            <h2 className="mb-3 text-base font-bold text-ink">Your answers</h2>
            <ol>
              {questions.map((q) => {
                const item = byId.get(q.id);
                const ok = item?.result === "right";
                const correct = pair(choiceText(q, q.answer));
                return (
                  <li key={q.id} className="flex items-start gap-3 border-b border-line py-3 first:pt-0 last:border-0 last:pb-0">
                    <span className="mt-0.5 text-lg" aria-label={ok ? "Right" : "Not yet"}>
                      {ok ? "✅" : "❌"}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink">
                        Q{q.position}: {correct.es}
                      </p>
                      {correct.en && <p className="text-sm text-ink-muted">→ {correct.en}</p>}
                      {!ok && <p className="mt-1 text-xs text-danger">Your answer: {pair(choiceText(q, item?.learner_answer)).es}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {focus && (
            <section className="rounded-card border-l-4 border-accent bg-surface p-4 shadow-card">
              <p className="mb-2 text-sm font-bold text-ink">🎯 Focus area: {focus}</p>
              {tips.map((t) => (
                <p key={t} className="mb-2 text-sm text-ink-muted">
                  {t}
                </p>
              ))}
              {nextLesson && <p className="text-sm font-bold text-accent">Next lesson: {nextLesson}</p>}
            </section>
          )}

          <section className="rounded-card bg-surface p-4 text-center shadow-card">
            <p className="text-ink">
              ¡Tú puedes, {name}! {results.summary}
            </p>
          </section>

          <form action={tryNewSet.bind(null, id)}>
            <Button type="submit" size="lg" className="w-full">
              Practice Again →
            </Button>
          </form>
        </div>
      )}
    </PageShell>
  );
}
