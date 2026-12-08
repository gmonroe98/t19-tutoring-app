import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/ui";
import { getProfile } from "@/lib/store";
import { mission } from "@mission";
import { MaterialForm } from "./MaterialForm";
import { useSample } from "./actions";

export const metadata: Metadata = { title: "What I'm studying" };

// Screen 2 of 4: the material to practice from — pasted lyrics and/or photos
// or a PDF of them, or the bundled Bad Bunny sample.
export default function NewSessionPage() {
  return (
    <Suspense
      fallback={
        <PageShell step={2} title={mission.material.prompt}>
          <p className="text-ink-muted">Loading…</p>
        </PageShell>
      }
    >
      <MaterialScreen />
    </Suspense>
  );
}

async function MaterialScreen() {
  const profile = await getProfile();
  if (!profile) redirect("/onboard");
  return (
    <PageShell
      step={2}
      back={{ href: "/onboard" }}
      learnerName={profile.learnerName}
      title={mission.material.prompt}
      intro="Upload audio or paste lyrics — dialect is everything"
    >
      <MaterialForm
        kinds={mission.material.kinds}
        sample={
          <div className="rounded-card border-l-4 border-accent bg-surface p-4 shadow-card">
            <p className="mb-2 font-bold text-ink">Sample: Bad Bunny – &apos;Tití Me Preguntó&apos;</p>
            <p className="mb-3 text-sm leading-relaxed text-ink-muted italic">
              &quot;Yo no me voy a enamorar, que yo sé que eso duele / Pero si me enamoro, que sea de alguien que me quiera de verdad&quot;
            </p>
            <Waveform />
            <ul className="mb-3 flex flex-wrap gap-1.5">
              {["Puerto Rican dialect", "Reggaetón", "Intermediate"].map((t) => (
                <li key={t} className="rounded-full bg-page px-2.5 py-0.5 text-[11px] text-ink-muted">
                  {t}
                </li>
              ))}
            </ul>
            <form action={useSample}>
              <button
                type="submit"
                data-step="use-sample"
                className="h-12 w-full rounded-control border-2 border-accent bg-surface font-bold text-accent transition-colors hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Use this sample ✓
              </button>
            </form>
          </div>
        }
      />
    </PageShell>
  );
}

const BARS = [12, 20, 14, 26, 18, 10, 22, 16, 24, 8, 18, 22, 10, 16, 20, 8, 14, 24, 10, 18];

function Waveform() {
  return (
    <div aria-hidden className="mb-3 flex h-7 items-end gap-[3px]">
      {BARS.map((h, i) => (
        <span key={i} className="w-1 rounded-sm bg-accent" style={{ height: h }} />
      ))}
    </div>
  );
}
