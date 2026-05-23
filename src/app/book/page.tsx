import { ArrowLeft, BadgeCheck, Users } from "lucide-react";
import Link from "next/link";
import { JobRequestForm } from "@/components/job-request-form";
import { SiteLogo } from "@/components/site-logo";

export default function BookCleaningPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
          <SiteLogo size="sm" />
          <Link
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            href="/"
          >
            <ArrowLeft size={16} />
            Home
          </Link>
        </div>
      </header>

      <section className="bg-slate-950 px-4 py-10 text-white md:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,1fr)_430px]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-emerald-200 ring-1 ring-white/10">
              <BadgeCheck size={17} />
              Open maid pool
            </div>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
              Request cleaning help from serviceable maids in your area.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              Submit one job request with your city and zip code. Active maids
              who service that area can accept it, and once accepted it is
              removed from every other maid dashboard.
            </p>
            <div className="mt-8 flex max-w-xl items-start gap-3 rounded-lg border border-white/10 bg-white/10 p-4 text-sm leading-6 text-slate-200">
              <Users className="mt-0.5 shrink-0 text-emerald-300" size={20} />
              Jobs created here go straight into the open pool instead of one
              specific maid profile.
            </div>
          </div>

          <JobRequestForm
            defaultCity="Delhi"
            defaultZip="110001"
            source="main_page"
          />
        </div>
      </section>
    </main>
  );
}
