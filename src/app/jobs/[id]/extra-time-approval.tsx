"use client";

import { useState } from "react";

type JobRecord = {
  extraTimeRequest?: {
    amount?: number;
    hours?: number;
    status?: "pending" | "approved";
  } | null;
};

export function ExtraTimeApproval({
  job,
  jobId,
}: {
  job: JobRecord;
  jobId: string;
}) {
  const [message, setMessage] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const request = job.extraTimeRequest;

  async function approve() {
    setMessage("");
    setIsApproving(true);

    try {
      const response = await fetch(`/api/jobs/${jobId}/approve-extra-time`, {
        method: "POST",
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error ?? "Could not approve extra time.");
      }

      setMessage("Extra time approved. Refresh to see updated job totals.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not approve extra time.",
      );
    } finally {
      setIsApproving(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-blue-700">Extra time</p>
      <h2 className="mt-1 text-xl font-semibold">Maid time request</h2>
      {request?.status === "pending" ? (
        <>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Maid requested{" "}
            <span className="font-semibold">{request.hours ?? 0} extra hours</span>{" "}
            for this longer job. Additional payout:{" "}
            <span className="font-semibold">
              ${Number(request.amount ?? 0).toLocaleString()}
            </span>
            .
          </p>
          <button
            className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            disabled={isApproving}
            onClick={approve}
            type="button"
          >
            {isApproving ? "Approving..." : "Approve extra time"}
          </button>
        </>
      ) : (
        <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600 ring-1 ring-slate-200">
          {request?.status === "approved"
            ? "Extra time has been approved."
            : "No extra time request yet."}
        </p>
      )}
      {message ? (
        <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 ring-1 ring-blue-100">
          {message}
        </p>
      ) : null}
    </section>
  );
}
