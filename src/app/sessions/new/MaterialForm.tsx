"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button, Notice } from "@/components/ui";
import { mission } from "@mission";
import { MAX_FILES, MAX_PAGES, PrepError, preparePages } from "@/lib/upload/prepare";
import { saveMaterial, startSession } from "./actions";

const ACCEPTS: Record<string, string> = {
  photo: "image/jpeg,image/png,image/webp,image/heic,image/heif",
  pdf: "application/pdf",
};

type Status = { kind: "idle" } | { kind: "working"; message: string } | { kind: "error"; message: string };

export function MaterialForm({ kinds, sample }: { kinds: string[]; sample?: ReactNode }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const working = status.kind === "working";
  const allowText = kinds.includes("text");
  const fileKinds = kinds.filter((k) => k !== "text");
  const accept = fileKinds.flatMap((k) => (ACCEPTS[k] ?? "").split(",")).filter(Boolean).join(",");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = String(form.get("text") ?? "").trim();
    if (!text && !files.length) {
      return setStatus({ kind: "error", message: "Paste some lyrics or browse for a photo or PDF of them first." });
    }

    let sessionId: string | undefined;
    try {
      setStatus({ kind: "working", message: "Starting the session…" });
      const started = await startSession();
      if ("error" in started) throw new PrepError(started.error);
      sessionId = started.sessionId;

      let pageCount = 0;
      if (files.length) {
        const pages = await preparePages(files, (done, total) =>
          setStatus({ kind: "working", message: `Preparing files (${Math.min(done + 1, total)} of ${total})…` }),
        );
        for (const [i, page] of pages.entries()) {
          setStatus({ kind: "working", message: `Uploading page ${i + 1} of ${pages.length}…` });
          const res = await fetch(`/api/sessions/${sessionId}/pages/${i + 1}`, {
            method: "POST",
            headers: { "Content-Type": "image/jpeg" },
            body: page.blob,
          });
          if (!res.ok) throw new PrepError(`Page ${i + 1} (${page.label}) didn't upload. Check your connection and try again.`);
        }
        pageCount = pages.length;
      }

      setStatus({ kind: "working", message: "Saving…" });
      const saved = await saveMaterial({ sessionId, text, pageCount });
      if ("error" in saved) throw new PrepError(saved.error);
    } catch (e) {
      const message = e instanceof PrepError ? e.message : "Something went wrong. Please try again.";
      setStatus({ kind: "error", message });
      return;
    }
    router.push(`/sessions/${sessionId}/material`);
  }

  return (
    <div className="grid gap-4">
      <form id="material-form" onSubmit={onSubmit} className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-ink-muted/40 bg-surface px-4 py-6">
        <MicIcon />
        <label htmlFor="text" className="text-center text-sm text-ink-muted">
          Drop an audio clip or paste lyrics here
        </label>
        {allowText && (
          <textarea
            id="text"
            name="text"
            rows={4}
            disabled={working}
            placeholder={mission.material.examples}
            className="w-full rounded-control border border-line bg-surface-muted px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent"
          />
        )}
        {fileKinds.length > 0 && (
          <>
            <label className="cursor-pointer rounded-lg border border-accent px-4 py-2 text-xs font-bold text-accent has-focus-visible:outline-2 has-focus-visible:outline-focus">
              Browse files
              <input
                id="files"
                type="file"
                multiple
                accept={accept}
                disabled={working}
                onChange={(e) => {
                  setFiles(Array.from(e.target.files ?? []).slice(0, MAX_FILES));
                  setStatus({ kind: "idle" });
                }}
                className="sr-only"
              />
            </label>
            <p className="text-center text-xs text-ink-muted">
              Lyrics as {[fileKinds.includes("photo") ? "a photo or screenshot" : "", fileKinds.includes("pdf") ? "a PDF" : ""].filter(Boolean).join(" or ")}; up to {MAX_FILES} files, {MAX_PAGES} pages.
            </p>
            {files.length > 0 && (
              <ul className="text-sm text-ink-muted">
                {files.map((f) => (
                  <li key={f.name + f.size}>• {f.name}</li>
                ))}
              </ul>
            )}
          </>
        )}
        {status.kind === "error" && <Notice tone="danger" className="w-full">{status.message}</Notice>}
        {status.kind === "working" && <Notice className="w-full">{status.message}</Notice>}
      </form>

      {sample && (
        <>
          <div className="flex items-center gap-3">
            <span className="flex-1 border-b border-line" />
            <span className="text-xs font-bold text-ink-muted">OR</span>
            <span className="flex-1 border-b border-line" />
          </div>
          {sample}
        </>
      )}

      <p className="px-2 text-center text-xs text-ink-muted">We&apos;ll pull out key dialect phrases and slang for you to practice</p>
      <Button type="submit" form="material-form" size="lg" disabled={working} className="w-full">
        {working ? "Working…" : "Start Practice →"}
      </Button>
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-7 text-accent" fill="currentColor">
      <path d="M12 14a3 3 0 003-3V5a3 3 0 10-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.9V21h2v-3.1A7 7 0 0019 11z" />
    </svg>
  );
}
