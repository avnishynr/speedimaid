"use client";

import { useState } from "react";

type JobRecord = {
  completionRequest?: {
    status?: "pending" | "approved";
  } | null;
  status?: string;
};

export function CompletionApproval({
  job,
  jobId,
}: {
  job: JobRecord;
  jobId: string;
}) {
  const [message, setMessage] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const isPending = job.completionRequest?.status === "pending";
  const isCompleted =
    job.status === "completed" || job.completionRequest?.status === "approved";

  async function approve() {
    setMessage("");
    setIsApproving(true);

    try {
      const response = await fetch(`/api/jobs/${jobId}/approve-completion`, {
        method: "POST",
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Could not approve completion.");
      }

      setMessage("Job marked completed. Refresh to see updated status.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not approve completion.",
      );
    } finally {
      setIsApproving(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-emerald-700">Completion</p>
      <h2 className="mt-1 text-xl font-semibold">Job completion approval</h2>
      {isPending ? (
        <>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            The maid has marked this job as complete. Approve it to finalize
            the job status.
          </p>
          <button
            className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            disabled={isApproving}
            onClick={approve}
            type="button"
          >
            {isApproving ? "Approving..." : "Accept as complete"}
          </button>
        </>
      ) : (
        <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600 ring-1 ring-slate-200">
          {isCompleted
            ? "This job has been accepted as completed."
            : "No completion request yet."}
        </p>
      )}
      {message ? (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
          {message}
        </p>
      ) : null}
    </section>
  );
}
