import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Clock3,
  MapPin,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Store,
  Trophy,
  UserRoundPlus,
} from "lucide-react";
import Link from "next/link";
import { SiteLogo } from "@/components/site-logo";

const maidBenefits = [
  {
    title: "Get jobs from your service area",
    body: "Customer requests are matched by city and zip code, so available jobs show up where you can actually work.",
    icon: MapPin,
  },
  {
    title: "Earn with clear hourly payout",
    body: "Admin controls the hourly maid payout, and every accepted job shows hours and earnings before you start.",
    icon: Banknote,
  },
  {
    title: "Build a public profile",
    body: "Your SEO profile page can show your logo, tagline, level badge, services, and customer booking form.",
    icon: Store,
  },
  {
    title: "Grow through levels",
    body: "Complete more paid work and verified hours to unlock higher levels decided by admin.",
    icon: Trophy,
  },
];

const howItWorks = [
  "Register and create your maid profile.",
  "Admin reviews, approves, and activates your plan.",
  "Accept serviceable jobs from your dashboard.",
  "Track earnings, hours, level progress, and completed work.",
];

const entryCards = [
  {
    title: "Maid registration",
    body: "Create a verified maid profile with service area, documents, skills, and storefront details.",
    href: "/register",
    icon: UserRoundPlus,
  },
  {
    title: "Maid login",
    body: "Open the partner dashboard to track earnings, hours, credentials, and marketplace readiness.",
    href: "/login",
    icon: LayoutDashboard,
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
          <SiteLogo size="sm" />
          <nav className="flex items-center gap-2 text-sm font-semibold">
            <Link
              className="hidden rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 sm:inline-flex"
              href="/book"
            >
              Book cleaning
            </Link>
            <Link
              className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-white"
              href="/login"
            >
              Login
              <ArrowRight size={16} />
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid min-h-[calc(100vh-73px)] max-w-7xl items-center gap-10 px-4 py-10 md:px-8 lg:grid-cols-[minmax(0,1fr)_480px]">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
            <BadgeCheck size={17} />
            Maid partner marketplace
          </div>
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
            Join SpeedyMaids and turn your cleaning work into steady bookings.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Create your profile, get approved by admin, accept jobs in your
            service area, and track earnings, hours, levels, and customer
            requests from one dashboard.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              href="/register"
            >
              Register as maid
              <ArrowRight size={18} />
            </Link>
            <Link
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              href="/login"
            >
              View dashboard
              <LayoutDashboard size={18} />
            </Link>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              ["Live", "admin-set hourly payout"],
              ["3h", "minimum booking"],
              ["Levels", "business growth badges"],
            ].map(([value, label]) => (
              <div
                className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm"
                key={label}
              >
                <p className="text-2xl font-semibold">{value}</p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                Platform overview
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                Built for simple registration, approval, and growth.
              </h2>
            </div>
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <LayoutDashboard size={24} />
            </span>
          </div>

          <div className="mt-6 grid gap-3">
            <DashboardPreviewRow
              icon={<Banknote size={18} />}
              label="Monthly partner plan"
              value="Admin-set plan"
            />
            <DashboardPreviewRow
              icon={<Clock3 size={18} />}
              label="Minimum booking"
              value="3 hours"
            />
            <DashboardPreviewRow
              icon={<Trophy size={18} />}
              label="Level growth"
              value="Opportunity to increase business"
            />
            <DashboardPreviewRow
              icon={<ShieldCheck size={18} />}
              label="Verified maids only"
              value="Admin approval required"
            />
          </div>

          <div className="mt-6 rounded-lg bg-slate-950 p-5 text-white">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-300">Partner workflow</p>
                <h3 className="mt-1 text-xl font-semibold">Register, verify, publish</h3>
              </div>
              <span className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950">
                Overview
              </span>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
              {["Profile", "Plan", "Jobs"].map((item) => (
                <div className="rounded-lg bg-white/10 p-3 font-semibold" key={item}>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {entryCards.map((card) => (
              <Link
                className="group flex items-center gap-3 rounded-lg border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50"
                href={card.href}
                key={card.title}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700 group-hover:bg-white">
                  <card.icon size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{card.title}</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-600">
                    {card.body}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white px-4 py-12 md:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-emerald-700">
              Why maids join
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              Everything needed to get discovered, accept jobs, and grow.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {maidBenefits.map((benefit) => (
              <article
                className="rounded-lg border border-slate-200 bg-slate-50 p-5"
                key={benefit.title}
              >
                <span className="grid size-11 place-items-center rounded-lg bg-white text-slate-700 ring-1 ring-slate-200">
                  <benefit.icon size={22} />
                </span>
                <h3 className="mt-4 font-semibold">{benefit.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {benefit.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-12 md:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div>
            <p className="text-sm font-semibold text-blue-700">
              Earnings and levels
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              See your money, hours, and next upgrade goal in your dashboard.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
              Every accepted job stores booking hours, hourly payout, and total
              payout. When a job takes longer, you can request extra time and
              the customer can approve it from their portal.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                ["Minimum booking", "Customers select at least 3 hours."],
                ["Hourly payout", "Admin sets the live maid hourly rate."],
                ["Extra time", "Ask the customer to approve longer jobs."],
                ["Completed jobs", "Customer confirms completion in portal."],
              ].map(([title, body]) => (
                <div
                  className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
                  key={title}
                >
                  <p className="font-semibold">{title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  Level progress
                </p>
                <h3 className="mt-1 text-2xl font-semibold">Pro level</h3>
              </div>
              <span className="grid size-12 place-items-center rounded-lg bg-emerald-500 text-slate-950">
                <Trophy size={23} />
              </span>
            </div>
            <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full w-[64%] rounded-full bg-blue-600" />
            </div>
            <div className="mt-5 grid gap-3">
              <DashboardPreviewRow
                icon={<Banknote size={18} />}
                label="Lifetime business"
                value="$500 to next level"
              />
              <DashboardPreviewRow
                icon={<Clock3 size={18} />}
                label="Verified hours"
                value="50h to next level"
              />
              <DashboardPreviewRow
                icon={<Sparkles size={18} />}
                label="Public profile"
                value="Level badge visible"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-950 px-4 py-12 text-white md:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[420px_minmax(0,1fr)]">
          <div>
            <p className="text-sm font-semibold text-emerald-300">
              How joining works
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              A simple path from registration to paid work.
            </h2>
            <Link
              className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              href="/register"
            >
              Register now
              <ArrowRight size={18} />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {howItWorks.map((step, index) => (
              <article
                className="rounded-lg border border-white/10 bg-white/10 p-5"
                key={step}
              >
                <span className="grid size-10 place-items-center rounded-lg bg-white text-slate-950">
                  {index + 1}
                </span>
                <p className="mt-4 font-semibold">{step}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

function DashboardPreviewRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
      <span className="flex items-center gap-2 text-sm font-semibold text-slate-600">
        {icon}
        {label}
      </span>
      <span className="text-right text-sm font-semibold">{value}</span>
    </div>
  );
}
