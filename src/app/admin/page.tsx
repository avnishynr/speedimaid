"use client";

import {
  BadgeDollarSign,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  CreditCard,
  Eye,
  LayoutDashboard,
  Ban,
  PackageCheck,
  Search,
  ShieldCheck,
  ToggleLeft,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { SiteLogo } from "@/components/site-logo";
import { auth, db } from "@/lib/firebase";

type AdminSection =
  | "overview"
  | "maids"
  | "subscriptions"
  | "jobs"
  | "equipmentOrders"
  | "levels"
  | "stripe";

type MaidRecord = {
  kitDeliveryAddress?: DeliveryAddress;
  kitOrderStatus?: "paid" | "deduction_pending";
  kitPaymentMethod?: "pay_now" | "deduct";
  kitPaymentStatus?: "paid" | "deduct_from_earnings";
  kitPrice?: number;
  city?: string;
  displayName?: string;
  earnings?: {
    currentMonth?: number;
    lifetime?: number;
  };
  email?: string;
  firstName?: string;
  id: string;
  isBlocked?: boolean;
  isPublished?: boolean;
  lastName?: string;
  onboardingStatus?: string;
  profileSlug?: string;
  services?: string[];
  subscriptionAmount?: number;
  subscriptionCurrency?: string;
  subscriptionEndsAt?: unknown;
  subscriptionSource?: string;
  subscriptionStartedAt?: unknown;
  subscriptionStatus?: string;
  toolsOrdered?: boolean;
  totalHours?: number;
  uniformOrderStatus?: "paid" | "deduction_pending";
  uniformOrdered?: boolean;
  uniformPaymentMethod?: "pay_now" | "deduct";
  uniformPaymentStatus?: "paid" | "deduct_from_earnings";
  uniformPrice?: number;
  uniformSize?: string;
  zipCode?: string;
};

type JobRecord = {
  amount?: number;
  bookingHours?: number;
  customerName?: string;
  hourlyRate?: number;
  id: string;
  maidId?: string;
  scheduledDate?: string;
  service?: string;
  status?: string;
};

type StripeSettings = {
  backendSecretKeyReference?: string;
  currency: string;
  maidHourlyRate: number;
  packagePrice: number;
  publishableKey?: string;
  starterKitPrice: number;
  stripePriceId?: string;
  stripeMode: "sandbox" | "live";
  uniformPrice: number;
  uniformSizes: string[];
  webhookEndpoint?: string;
};

type DeliveryAddress = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  zip: string;
};

type MaidLevel = {
  badgeColor: string;
  description: string;
  key: string;
  minLifetimeBusiness: number;
  minTotalHours: number;
  name: string;
};

