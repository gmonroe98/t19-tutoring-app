import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Card, PageShell } from "@/components/ui";
import { getProfile, getSession, pageUrl } from "@/lib/store";
import { ReadingMaterial } from "./ReadingMaterial";

export const metadata: Metadata = { title: "What I'm studying" };

// Screen 2 of 4, continued: the app reads the material, then shows its summary
// and the key ideas it will build practice from.
export default function MaterialPage({ params }: PageProps<"/sessions/[id]/material">) {
  return (
    <Suspense
      fallback={
        <PageShell step={2} title="What are you studying?">
          <p className="text-ink-muted">Loading…</p>
        </PageShell>
      }
    >
      {params.then(({ id }) => <Material id={id} />)}
    </Suspense>
  );
}

async function Material({ id }: { id: string }) {
  const [session, profile] = await Promise.all([getSession(id), getProfile()]);
  if (!session) notFound();
  const { material } = session;
  const ready = material.status === "ready";
  const pages = Array.from({ length: material.page_count }, (_, i) => i + 1);

  return (
    <PageShell
      step={2}
      back={{ href: "/sessions/new" }}
      learnerName={profile?.learnerName}
      title={material.title || "What are you studying?"}
      intro="Here are the dialect phrases and slang we pulled out for you to practice"
    >
      <div className="grid gap-5">
        {!ready ? (
          <ReadingMaterial sessionId={id} status={material.status} error={material.error} />
        ) : (
          <>
            {material.summary && (
              <div className="rounded-card bg-surface p-4 text-sm leading-relaxed text-ink shadow-card">
                <span aria-hidden>💡 </span>
                {material.summary}
              </div>
            )}
            <Card title="Key phrases" aside={`${material.key_ideas.length} to practice`}>
              <ol className="grid gap-3">
                {material.key_ideas.map((k, i) => (
                  <li key={k.id} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-ink">{i + 1}</span>
                    <span>
                      <span className="font-bold text-ink">{k.title}</span>{" "}
                      <span className="text-ink-muted">{k.explanation}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
            <ButtonLink href={`/sessions/${id}/practice`} size="lg" data-step="start-practice" className="w-full">
              Start Practice →
            </ButtonLink>
          </>
        )}

        {pages.length > 0 && (
          <Card title="Pages">
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {pages.map((n) => (
                <li key={n} className="overflow-hidden rounded-control border border-line bg-surface-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pageUrl(id, n)} alt={`Page ${n}`} className="aspect-square w-full object-contain" />
                  <p className="px-2 py-1 text-xs text-ink-muted">Page {n}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </PageShell>
  );
}
