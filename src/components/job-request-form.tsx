"use client";

import { CalendarCheck, Phone, ShieldCheck } from "lucide-react";
import { useState } from "react";

type JobRequestFormProps = {
  defaultCity?: string;
  defaultService?: string;
  defaultZip?: string;
  requestedMaidId?: string;
  requestedMaidName?: string;
  source: "main_page" | "maid_profile";
};

type FormState = {
  bookingHours: number;
  customerName: string;
  customerPhone: string;
  scheduledDate: string;
  service: string;
  serviceAddress: string;
  serviceCity: string;
  serviceZip: string;
};

export function JobRequestForm({
  defaultCity = "",
  defaultService = "Deep cleaning",
  defaultZip = "",
  requestedMaidId,
  requestedMaidName,
  source,
}: JobRequestFormProps) {
  const [form, setForm] = useState<FormState>({
    bookingHours: 3,
    customerName: "",
    customerPhone: "",
    scheduledDate: "",
    service: defaultService,
    serviceAddress: "",
    serviceCity: defaultCity,
    serviceZip: defaultZip,
  });
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(field: keyof FormState, value: string) {
    setForm((current) => ({
      ...current,
      [field]: field === "bookingHours" ? Math.max(3, Number(value)) : value,
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/jobs", {
        body: JSON.stringify({
          ...form,
          requestedMaidId,
          requestedMaidName,
          source,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });

      const result = (await response.json()) as {
        customerPortalUrl?: string;
        error?: string;
        jobId?: string;
      };

      if (!response.ok) {
        throw new Error(result.error ?? "Could not submit job request.");
      }

      setForm((current) => ({
        ...current,
        customerName: "",
        customerPhone: "",
        scheduledDate: "",
        serviceAddress: "",
      }));
      setMessage(
        requestedMaidName
          ? `Job request sent to ${requestedMaidName}. Customer portal: ${result.customerPortalUrl}`
          : `Job request added to the local maid pool. Customer portal: ${result.customerPortalUrl}`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not submit job request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      className="rounded-lg bg-white p-5 text-slate-950 shadow-xl"
      onSubmit={handleSubmit}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-emerald-700">Book now</p>
          <h2 className="mt-1 text-2xl font-semibold">
            Request a cleaning slot
          </h2>
        </div>
        <CalendarCheck className="text-slate-400" size={25} />
      </div>

      <div className="mt-6 space-y-4">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            Customer name
          </span>
          <input
            className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            onChange={(event) => updateField("customerName", event.target.value)}
            required
            value={form.customerName}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            Mobile number
          </span>
          <input
            className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            onChange={(event) => updateField("customerPhone", event.target.value)}
            required
            value={form.customerPhone}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            Preferred date
          </span>
          <input
            className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            onChange={(event) => updateField("scheduledDate", event.target.value)}
            required
            type="date"
            value={form.scheduledDate}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            Booking hours
          </span>
          <input
            className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            min={3}
            onChange={(event) => updateField("bookingHours", event.target.value)}
            required
            type="number"
            value={form.bookingHours}
          />
          <span className="mt-1 block text-xs font-semibold text-slate-500">
            Minimum booking is 3 hours. Maid payout uses the admin hourly rate.
          </span>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Service city
            </span>
            <input
              className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              onChange={(event) => updateField("serviceCity", event.target.value)}
              required
              value={form.serviceCity}
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Service zip code
            </span>
            <input
              className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
              onChange={(event) => updateField("serviceZip", event.target.value)}
              required
              value={form.serviceZip}
            />
          </label>
        </div>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            Service needed
          </span>
          <input
            className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            onChange={(event) => updateField("service", event.target.value)}
            required
            value={form.service}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">
            Address and service requirement
          </span>
          <textarea
            className="min-h-24 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            onChange={(event) =>
              updateField("serviceAddress", event.target.value)
            }
            required
            value={form.serviceAddress}
          />
        </label>
      </div>

      <button
        className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
        disabled={isSubmitting}
        type="submit"
      >
        <Phone size={18} />
        {isSubmitting ? "Sending..." : "Send job request"}
      </button>
      <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-3 text-xs font-semibold text-slate-600">
        <ShieldCheck size={16} />
        {requestedMaidName
          ? "This request starts with the selected maid, then can move to the pool."
          : "This request goes to all active maids serviceable in this area."}
      </div>
      {message ? (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
          {message}
        </p>
      ) : null}
    </form>
  );
}
