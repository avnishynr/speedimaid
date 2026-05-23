import { CalendarCheck, Check, Clock3, DollarSign } from "lucide-react";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { SiteLogo } from "@/components/site-logo";
import { db } from "@/lib/firebase";
import { CompletionApproval } from "./completion-approval";
import { ExtraTimeApproval } from "./extra-time-approval";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

type JobRecord = {
  amount?: number;
  bookingHours?: number;
  customerName?: string;
  completionRequest?: {
    status?: "pending" | "approved";
  } | null;
  extraTimeRequest?: {
    amount?: number;
    hours?: number;
    status?: "pending" | "approved";
  } | null;
  hourlyRate?: number;
  scheduledDate?: string;
  service?: string;
  serviceAddress?: string;
  serviceCity?: string;
  serviceZip?: string;
  status?: string;
};

export default async function CustomerJobPage({ params }: PageProps) {
  const { id } = await params;
  const job = await getJob(id);

  if (!job) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
        <section className="rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-2xl font-semibold">Job not found</h1>
          <Link className="mt-4 inline-flex text-sm font-semibold" href="/">
            Back to SpeedyMaids
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 md:px-8">
          <SiteLogo size="sm" />
          <Link
            className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
            href="/book"
          >
            New booking
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-4 py-10 md:px-8">
        <p className="text-sm font-semibold text-emerald-700">
          Customer portal
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-5xl">
          Job request status
        </h1>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-semibold">{job.service}</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <InfoRow
                icon={<CalendarCheck size={18} />}
                label="Date"
                value={job.scheduledDate ?? "Not set"}
              />
              <InfoRow
                icon={<Clock3 size={18} />}
                label="Hours"
                value={`${job.bookingHours ?? 3}h`}
              />
              <InfoRow
                icon={<DollarSign size={18} />}
                label="Maid payout"
                value={`$${Number(job.amount ?? 0).toLocaleString()}`}
              />
              <InfoRow
                icon={<Check size={18} />}
                label="Status"
                value={job.status ?? "pending"}
              />
            </div>
            <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600 ring-1 ring-slate-200">
              {[job.serviceAddress, job.serviceCity, job.serviceZip]
                .filter(Boolean)
                .join(", ")}
            </div>
          </section>

          <div className="space-y-5">
            <CompletionApproval job={job} jobId={id} />
            <ExtraTimeApproval job={job} jobId={id} />
          </div>
        </div>
      </section>
    </main>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-slate-50 p-4 ring-1 ring-slate-200">
      <div className="flex items-center gap-2 text-slate-500">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="mt-2 font-semibold">{value}</p>
    </div>
  );
}

async function getJob(id: string) {
  const snapshot = await getDoc(doc(db, "jobs", id));

  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as JobRecord;
}
