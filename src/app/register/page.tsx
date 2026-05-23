"use client";

import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  FileText,
  MapPin,
  ShieldCheck,
  UploadCloud,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteLogo } from "@/components/site-logo";
import {
  getFirebaseAuthErrorMessage,
  registerMaid,
} from "@/lib/maid-auth";

const skills = [
  "Deep cleaning",
  "Kitchen detailing",
  "Bathroom sanitization",
  "Laundry support",
  "Move-in cleaning",
  "Daily housekeeping",
];

export default function RegisterPage() {
  const router = useRouter();
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function toggleSkill(skill: string) {
    setSelectedSkills((current) =>
      current.includes(skill)
        ? current.filter((item) => item !== skill)
        : [...current, skill],
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);

    try {
      await registerMaid({
        about: String(formData.get("about") ?? ""),
        city: String(formData.get("city") ?? ""),
        email: String(formData.get("email") ?? ""),
        fullName: String(formData.get("fullName") ?? ""),
        mobile: String(formData.get("mobile") ?? ""),
        password: String(formData.get("password") ?? ""),
        services: selectedSkills,
        zipCode: String(formData.get("zipCode") ?? ""),
      });

      router.push("/dashboard");
    } catch (error) {
      setErrorMessage(getFirebaseAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <AccountHeader />

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_390px]">
        <form
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:p-8"
          onSubmit={handleSubmit}
        >
          <div className="mb-8">
            <p className="text-sm font-semibold text-emerald-700">
              Maid registration
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              Create your SpeedyMaids partner profile
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
              These fields become the base profile for login, dashboard data,
              and the public job page after approval.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Full name" name="fullName" required />
            <Field label="Mobile number" name="mobile" required />
            <Field label="Email" name="email" required type="email" />
            <Field label="Password" name="password" required type="password" />
            <Field label="Primary service city" name="city" required />
            <Field label="Primary zip code" name="zipCode" required />
          </div>

          <div className="mt-8">
            <label className="text-sm font-semibold text-slate-700">
              About your service
            </label>
            <textarea
              className="mt-2 min-h-32 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              name="about"
              required
            />
          </div>

          <div className="mt-8">
            <p className="text-sm font-semibold text-slate-700">
              Services you provide
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((skill) => {
                const active = selectedSkills.includes(skill);

                return (
                  <button
                    className={`flex min-h-12 items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm font-semibold transition ${
                      active
                        ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                    key={skill}
                    onClick={() => toggleSkill(skill)}
                    type="button"
                  >
                    {skill}
                    {active ? <Check size={17} /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <UploadBox title="Identity proof" />
            <UploadBox title="Certificate or background check" />
          </div>

          {errorMessage ? (
            <div className="mt-8 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {errorMessage}
            </div>
          ) : null}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Creating account..." : "Submit registration"}
              <ArrowRight size={18} />
            </button>
            <Link
              className="inline-flex h-12 items-center justify-center rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              href="/login"
            >
              Already registered?
            </Link>
          </div>
        </form>

        <aside className="space-y-4">
          {[
            ["Account", "Used for Firebase Auth login after approval.", UserRound],
            ["Service area", "Powers marketplace search by city and zip.", MapPin],
            ["Documents", "Feeds the verification checklist dashboard.", FileText],
            ["Storefront", "Creates an SEO profile for customer Job.", BriefcaseBusiness],
          ].map(([title, body, Icon]) => (
            <article
              className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
              key={title as string}
            >
              <div className="flex items-start gap-4">
                <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700">
                  <Icon size={21} />
                </div>
                <div>
                  <h2 className="font-semibold">{title as string}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {body as string}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </aside>
      </section>
    </main>
  );
}

function Field({
  label,
  name,
  required = false,
  type = "text",
}: {
  label: string;
  name: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input
        className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
        name={name}
        required={required}
        type={type}
      />
    </label>
  );
}

function UploadBox({ title }: { title: string }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center">
      <UploadCloud className="mx-auto text-slate-400" size={28} />
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        Documents are reviewed by admin before profile approval.
      </p>
    </div>
  );
}

function AccountHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
        <SiteLogo size="sm" />
        <Link
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          href="/login"
        >
          <ShieldCheck size={16} />
          Login
        </Link>
      </div>
    </header>
  );
}
