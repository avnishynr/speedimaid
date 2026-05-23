import type { Metadata } from "next";
import {
  BadgeCheck,
  Check,
  Clock3,
  Home,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import Link from "next/link";
import { JobRequestForm } from "@/components/job-request-form";
import { SiteLogo } from "@/components/site-logo";

type MaidProfile = {
  about?: string;
  aboutMe?: string;
  address?: {
    city?: string;
    zip?: string;
  };
  city?: string;
  displayName?: string;
  earnings?: {
    currentMonth?: number;
    lifetime?: number;
  };
  firstName?: string;
  id?: string;
  isBlocked?: boolean;
  isPublished?: boolean;
  lastName?: string;
  logoUrl?: string;
  onboardingStatus?: string;
  services?: string[];
  subscriptionStatus?: string;
  tagline?: string;
  totalHours?: number;
  zipCode?: string;
};

type MaidLevel = {
  badgeColor: string;
  description: string;
  key: string;
  minLifetimeBusiness: number;
  minTotalHours: number;
  name: string;
};

const defaultMaidLevels: MaidLevel[] = [
  {
    badgeColor: "#64748B",
    description: "New approved maid building first jobs.",
    key: "starter",
    minLifetimeBusiness: 0,
    minTotalHours: 0,
    name: "Starter",
  },
  {
    badgeColor: "#10B981",
    description: "Reliable maid with consistent job completion.",
    key: "pro",
    minLifetimeBusiness: 500,
    minTotalHours: 50,
    name: "Pro",
  },
  {
    badgeColor: "#2563EB",
    description: "Top-performing maid with strong business history.",
    key: "elite",
    minLifetimeBusiness: 1500,
    minTotalHours: 150,
    name: "Elite",
  },
];

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const maid = await getMaidBySlug(slug);
  const name = getMaidName(maid) || "SpeedyMaids Partner";
  const city = maid?.city || maid?.address?.city || "your area";
  const zip = maid?.zipCode || maid?.address?.zip || "";

  return {
    title: `${name} | Home Cleaning Maid in ${city}`,
    description: `Book ${name} for verified home cleaning, deep cleaning, and housekeeping services in ${city} ${zip}.`,
    alternates: {
      canonical: `/maids/${slug}`,
    },
    openGraph: {
      title: `${name} | Verified Home Cleaning`,
      description: `Customer job page for ${name}, serving ${city} ${zip}.`,
      type: "profile",
    },
  };
}