const defaultStripeSettings: StripeSettings = {
  backendSecretKeyReference: "",
  currency: "USD",
  maidHourlyRate: 35,
  packagePrice: 60,
  publishableKey: "",
  starterKitPrice: 150,
  stripePriceId: "",
  stripeMode: "sandbox",
  uniformPrice: 50,
  uniformSizes: [
    "Small (S)",
    "Medium (M)",
    "Large (L)",
    "Extra Large (XL)",
    "Double Extra Large (XXL)",
  ],
  webhookEndpoint: "",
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

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [authLoading, setAuthLoading] = useState(true);
  const [maids, setMaids] = useState<MaidRecord[]>([]);
  const [Jobs, setJobs] = useState<JobRecord[]>([]);
  const [stripeSettings, setStripeSettings] = useState<StripeSettings>(
    defaultStripeSettings,
  );
  const [maidLevels, setMaidLevels] = useState<MaidLevel[]>(defaultMaidLevels);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login?next=/admin");
        return;
      }

      const profileSnap = await getDoc(doc(db, "users", user.uid));
      const profile = profileSnap.data();

      if (profile?.userType !== "admin") {
        router.replace("/dashboard");
        return;
      }

      setAuthLoading(false);
    });

    return unsubscribe;
  }, [router]);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    const maidsQuery = query(
      collection(db, "users"),
      where("userType", "==", "maid"),
    );

    const unsubscribe = onSnapshot(
      maidsQuery,
      (snapshot) => {
        setMaids(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as MaidRecord[],
        );
        setIsLoading(false);
      },
      (error) => {
        setActionMessage(error.message);
        setIsLoading(false);
      },
    );

    return unsubscribe;
  }, [authLoading]);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    const unsubscribe = onSnapshot(doc(db, "settings", "stripe"), (snapshot) => {
      setStripeSettings({
        ...defaultStripeSettings,
        ...(snapshot.data() as Partial<StripeSettings> | undefined),
      });
    });

    return unsubscribe;
  }, [authLoading]);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    const unsubscribe = onSnapshot(doc(db, "settings", "maidLevels"), (snapshot) => {
      const data = snapshot.data() as { levels?: MaidLevel[] } | undefined;
      setMaidLevels(data?.levels?.length ? data.levels : defaultMaidLevels);
    });

    return unsubscribe;
  }, [authLoading]);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    const unsubscribe = onSnapshot(collection(db, "jobs"), (snapshot) => {
      setJobs(
        snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        })) as JobRecord[],
      );
    });

    return unsubscribe;
  }, [authLoading]);

  const filteredMaids = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) {
      return maids;
    }

    return maids.filter((maid) =>
      [
        maid.displayName,
        `${maid.firstName ?? ""} ${maid.lastName ?? ""}`,
        maid.email,
        maid.city,
        maid.zipCode,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [maids, searchTerm]);

  const subscribers = maids.filter(
    (maid) => maid.subscriptionStatus === "active" && maid.isBlocked !== true,
  ).length;
  const pendingMaids = maids.filter(
    (maid) => maid.onboardingStatus !== "ACTIVE" && maid.isBlocked !== true,
  ).length;
  const totalBusiness = maids.reduce(
    (sum, maid) => sum + Number(maid.earnings?.lifetime ?? 0),
    0,
  );
  const monthlySubscriptionRevenue = subscribers * stripeSettings.packagePrice;
  const JobRevenue = Jobs.reduce(
    (sum, Job) => sum + Number(Job.amount ?? 0),
    0,
  );

  async function handleLogout() {
    await signOut(auth);
    router.replace("/login?next=/admin");
  }

  async function updateMaidStatus(
    maid: MaidRecord,
    status: "ACTIVE" | "REJECTED" | "PENDING_REVIEW",
    isPublished: boolean,
  ) {
    setActionMessage("");

    try {
      await updateDoc(doc(db, "users", maid.id), {
        isPublished,
        onboardingStatus: status,
        profileSlug: maid.profileSlug || createSlug(getMaidName(maid)),
        status: status.toLowerCase(),
        updatedAt: serverTimestamp(),
      });
      setActionMessage("Maid status updated.");
    } catch (error) {
      setActionMessage(
        error instanceof Error ? error.message : "Could not update maid.",
      );
    }
  }
  async function updateMaidBlock(maid: MaidRecord, isBlocked: boolean) {
    setActionMessage("");

    try {
      await updateDoc(doc(db, "users", maid.id), {
        isBlocked,
        isPublished: isBlocked ? false : maid.isPublished === true,
        status: isBlocked ? "blocked" : maid.onboardingStatus?.toLowerCase() ?? "pending_review",
        updatedAt: serverTimestamp(),
      });
      setActionMessage(isBlocked ? "Maid blocked." : "Maid unblocked.");
    } catch (error) {
      setActionMessage(
        error instanceof Error
          ? error.message
          : "Could not update maid block setting.",
      );
    }
  }

  async function startMaidPlan(maid: MaidRecord) {
    setActionMessage("");

    try {
      const period = getMonthlySubscriptionPeriod();

      await updateDoc(doc(db, "users", maid.id), {
        subscriptionAmount: stripeSettings.packagePrice,
        subscriptionCurrency: stripeSettings.currency,
        subscriptionEndsAt: period.endsAt,
        subscriptionSource: "admin_override",
        subscriptionStartedAt: period.startedAt,
        subscriptionStatus: "active",
        updatedAt: serverTimestamp(),
      });
      setActionMessage("Maid plan started by admin.");
    } catch (error) {
      setActionMessage(
        error instanceof Error
          ? error.message
          : "Could not start maid plan.",
      );
    }
  }

  async function saveStripeSettings(settings: StripeSettings) {
    setActionMessage("");

    try {
      await setDoc(
        doc(db, "settings", "stripe"),
        {
          ...settings,
          maidHourlyRate: Number(settings.maidHourlyRate),
          packagePrice: Number(settings.packagePrice),
          starterKitPrice: Number(settings.starterKitPrice),
          stripeMode: settings.stripeMode,
          uniformPrice: Number(settings.uniformPrice),
          uniformSizes: settings.uniformSizes
            .map((size) => size.trim())
            .filter(Boolean),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setActionMessage("Stripe settings saved.");
    } catch (error) {
      setActionMessage(
        error instanceof Error
          ? error.message
          : "Could not save Stripe settings.",
      );
    }
  }

  async function saveMaidLevels(levels: MaidLevel[]) {
    setActionMessage("");

    try {
      await setDoc(
        doc(db, "settings", "maidLevels"),
        {
          levels: levels
            .map((level) => ({
              ...level,
              key: createSlug(level.key || level.name),
              minLifetimeBusiness: Number(level.minLifetimeBusiness),
              minTotalHours: Number(level.minTotalHours),
            }))
            .sort(
              (a, b) =>
                a.minLifetimeBusiness - b.minLifetimeBusiness ||
                a.minTotalHours - b.minTotalHours,
            ),
          metric: "lifetimeBusinessAndHours",
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setActionMessage("Maid levels saved.");
    } catch (error) {
      setActionMessage(
        error instanceof Error ? error.message : "Could not save maid levels.",
      );
    }
  }

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-4 text-slate-950">
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto grid size-12 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck size={24} />
          </div>
          <p className="mt-4 font-semibold">Checking admin access...</p>
          <p className="mt-1 text-sm text-slate-500">
            Only admin accounts can open this console.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <aside className="fixed inset-y-0 left-0 hidden w-72 bg-slate-950 px-5 py-6 text-white lg:block">
        <div>
          <SiteLogo dark size="sm" />
          <p className="mt-3 text-lg font-semibold">Admin Console</p>
        </div>
        <nav className="mt-10 space-y-2">
          {[
            ["overview", "Overview", LayoutDashboard],
            ["maids", "Maids", Users],
            ["subscriptions", "Subscriptions", BadgeDollarSign],
            ["jobs", "Jobs", CalendarCheck],
            ["equipmentOrders", "Equipment Orders", PackageCheck],
            ["levels", "Maid Levels", Trophy],
            ["stripe", "Stripe Settings", CreditCard],
          ].map(([id, label, Icon]) => (
            <button
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold transition ${
                activeSection === id
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-200 hover:bg-white/10"
              }`}
              key={id as string}
              onClick={() => setActiveSection(id as AdminSection)}
              type="button"
            >
              <Icon size={18} />
              {label as string}
            </button>
          ))}
        </nav>
      </aside>

      <section className="lg:pl-72">
        <header className="border-b border-slate-200 bg-white px-4 py-5 md:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                Admin dashboard
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
                {getSectionTitle(activeSection)}
              </h1>
            </div>
            <button
              className="inline-flex h-11 items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white"
              onClick={handleLogout}
              type="button"
            >
              Logout
            </button>
          </div>
        </header>

        <div className="space-y-8 p-4 md:p-8">
          {activeSection === "overview" ? (
            <>
              <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <AdminMetric
                  icon={<Users size={22} />}
                  label="Total maids"
                  value={String(maids.length)}
                />
                <AdminMetric
                  icon={<ShieldCheck size={22} />}
                  label="Pending approval"
                  value={String(pendingMaids)}
                />
                <AdminMetric
                  icon={<BadgeDollarSign size={22} />}
                  label="Total business"
                  value={`$${totalBusiness.toLocaleString()}`}
                />
                <AdminMetric
                  icon={<CheckCircle2 size={22} />}
                  label="Subscribers"
                  value={`${subscribers} / ${formatMoney(
                    monthlySubscriptionRevenue,
                    stripeSettings.currency,
                  )}/mo`}
                />
              </section>
              <AdminSummary
                JobRevenue={JobRevenue}
                Jobs={Jobs}
                maids={maids}
              />
            </>
          ) : null}

          {activeSection === "maids" ? (
            <MaidsTable
              actionMessage={actionMessage}
              currency={stripeSettings.currency}
              filteredMaids={filteredMaids}
              isLoading={isLoading}
              packagePrice={stripeSettings.packagePrice}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              startMaidPlan={startMaidPlan}
              updateMaidBlock={updateMaidBlock}
              updateMaidStatus={updateMaidStatus}
            />
          ) : null}

          {activeSection === "subscriptions" ? (
            <SubscriptionsPanel
              maids={maids}
              monthlySubscriptionRevenue={monthlySubscriptionRevenue}
              packagePrice={stripeSettings.packagePrice}
              currency={stripeSettings.currency}
              subscribers={subscribers}
            />
          ) : null}

          {activeSection === "jobs" ? (
            <JobsPanel JobRevenue={JobRevenue} Jobs={Jobs} />
          ) : null}

          {activeSection === "equipmentOrders" ? (
            <EquipmentOrdersPanel
              currency={stripeSettings.currency}
              maids={maids}
            />
          ) : null}

          {activeSection === "levels" ? (
            <MaidLevelsPanel
              actionMessage={actionMessage}
              levels={maidLevels}
              maids={maids}
              onSave={saveMaidLevels}
            />
          ) : null}

          {activeSection === "stripe" ? (
            <StripeSettingsPanel
              actionMessage={actionMessage}
              key={`${stripeSettings.packagePrice}-${stripeSettings.currency}-${stripeSettings.publishableKey}-${stripeSettings.stripePriceId}-${stripeSettings.uniformPrice}-${stripeSettings.starterKitPrice}-${stripeSettings.uniformSizes.join("|")}`}
              onSave={saveStripeSettings}
              settings={stripeSettings}
            />
          ) : null}
        </div>
      </section>
    </main>
  );
}

function AdminSummary({
  JobRevenue,
  Jobs,
  maids,
}: {
  JobRevenue: number;
  Jobs: JobRecord[];
  maids: MaidRecord[];
}) {
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      <SummaryCard
        label="Approval queue"
        value={`${maids.filter((maid) => maid.onboardingStatus !== "ACTIVE").length} pending`}
      />
      <SummaryCard
        label="Total Jobs"
        value={String(Jobs.length)}
      />
      <SummaryCard
        label="Job revenue"
        value={`$${JobRevenue.toLocaleString()}`}
      />
    </section>
  );
}

function MaidsTable({
  actionMessage,
  currency,
  filteredMaids,
  isLoading,
  packagePrice,
  searchTerm,
  setSearchTerm,
  startMaidPlan,
  updateMaidBlock,
  updateMaidStatus,
}: {
  actionMessage: string;
  currency: string;
  filteredMaids: MaidRecord[];
  isLoading: boolean;
  packagePrice: number;
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  startMaidPlan: (maid: MaidRecord) => void;
  updateMaidBlock: (maid: MaidRecord, isBlocked: boolean) => void;
  updateMaidStatus: (
    maid: MaidRecord,
    status: "ACTIVE" | "REJECTED" | "PENDING_REVIEW",
    isPublished: boolean,
  ) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Manage maids</h2>
          <p className="mt-1 text-sm text-slate-600">
            Approve maids to publish their Job profile after review and{" "}
            {formatMoney(packagePrice, currency)} monthly subscription
            activation.
          </p>
        </div>
        <label className="relative block w-full md:max-w-sm">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            aria-label="Search maids"
            onChange={(event) => setSearchTerm(event.target.value)}
            value={searchTerm}
          />
        </label>
      </div>

      {actionMessage ? (
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700">
          {actionMessage}
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Maid</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Subscription</th>
              <th className="px-5 py-3">Hours</th>
              <th className="px-5 py-3">Earnings</th>
              <th className="px-5 py-3">Equipment</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {isLoading ? (
              <tr>
                <td className="px-5 py-6 text-slate-500" colSpan={7}>
                  Loading maids from Firestore...
                </td>
              </tr>
            ) : null}
            {!isLoading && filteredMaids.length === 0 ? (
              <tr>
                <td className="px-5 py-6 text-slate-500" colSpan={7}>
                  No maids found.
                </td>
              </tr>
            ) : null}
            {filteredMaids.map((maid) => {
              const isApproved =
                maid.onboardingStatus === "ACTIVE" &&
                maid.isPublished === true &&
                maid.isBlocked !== true;
              const isUnpublished = maid.isPublished !== true;
              const isRejected = maid.onboardingStatus === "REJECTED";
              const hasActivePlan = maid.subscriptionStatus === "active";

              return (
              <tr key={maid.id}>
                <td className="px-5 py-4">
                  <p className="font-semibold">{getMaidName(maid)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {[maid.email, maid.city, maid.zipCode]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </td>
                <td className="px-5 py-4">
                  <StatusBadge status={getApprovalLabel(maid)} />
                </td>
                <td className="px-5 py-4">
                  <div className="space-y-1">
                    <StatusBadge
                      status={
                        maid.subscriptionStatus === "active"
                          ? `${formatMoney(
                              Number(maid.subscriptionAmount ?? packagePrice),
                              maid.subscriptionCurrency ?? currency,
                            )} active`
                          : `${formatMoney(packagePrice, currency)} pending`
                      }
                    />
                    {maid.subscriptionSource === "admin_override" ? (
                      <p className="text-xs font-semibold text-blue-700">
                        Admin started
                      </p>
                    ) : null}
                  </div>
                </td>
                <td className="px-5 py-4">{maid.totalHours ?? 0}h</td>
                <td className="px-5 py-4">
                  ${Number(maid.earnings?.lifetime ?? 0).toLocaleString()}
                </td>
                <td className="px-5 py-4">
                  <EquipmentAdminSummary maid={maid} />
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    <button
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                      disabled={isApproved}
                      onClick={() => updateMaidStatus(maid, "ACTIVE", true)}
                      type="button"
                    >
                      <CheckCircle2 size={15} />
                      {isApproved ? "Allowed" : "Allow"}
                    </button>
                    <button
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      disabled={isUnpublished}
                      onClick={() =>
                        updateMaidStatus(maid, "PENDING_REVIEW", false)
                      }
                      type="button"
                    >
                      <ToggleLeft size={15} />
                      {isUnpublished ? "Unpublished" : "Unpublish"}
                    </button>
                    <button
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      disabled={isRejected}
                      onClick={() => updateMaidStatus(maid, "REJECTED", false)}
                      type="button"
                    >
                      <XCircle size={15} />
                      {isRejected ? "Rejected" : "Reject"}
                    </button>
                    <button
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                      disabled={hasActivePlan}
                      onClick={() => startMaidPlan(maid)}
                      type="button"
                    >
                      <BadgeDollarSign size={15} />
                      {hasActivePlan ? "Plan active" : "Start plan"}
                    </button>
                    <button
                      className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold ${
                        maid.isBlocked
                          ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          : "border-slate-300 text-slate-700 hover:bg-slate-100"
                      }`}
                      onClick={() => updateMaidBlock(maid, !maid.isBlocked)}
                      type="button"
                    >
                      <Ban size={15} />
                      {maid.isBlocked ? "Unblock" : "Block"}
                    </button>
                    <Link
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      href={`/maids/${maid.profileSlug ?? maid.id}`}
                    >
                      <Eye size={15} />
                      Preview
                    </Link>
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function EquipmentAdminSummary({ maid }: { maid: MaidRecord }) {
  const deductionBalance =
    (maid.uniformPaymentStatus === "deduct_from_earnings"
      ? Number(maid.uniformPrice ?? 0)
      : 0) +
    (maid.kitPaymentStatus === "deduct_from_earnings"
      ? Number(maid.kitPrice ?? 0)
      : 0);

  return (
    <div className="min-w-[280px] space-y-2 text-xs">
      <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
        <p className="font-semibold text-slate-900">
          Uniform ordered: {maid.uniformOrdered ? "Yes" : "No"}
        </p>
        <p className="mt-1 text-slate-600">
          Size: {maid.uniformSize || "Not selected"}
        </p>
        <p className="text-slate-600">
          Method: {formatEquipmentPayment(maid.uniformPaymentMethod)}
        </p>
        <p className="text-slate-600">
          Status: {formatEquipmentStatus(maid.uniformPaymentStatus)}
        </p>
      </div>

      <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
        <p className="font-semibold text-slate-900">
          Starter kit ordered: {maid.toolsOrdered ? "Yes" : "No"}
        </p>
        <p className="mt-1 text-slate-600">
          Address: {formatDeliveryAddress(maid.kitDeliveryAddress) || "Not provided"}
        </p>
        <p className="text-slate-600">
          Method: {formatEquipmentPayment(maid.kitPaymentMethod)}
        </p>
        <p className="text-slate-600">
          Status: {formatEquipmentStatus(maid.kitPaymentStatus)}
        </p>
      </div>

      <p className="rounded-lg bg-amber-50 px-3 py-2 font-semibold text-amber-800 ring-1 ring-amber-100">
        Equipment deduction balance: ${deductionBalance.toLocaleString()}
      </p>
    </div>
  );
}

function EquipmentOrdersPanel({
  currency,
  maids,
}: {
  currency: string;
  maids: MaidRecord[];
}) {
  const uniformOrders = maids.filter((maid) => maid.uniformOrdered);
  const kitOrders = maids.filter((maid) => maid.toolsOrdered);
  const totalUniformRevenue = uniformOrders.reduce(
    (sum, maid) => sum + Number(maid.uniformPrice ?? 0),
    0,
  );
  const totalKitRevenue = kitOrders.reduce(
    (sum, maid) => sum + Number(maid.kitPrice ?? 0),
    0,
  );
  const deductionBalance = maids.reduce(
    (sum, maid) =>
      sum +
      (maid.uniformPaymentStatus === "deduct_from_earnings"
        ? Number(maid.uniformPrice ?? 0)
        : 0) +
      (maid.kitPaymentStatus === "deduct_from_earnings"
        ? Number(maid.kitPrice ?? 0)
        : 0),
    0,
  );

  return (
    <section className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <AdminMetric
          icon={<PackageCheck size={22} />}
          label="Uniform orders"
          value={String(uniformOrders.length)}
        />
        <AdminMetric
          icon={<PackageCheck size={22} />}
          label="Starter kit orders"
          value={String(kitOrders.length)}
        />
        <AdminMetric
          icon={<BadgeDollarSign size={22} />}
          label="Equipment revenue"
          value={formatMoney(totalUniformRevenue + totalKitRevenue, currency)}
        />
        <AdminMetric
          icon={<Clock3 size={22} />}
          label="Deduction balance"
          value={formatMoney(deductionBalance, currency)}
        />
      </section>

      <EquipmentOrderTable
        currency={currency}
        kind="uniform"
        maids={uniformOrders}
        title="Uniform orders"
      />
      <EquipmentOrderTable
        currency={currency}
        kind="starter_kit"
        maids={kitOrders}
        title="Starter kit orders"
      />
    </section>
  );
}

function EquipmentOrderTable({
  currency,
  kind,
  maids,
  title,
}: {
  currency: string;
  kind: "uniform" | "starter_kit";
  maids: MaidRecord[];
  title: string;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-5">
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Maid</th>
              <th className="px-5 py-3">Item details</th>
              <th className="px-5 py-3">Payment method</th>
              <th className="px-5 py-3">Payment status</th>
              <th className="px-5 py-3">Order status</th>
              <th className="px-5 py-3">Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {maids.length === 0 ? (
              <tr>
                <td className="px-5 py-6 text-slate-500" colSpan={6}>
                  No orders found.
                </td>
              </tr>
            ) : null}
            {maids.map((maid) => (
              <tr key={`${kind}-${maid.id}`}>
                <td className="px-5 py-4">
                  <p className="font-semibold">{getMaidName(maid)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {[maid.email, maid.city, maid.zipCode]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </td>
                <td className="px-5 py-4">
                  {kind === "uniform" ? (
                    <span>{maid.uniformSize || "Size not selected"}</span>
                  ) : (
                    <span>
                      {formatDeliveryAddress(maid.kitDeliveryAddress) ||
                        "Address not provided"}
                    </span>
                  )}
                </td>
                <td className="px-5 py-4">
                  {formatEquipmentPayment(
                    kind === "uniform"
                      ? maid.uniformPaymentMethod
                      : maid.kitPaymentMethod,
                  )}
                </td>
                <td className="px-5 py-4">
                  {formatEquipmentStatus(
                    kind === "uniform"
                      ? maid.uniformPaymentStatus
                      : maid.kitPaymentStatus,
                  )}
                </td>
                <td className="px-5 py-4">
                  {formatOrderStatus(
                    kind === "uniform"
                      ? maid.uniformOrderStatus
                      : maid.kitOrderStatus,
                  )}
                </td>
                <td className="px-5 py-4 font-semibold">
                  {formatMoney(
                    Number(
                      kind === "uniform"
                        ? maid.uniformPrice ?? 0
                        : maid.kitPrice ?? 0,
                    ),
                    currency,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SubscriptionsPanel({
  currency,
  maids,
  monthlySubscriptionRevenue,
  packagePrice,
  subscribers,
}: {
  currency: string;
  maids: MaidRecord[];
  monthlySubscriptionRevenue: number;
  packagePrice: number;
  subscribers: number;
}) {
  return (
    <section className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <AdminMetric
          icon={<CheckCircle2 size={22} />}
          label="Active subscribers"
          value={String(subscribers)}
        />
        <AdminMetric
          icon={<BadgeDollarSign size={22} />}
          label="Monthly subscription revenue"
          value={`${formatMoney(monthlySubscriptionRevenue, currency)}/mo`}
        />
        <AdminMetric
          icon={<Clock3 size={22} />}
          label="Pending subscriptions"
          value={String(maids.length - subscribers)}
        />
      </div>
      <SimpleList
        rows={maids.map((maid) => ({
          label: getMaidName(maid),
          value:
            maid.subscriptionStatus === "active"
              ? `${formatMoney(packagePrice, currency)} active`
              : `${formatMoney(packagePrice, currency)} pending`,
        }))}
        title="Subscription status"
      />
    </section>
  );
}

function MaidLevelsPanel({
  actionMessage,
  levels,
  maids,
  onSave,
}: {
  actionMessage: string;
  levels: MaidLevel[];
  maids: MaidRecord[];
  onSave: (levels: MaidLevel[]) => Promise<void>;
}) {
  const [draftLevels, setDraftLevels] = useState(levels);
  const [isSaving, setIsSaving] = useState(false);

  function updateLevel(index: number, field: keyof MaidLevel, value: string) {
    setDraftLevels((current) =>
      current.map((level, levelIndex) =>
        levelIndex === index
          ? {
              ...level,
              [field]:
                field === "minLifetimeBusiness" || field === "minTotalHours"
                  ? Number(value)
                  : value,
            }
          : level,
      ),
    );
  }

  function addLevel() {
    setDraftLevels((current) => [
      ...current,
      {
        badgeColor: "#0F172A",
        description: "Describe what this maid level means.",
        key: `level-${current.length + 1}`,
        minLifetimeBusiness: 0,
        minTotalHours: 0,
        name: `Level ${current.length + 1}`,
      },
    ]);
  }

  function removeLevel(index: number) {
    setDraftLevels((current) =>
      current.length > 1
        ? current.filter((_, levelIndex) => levelIndex !== index)
        : current,
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);

    try {
      await onSave(draftLevels);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:p-7">
        <div className="mb-6">
          <p className="text-sm font-semibold text-emerald-700">Levels</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Maid business levels
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Define how maids move from one level to the next based on lifetime
            business and verified hours. These settings are stored in Firestore
            for the web dashboard and mobile app.
          </p>
        </div>

        {actionMessage ? (
          <div className="mb-5 rounded-lg bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200">
            {actionMessage}
          </div>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {draftLevels.map((level, index) => (
            <div
              className="rounded-lg border border-slate-200 bg-slate-50 p-4"
              key={`${level.key}-${index}`}
            >
              <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="grid size-10 place-items-center rounded-lg text-sm font-bold text-white"
                    style={{ backgroundColor: level.badgeColor || "#0F172A" }}
                  >
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-semibold">{level.name}</p>
                    <p className="text-xs text-slate-500">
                      {getMaidCountForLevel(maids, draftLevels, level.key)} maids
                    </p>
                  </div>
                </div>
                <button
                  className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
                  disabled={draftLevels.length === 1}
                  onClick={() => removeLevel(index)}
                  type="button"
                >
                  Remove
                </button>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <Field
                  label="Level name"
                  onChange={(value) => updateLevel(index, "name", value)}
                  value={level.name}
                />
                <Field
                  label="Level key"
                  onChange={(value) => updateLevel(index, "key", value)}
                  value={level.key}
                />
                <Field
                  label="Badge color"
                  onChange={(value) => updateLevel(index, "badgeColor", value)}
                  type="color"
                  value={level.badgeColor}
                />
                <Field
                  label="Minimum lifetime business"
                  min="0"
                  onChange={(value) =>
                    updateLevel(index, "minLifetimeBusiness", value)
                  }
                  type="number"
                  value={String(level.minLifetimeBusiness)}
                />
                <Field
                  label="Minimum verified hours"
                  min="0"
                  onChange={(value) => updateLevel(index, "minTotalHours", value)}
                  type="number"
                  value={String(level.minTotalHours)}
                />
                <Field
                  label="Description"
                  onChange={(value) => updateLevel(index, "description", value)}
                  value={level.description}
                />
              </div>
            </div>
          ))}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              className="inline-flex h-12 items-center justify-center rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              onClick={addLevel}
              type="button"
            >
              Add level
            </button>
            <button
              className="inline-flex h-12 items-center justify-center rounded-lg bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? "Saving..." : "Save maid levels"}
            </button>
          </div>
        </form>
      </section>

      <SimpleList
        rows={maids.map((maid) => {
          const level = getMaidLevel(maid, draftLevels);

          return {
            label: getMaidName(maid),
            value: `${level.name} · $${Number(
              maid.earnings?.lifetime ?? 0,
            ).toLocaleString()} business · ${maid.totalHours ?? 0}h`,
          };
        })}
        title="Current maid level preview"
      />
    </section>
  );
}

function StripeSettingsPanel({
  actionMessage,
  onSave,
  settings,
}: {
  actionMessage: string;
  onSave: (settings: StripeSettings) => Promise<void>;
  settings: StripeSettings;
}) {
  const [form, setForm] = useState(settings);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);

    try {
      await onSave(form);
    } finally {
      setIsSaving(false);
    }
  }

  function updateField(field: keyof StripeSettings, value: string) {
    setForm((current) => ({
      ...current,
      [field]:
        field === "packagePrice" ||
        field === "maidHourlyRate" ||
        field === "uniformPrice" ||
        field === "starterKitPrice"
          ? Number(value)
          : value,
    }));
  }

  function updateUniformSizes(value: string) {
    setForm((current) => ({
      ...current,
      uniformSizes: value
        .split(/\r?\n|,/)
        .map((size) => size.trim())
        .filter(Boolean),
    }));
  }

  function toggleStripeMode() {
    setForm((current) => ({
      ...current,
      stripeMode: current.stripeMode === "live" ? "sandbox" : "live",
    }));
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <div className="mb-6">
        <p className="text-sm font-semibold text-emerald-700">Stripe</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          Stripe payment settings
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          Configure the monthly package price maids must pay before they can
          start working. Keep the Stripe secret key in your backend environment;
          this screen stores publishable/front-end configuration and package
          settings.
        </p>
      </div>

      <form className="grid gap-5 lg:grid-cols-2" onSubmit={handleSubmit}>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 lg:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-700">
                Payment environment
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Current mode:{" "}
                <span className="font-semibold">
                  {form.stripeMode === "live" ? "Live" : "Sandbox"}
                </span>
              </p>
            </div>
            <button
              className={`inline-flex h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold transition ${
                form.stripeMode === "live"
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
              }`}
              onClick={toggleStripeMode}
              type="button"
            >
              Switch to {form.stripeMode === "live" ? "Sandbox" : "Live"}
            </button>
          </div>
        </div>

        <Field
          label="Package price"
          min="1"
          onChange={(value) => updateField("packagePrice", value)}
          type="number"
          value={String(form.packagePrice)}
        />
        <Field
          label="Maid hourly payout"
          min="1"
          onChange={(value) => updateField("maidHourlyRate", value)}
          type="number"
          value={String(form.maidHourlyRate)}
        />
        <Field
          label="Uniform price"
          min="1"
          onChange={(value) => updateField("uniformPrice", value)}
          type="number"
          value={String(form.uniformPrice)}
        />
        <Field
          label="Starter kit price"
          min="1"
          onChange={(value) => updateField("starterKitPrice", value)}
          type="number"
          value={String(form.starterKitPrice)}
        />
        <Field
          label="Currency"
          onChange={(value) => updateField("currency", value.toUpperCase())}
          value={form.currency}
        />
        <Field
          label="Stripe publishable key"
          onChange={(value) => updateField("publishableKey", value)}
          value={form.publishableKey ?? ""}
        />
        <Field
          label="Stripe price ID"
          onChange={(value) => updateField("stripePriceId", value)}
          value={form.stripePriceId ?? ""}
        />
        <Field
          label="Webhook endpoint"
          onChange={(value) => updateField("webhookEndpoint", value)}
          value={form.webhookEndpoint ?? ""}
        />
        <Field
          label="Backend secret key reference"
          onChange={(value) => updateField("backendSecretKeyReference", value)}
          value={form.backendSecretKeyReference ?? ""}
        />
        <label className="block lg:col-span-2">
          <span className="text-sm font-semibold text-slate-700">
            Uniform sizes
          </span>
          <textarea
            className="mt-2 min-h-28 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            onChange={(event) => updateUniformSizes(event.target.value)}
            value={form.uniformSizes.join("\n")}
          />
          <span className="mt-1 block text-xs text-slate-500">
            Use one size per line or separate values with commas.
          </span>
        </label>

        <div className="lg:col-span-2">
          <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 ring-1 ring-amber-100">
            Do not save the raw Stripe secret key in browser-accessible
            Firestore. Put it in Heroku/backend environment variables and store
            only the reference here.
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-2 sm:flex-row">
          <button
            className="inline-flex h-12 items-center justify-center rounded-lg bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            disabled={isSaving}
            type="submit"
          >
            {isSaving ? "Saving..." : "Save Stripe settings"}
          </button>
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            Current maid plan: {formatMoney(form.packagePrice, form.currency)}
            /month
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            Maid payout: {formatMoney(form.maidHourlyRate, form.currency)}/hour
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            Uniform: {formatMoney(form.uniformPrice, form.currency)}
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            Starter kit: {formatMoney(form.starterKitPrice, form.currency)}
          </div>
        </div>

        {actionMessage ? (
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 lg:col-span-2">
            {actionMessage}
          </p>
        ) : null}
      </form>
    </section>
  );
}

function Field({
  label,
  min,
  onChange,
  type = "text",
  value,
}: {
  label: string;
  min?: string;
  onChange: (value: string) => void;
  type?: string;
  value: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input
        className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
        min={min}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
    </label>
  );
}

function JobsPanel({
  JobRevenue,
  Jobs,
}: {
  JobRevenue: number;
  Jobs: JobRecord[];
}) {
  return (
    <section className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <AdminMetric
          icon={<CalendarCheck size={22} />}
          label="Total Jobs"
          value={String(Jobs.length)}
        />
        <AdminMetric
          icon={<BadgeDollarSign size={22} />}
          label="Job revenue"
          value={`$${JobRevenue.toLocaleString()}`}
        />
      </div>
      <SimpleList
        rows={
          Jobs.length
            ? Jobs.map((Job) => ({
                label: Job.customerName || "Customer name not set",
                value: `${Job.service ?? "Service"} · ${Job.bookingHours ?? 3}h · $${Number(Job.amount ?? 0).toLocaleString()} payout · ${Job.status ?? "pending"}`,
              }))
            : [{ label: "No jobs available", value: "No active job records" }]
        }
        title="All Jobs"
      />
    </section>
  );
}

function AdminMetric({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
        </div>
        <div className="grid size-11 place-items-center rounded-lg bg-slate-100 text-slate-700">
          {icon}
        </div>
      </div>
    </article>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </article>
  );
}

function SimpleList({
  rows,
  title,
}: {
  rows: Array<{ label: string; value: string }>;
  title: string;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-5">
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      <div className="divide-y divide-slate-200">
        {rows.map((row, index) => (
          <div
            className="flex flex-col gap-1 px-5 py-4 md:flex-row md:items-center md:justify-between"
            key={`${row.label}-${row.value}-${index}`}
          >
            <p className="font-semibold">{row.label}</p>
            <p className="text-sm text-slate-600">{row.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isGood = status.includes("Approved") || status.includes("active");
  const isBad = status.includes("Rejected") || status.includes("Blocked");

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
        isGood
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : isBad
            ? "bg-red-50 text-red-700 ring-red-200"
            : "bg-amber-50 text-amber-700 ring-amber-200"
      }`}
    >
      <Clock3 size={13} />
      {status}
    </span>
  );
}

function getMaidName(maid: MaidRecord) {
  return (
    maid.displayName ||
    `${maid.firstName ?? ""} ${maid.lastName ?? ""}`.trim() ||
    "Name not set"
  );
}

function getMaidLevel(maid: MaidRecord, levels: MaidLevel[]) {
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

function getMaidCountForLevel(
  maids: MaidRecord[],
  levels: MaidLevel[],
  levelKey: string,
) {
  return maids.filter((maid) => getMaidLevel(maid, levels).key === levelKey)
    .length;
}

function getApprovalLabel(maid: MaidRecord) {
  if (maid.isBlocked) {
    return "Blocked";
  }

  if (maid.onboardingStatus === "ACTIVE") {
    return "Approved";
  }

  if (maid.onboardingStatus === "REJECTED") {
    return "Rejected";
  }

  return "Pending";
}

function createSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getSectionTitle(section: AdminSection) {
  const titles: Record<AdminSection, string> = {
    equipmentOrders: "Equipment orders",
    jobs: "Jobs",
    levels: "Maid levels",
    maids: "Manage maids",
    overview: "Maid approvals and business overview",
    stripe: "Stripe settings",
    subscriptions: "Subscriptions",
  };

  return titles[section];
}

function formatEquipmentPayment(method?: "pay_now" | "deduct") {
  if (method === "pay_now") {
    return "Stripe paid";
  }

  if (method === "deduct") {
    return "Deduct from future earnings";
  }

  return "Not selected";
}

function formatEquipmentStatus(status?: "paid" | "deduct_from_earnings") {
  if (status === "paid") {
    return "Paid";
  }

  if (status === "deduct_from_earnings") {
    return "Deduct from earnings";
  }

  return "Pending";
}

function formatOrderStatus(status?: "paid" | "deduction_pending") {
  if (status === "paid") {
    return "Paid";
  }

  if (status === "deduction_pending") {
    return "Deduction pending";
  }

  return "Pending";
}

function formatDeliveryAddress(address?: DeliveryAddress) {
  if (!address) {
    return "";
  }

  return [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.zip,
  ]
    .filter(Boolean)
    .join(", ");
}

function getMonthlySubscriptionPeriod() {
  const startedAt = new Date();
  const endsAt = new Date(startedAt);
  endsAt.setMonth(endsAt.getMonth() + 1);

  return { endsAt, startedAt };
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    currency: currency || "USD",
    style: "currency",
  }).format(amount);
}
