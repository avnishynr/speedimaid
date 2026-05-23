"use client";

import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { SiteLogo } from "@/components/site-logo";
import { getFirebaseAuthErrorMessage, loginMaid } from "@/lib/maid-auth";
import { db } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);

    try {
      const user = await loginMaid(
        String(formData.get("email") ?? ""),
        String(formData.get("password") ?? ""),
      );
      const profileSnap = await getDoc(doc(db, "users", user.uid));
      const profile = profileSnap.data();
      const nextPath = new URLSearchParams(window.location.search).get("next");

      if (nextPath === "/admin" && profile?.userType !== "admin") {
        setErrorMessage("This account does not have admin access.");
        return;
      }

      router.push(
        nextPath || (profile?.userType === "admin" ? "/admin" : "/dashboard"),
      );
    } catch (error) {
      setErrorMessage(getFirebaseAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10 text-slate-950">
      <section className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-8">
          <SiteLogo size="sm" />
          <p className="mt-2 text-sm font-semibold text-slate-700">
            Maid Login
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-emerald-700">
            Partner access
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Login to view your dashboard
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Enter your account details to open earnings, hours, jobs, and
            profile tools.
          </p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">Email</span>
            <input
              className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              name="email"
              required
              type="email"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">
              Password
            </span>
            <input
              className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              name="password"
              required
              type="password"
            />
          </label>

          {errorMessage ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {errorMessage}
            </div>
          ) : null}

          <button
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Logging in..." : "Login and open dashboard"}
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="mt-6 grid gap-3">
          <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
            <ShieldCheck size={17} />
            Firebase auth module is installed.
          </div>
          <Link
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            href="/register"
          >
            <LockKeyhole size={17} />
            Need a maid account?
          </Link>
        </div>
      </section>
    </main>
  );
}