export default async function MaidProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const [maid, maidLevels] = await Promise.all([
    getMaidBySlug(slug),
    getMaidLevels(),
  ]);
  const isBookable =
    maid?.isBlocked !== true &&
    maid?.isPublished === true &&
    maid?.onboardingStatus === "ACTIVE" &&
    maid?.subscriptionStatus === "active";

  if (!maid || !isBookable) {
    return <UnavailableProfile slug={slug} maid={maid} />;
  }

  const name = getMaidName(maid);
  const currentLevel = getMaidLevel(maid, maidLevels);
  const city = maid.city || maid.address?.city || "Delhi";
  const zip = maid.zipCode || maid.address?.zip || "";
  const services = maid.services?.length
    ? maid.services
    : ["Deep cleaning", "Kitchen detailing", "Bathroom sanitization"];
  const about =
    maid.tagline ||
    maid.about ||
    maid.aboutMe ||
    `Book verified home cleaning and housekeeping support from ${name}.`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name,
    address: {
      "@type": "PostalAddress",
      addressLocality: city,
      postalCode: zip,
      addressCountry: "IN",
    },
    makesOffer: services.map((service) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: service,
      },
    })),
  };

  return (
    <main className="bg-white text-slate-950">
      <script
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        type="application/ld+json"
      />
      <ProfileHeader />

      <section className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:px-8 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-emerald-200">
              <BadgeCheck size={17} />
              Verified SpeedyMaids partner
            </div>
            <div
              className="mb-5 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/15"
              style={{ backgroundColor: currentLevel.badgeColor || "#2563EB" }}
            >
              <Star size={17} />
              {currentLevel.name} level
            </div>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
              {name}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              {about}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <InfoPill icon={<Star size={17} />} text="Verified profile" />
              <InfoPill icon={<MapPin size={17} />} text={`${city} ${zip}`} />
              <InfoPill
                icon={<Clock3 size={17} />}
                text={`${maid.totalHours ?? 0} verified hours`}
              />
              <InfoPill
                icon={<BadgeCheck size={17} />}
                text={`$${Number(
                  maid.earnings?.lifetime ?? 0,
                ).toLocaleString()} business`}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-lg bg-white p-5 shadow-xl">
              <img
                alt={`${name} logo`}
                className="max-h-28 w-full object-contain"
                src={maid.logoUrl || "/speedymaids-logo.jpg"}
              />
              <p className="mt-4 text-center text-sm font-semibold text-slate-600">
                {maid.tagline || "Your dependable cleaning service"}
              </p>
            </div>
            <JobRequestForm
              defaultCity={city}
              defaultService={services[0]}
              defaultZip={zip}
              requestedMaidId={maid.id}
              requestedMaidName={name}
              source="maid_profile"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <p className="text-sm font-semibold text-emerald-700">
            Cleaning services
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            Services customers can book
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {services.map((service) => (
              <article
                className="rounded-lg border border-slate-200 bg-slate-50 p-5"
                key={service}
              >
                <Home className="text-slate-500" size={22} />
                <h3 className="mt-4 font-semibold">{service}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Professional, checklist-driven service with clear customer
                  confirmation before completion.
                </p>
              </article>
            ))}
          </div>
        </div>

        <aside className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold">Trust profile</h2>
          <div className="mt-5 rounded-lg bg-slate-50 p-4 ring-1 ring-slate-200">
            <div className="flex items-center gap-3">
              <span
                className="grid size-10 place-items-center rounded-lg text-white"
                style={{ backgroundColor: currentLevel.badgeColor || "#2563EB" }}
              >
                <Star size={18} />
              </span>
              <div>
                <p className="font-semibold">{currentLevel.name} maid</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  {currentLevel.description}
                </p>
              </div>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {[
              "Admin approved",
              "$60 subscription active",
              "Published job profile",
              "Marketplace SEO enabled",
            ].map((item) => (
              <div className="flex items-center gap-3 text-sm" key={item}>
                <span className="grid size-7 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Check size={15} />
                </span>
                {item}
              </div>
            ))}
          </div>
        </aside>
      </section>
    </main>
  );
}

function UnavailableProfile({
  maid,
  slug,
}: {
  maid: MaidProfile | null;
  slug: string;
}) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <ProfileHeader />
      <section className="mx-auto grid min-h-[calc(100vh-73px)] max-w-3xl place-items-center px-4 py-10 text-center md:px-8">
        <div className="rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto grid size-14 place-items-center rounded-lg bg-amber-50 text-amber-700">
            <ShieldCheck size={28} />
          </div>
          <h1 className="mt-5 text-3xl font-semibold">
            Profile is not published yet
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {maid?.isBlocked
              ? "This maid profile is currently blocked by admin and cannot receive new job requests."
              : maid
              ? "This maid exists, but admin approval, publishing, or the $60 monthly subscription is still pending."
              : `No maid profile was found for ${slug}.`}
          </p>
          <Link
            className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white"
            href="/"
          >
            Back to SpeedyMaids
          </Link>
        </div>
      </section>
    </main>
  );
}

function ProfileHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
        <SiteLogo size="sm" />
        <Link
          className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
          href="/login"
        >
          Maid login
        </Link>
      </div>
    </header>
  );
}

function InfoPill({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white ring-1 ring-white/15">
      {icon}
      {text}
    </span>
  );
}

async function getMaidBySlug(slug: string) {
  const profileMatch = await runMaidQuery({
    fieldFilter: {
      field: { fieldPath: "profileSlug" },
      op: "EQUAL",
      value: { stringValue: slug },
    },
  });

  if (profileMatch) {
    return profileMatch;
  }

  const idMatch = await getMaidById(slug);

  if (idMatch) {
    return idMatch;
  }

  return null;
}

async function runMaidQuery(
  where:
    | {
        fieldFilter: {
          field: { fieldPath: string };
          op: "EQUAL";
          value: FirestoreValue;
        };
      }
    | {
        compositeFilter: {
          filters: Array<{
            fieldFilter: {
              field: { fieldPath: string };
              op: "EQUAL";
              value: FirestoreValue;
            };
          }>;
          op: "AND";
        };
      },
) {
  const response = await fetch(
    "https://firestore.googleapis.com/v1/projects/speedimaid-v2/databases/(default)/documents:runQuery",
    {
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "users" }],
          limit: 1,
          where,
        },
      }),
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      method: "POST",
    },
  );

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as Array<{
    document?: {
      fields?: Record<string, FirestoreValue>;
      name?: string;
    };
  }>;

  const profiles =
    data.map((item) => ({
      ...fromFirestoreFields(item.document?.fields),
      id: item.document?.name?.split("/").pop(),
    })) as MaidProfile[];

  return profiles[0] ?? null;
}

async function getMaidById(id: string) {
  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/speedimaid-v2/databases/(default)/documents/users/${id}`,
    { cache: "no-store" },
  );

  if (!response.ok) {
    return null;
  }

  const document = (await response.json()) as {
    fields?: Record<string, FirestoreValue>;
    name?: string;
  };

  return {
    ...fromFirestoreFields(document.fields),
    id: document.name?.split("/").pop(),
  } as MaidProfile;
}

async function getMaidLevels() {
  const response = await fetch(
    "https://firestore.googleapis.com/v1/projects/speedimaid-v2/databases/(default)/documents/settings/maidLevels",
    { cache: "no-store" },
  );

  if (!response.ok) {
    return defaultMaidLevels;
  }

  const document = (await response.json()) as {
    fields?: Record<string, FirestoreValue>;
  };
  const settings = fromFirestoreFields(document.fields) as {
    levels?: MaidLevel[];
  };

  return settings.levels?.length ? settings.levels : defaultMaidLevels;
}

function fromFirestoreFields(
  fields: Record<string, FirestoreValue> | undefined,
): Record<string, unknown> {
  if (!fields) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, readFirestoreValue(value)]),
  );
}

type FirestoreValue = {
  arrayValue?: {
    values?: FirestoreValue[];
  };
  booleanValue?: boolean;
  doubleValue?: number;
  integerValue?: string;
  nullValue?: null;
  mapValue?: {
    fields?: Record<string, FirestoreValue>;
  };
  stringValue?: string;
};

function readFirestoreValue(value: FirestoreValue): unknown {
  if ("stringValue" in value) {
    return value.stringValue;
  }

  if ("integerValue" in value) {
    return Number(value.integerValue);
  }

  if ("doubleValue" in value) {
    return Number(value.doubleValue);
  }

  if ("booleanValue" in value) {
    return value.booleanValue;
  }

  if ("arrayValue" in value) {
    return value.arrayValue?.values?.map(readFirestoreValue) ?? [];
  }

  if ("mapValue" in value) {
    return Object.fromEntries(
      Object.entries(value.mapValue?.fields ?? {}).map(([key, innerValue]) => [
        key,
        readFirestoreValue(innerValue),
      ]),
    );
  }

  return undefined;
}

function getMaidLevel(maid: MaidProfile, levels: MaidLevel[]) {
  const lifetimeBusiness = Number(maid.earnings?.lifetime ?? 0);
  const totalHours = Number(maid.totalHours ?? 0);
  const sortedLevels = [...levels].sort(
    (a, b) =>
      a.minLifetimeBusiness - b.minLifetimeBusiness ||
      a.minTotalHours - b.minTotalHours,
  );

  return (
    sortedLevels
      .filter(
        (level) =>
          lifetimeBusiness >= Number(level.minLifetimeBusiness) &&
          totalHours >= Number(level.minTotalHours),
      )
      .at(-1) ?? sortedLevels[0] ?? defaultMaidLevels[0]
  );
}

function getMaidName(maid: MaidProfile | null) {
  if (!maid) {
    return "";
  }

  return (
    maid.displayName ||
    `${maid.firstName ?? ""} ${maid.lastName ?? ""}`.trim() ||
    "SpeedyMaids Partner"
  );
}
