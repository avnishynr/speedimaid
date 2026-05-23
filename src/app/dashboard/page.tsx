"use client";

import {
  BadgeCheck,
  Banknote,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  Home,
  ImageIcon,
  LayoutDashboard,
  Menu,
  PackageCheck,
  QrCode,
  ShieldCheck,
  Shirt,
  Store,
  UploadCloud,
  UserRoundPlus,
  X,
} from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import {
  CardElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SiteLogo } from "@/components/site-logo";
import { createPaymentIntent } from "@/lib/backend";
import { auth, db, storage } from "@/lib/firebase";

type ColorPalette = {
  name: string;
  colors: string[];
};

const palettes: ColorPalette[] = [
  { name: "Emerald Trust", colors: ["#064E3B", "#10B981", "#D1FAE5"] },
  { name: "Blue Authority", colors: ["#1E3A8A", "#2563EB", "#DBEAFE"] },
  { name: "Rose Premium", colors: ["#881337", "#E11D48", "#FFE4E6"] },
  { name: "Slate Classic", colors: ["#0F172A", "#64748B", "#F1F5F9"] },
  { name: "Gold Standard", colors: ["#713F12", "#D97706", "#FEF3C7"] },
];

const credentials = [
  {
    title: "Identity verification",
    status: "Verified",
    body: "Upload government ID and confirm the legal name used for payouts.",
  },
  {
    title: "Background check",
    status: "Pending Review",
    body: "Attach police verification or consent documents for compliance review.",
  },
  {
    title: "Training certificates",
    status: "Action Needed",
    body: "Add cleaning safety, customer care, and product handling certificates.",
  },
] as const;

const marketplaceServices = [
  "Deep cleaning",
  "Move-in reset",
  "Kitchen detailing",
  "Laundry support",
];

type MaidProfile = {
  address?: DeliveryAddress;
  city?: string;
  displayName?: string;
  earnings?: {
    currentMonth?: number;
    lifetime?: number;
  };
  firstName?: string;
  isBlocked?: boolean;
  isPublished?: boolean;
  kitDeliveryAddress?: DeliveryAddress;
  kitOrderStatus?: "paid" | "deduction_pending";
  kitPaymentMethod?: "pay_now" | "deduct";
  kitPaymentStatus?: "paid" | "deduct_from_earnings";
  kitPrice?: number;
  lastName?: string;
  logoUrl?: string;
  onboardingStatus?: string;
  profileSlug?: string;
  subscriptionEndsAt?: unknown;
  subscriptionStartedAt?: unknown;
  subscriptionStatus?: string;
  tagline?: string;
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
  completionRequest?: {
    requestedAt?: unknown;
    status?: "pending" | "approved";
  } | null;
  customerPhone?: string;
  customerName?: string;
  declinedMaidIds?: string[];
  extraTimeRequest?: {
    amount?: number;
    hours?: number;
    requestedAt?: unknown;
    status?: "pending" | "approved";
  } | null;
  hourlyRate?: number;
  id: string;
  maidId?: string;
  poolStatus?: "direct" | "open" | "assigned";
  requestedMaidId?: string;
  scheduledDate?: string;
  service?: string;
  serviceAddress?: string;
  serviceCity?: string;
  serviceZip?: string;
  source?: "main_page" | "maid_profile";
  status?: string;
};

type DashboardSection =
  | "overview"
  | "jobs"
  | "plan"
  | "equipment"
  | "earnings"
  | "profile";

type StripeSettings = {
  currency: string;
  starterKitPrice: number;
  maidHourlyRate: number;
  packagePrice: number;
  publishableKey?: string;
  stripePriceId?: string;
  stripeMode: "sandbox" | "live";
  uniformPrice: number;
  uniformSizes: string[];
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
};

type DeliveryAddress = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  zip: string;
};

type EquipmentOrderInput = {
  deliveryAddress?: DeliveryAddress;
  orderType: "uniform" | "starter_kit";
  paymentMethod: "pay_now" | "deduct";
  price: number;
  size?: string;
};

type PendingPayment = {
  amount: number;
  clientSecret: string;
  equipmentInput?: EquipmentOrderInput;
  label: string;
  publishableKey: string;
  purpose: "subscription" | "equipment";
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

function statusClass(status: (typeof credentials)[number]["status"]) {
  if (status === "Verified") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }

  if (status === "Action Needed") {
    return "bg-red-50 text-red-700 ring-red-200";
  }

  return "bg-amber-50 text-amber-700 ring-amber-200";
}

export default function HomePage() {
  const router = useRouter();
  const [activeSection, setActiveSection] =
    useState<DashboardSection>("overview");
  const [wizardStep, setWizardStep] = useState(1);
  const [businessName, setBusinessName] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [styleTrait, setStyleTrait] = useState(68);
  const [selectedPalette, setSelectedPalette] = useState(palettes[0]);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [openCredential, setOpenCredential] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [maidName, setMaidName] = useState("Partner account");
  const [maidProfile, setMaidProfile] = useState<MaidProfile | null>(null);
  const [Jobs, setJobs] = useState<JobRecord[]>([]);
  const [subscriptionMessage, setSubscriptionMessage] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [stripeSettings, setStripeSettings] = useState(defaultStripeSettings);
  const [maidLevels, setMaidLevels] = useState<MaidLevel[]>(defaultMaidLevels);
  const [pendingPayment, setPendingPayment] = useState<PendingPayment | null>(
    null,
  );

  const totalHours = maidProfile?.totalHours ?? 0;
  const nextMilestone = 100;
  const progress = Math.min(100, Math.round((totalHours / nextMilestone) * 100));
  const projectedEarnings = Number(maidProfile?.earnings?.currentMonth ?? 0);
  const lifetimeEarnings = Number(maidProfile?.earnings?.lifetime ?? 0);
  const subscriptionStatus = maidProfile?.subscriptionStatus ?? "inactive";
  const subscriptionEndsAt = getSubscriptionEndDate(maidProfile);
  const hasActiveSubscription =
    subscriptionStatus === "active" &&
    (!subscriptionEndsAt || subscriptionEndsAt.getTime() >= Date.now());
  const isBlocked = maidProfile?.isBlocked === true;
  const profilePreviewHref = `/maids/${
    maidProfile?.profileSlug || currentUserId || ""
  }`;
  const canWork =
    !isBlocked &&
    maidProfile?.onboardingStatus === "ACTIVE" &&
    maidProfile?.isPublished === true &&
    hasActiveSubscription;
  const currentLevel = getMaidLevel(maidProfile, maidLevels);
  const nextLevel = getNextMaidLevel(maidProfile, maidLevels);
  const levelProgress = getLevelProgress(
    lifetimeEarnings,
    totalHours,
    currentLevel,
    nextLevel,
  );

  const navItems = useMemo(
    () => [
      {
        id: "overview" as const,
        label: "Dashboard",
        icon: LayoutDashboard,
      },
      {
        id: "jobs" as const,
        label: "Jobs",
        icon: ClipboardCheck,
      },
      {
        id: "plan" as const,
        label: "Plan Details",
        icon: ShieldCheck,
      },
      {
        id: "equipment" as const,
        label: "Uniform & Kit",
        icon: PackageCheck,
      },
      {
        id: "earnings" as const,
        label: "Earnings",
        icon: Banknote,
      },
      {
        id: "profile" as const,
        label: "Profile Management",
        icon: UserRoundPlus,
      },
    ],
    [],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      setCurrentUserId(user.uid);
      setMaidName(user.displayName || "Partner account");

          try {
            const profileSnap = await getDoc(doc(db, "users", user.uid));
        const profile = profileSnap.data();
        setMaidProfile(profile ?? null);

        if (typeof profile?.displayName === "string") {
          setMaidName(profile.displayName);
        } else if (typeof profile?.firstName === "string") {
          setMaidName(`${profile.firstName} ${profile.lastName ?? ""}`.trim());
        }

        if (typeof profile?.displayName === "string") {
          setBusinessName(`${profile.displayName} Services`);
        }

        if (typeof profile?.zipCode === "string") {
          setZipCode(profile.zipCode);
        }

        return onSnapshot(collection(db, "jobs"), (snapshot) => {
          const allJobs = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as JobRecord[];
          const maidZip = String(profile?.zipCode ?? "").trim().toLowerCase();
          const maidCity = String(profile?.city ?? "").trim().toLowerCase();

          setJobs(
            allJobs.filter((Job) => {
              const isAssignedToMe =
                Job.maidId === user.uid && Job.poolStatus !== "open";
              const isDirectForMe =
                Job.poolStatus === "direct" &&
                (Job.maidId === user.uid || Job.requestedMaidId === user.uid);
              const isDeclined = Job.declinedMaidIds?.includes(user.uid);
              const isOpenPool = Job.poolStatus === "open" && !isDeclined;
              const zipMatches =
                maidZip && String(Job.serviceZip ?? "").toLowerCase() === maidZip;
              const cityMatches =
                maidCity &&
                String(Job.serviceCity ?? "").trim().toLowerCase() === maidCity;

              return (
                isAssignedToMe ||
                isDirectForMe ||
                (isOpenPool && (zipMatches || cityMatches))
              );
            }),
          );
        });
      } finally {
        setAuthLoading(false);
      }
    });

    return unsubscribe;
  }, [router]);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, "settings", "stripe"), (snapshot) => {
      setStripeSettings({
        ...defaultStripeSettings,
        ...(snapshot.data() as Partial<StripeSettings> | undefined),
      });
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, "settings", "maidLevels"), (snapshot) => {
      const data = snapshot.data() as { levels?: MaidLevel[] } | undefined;
      setMaidLevels(data?.levels?.length ? data.levels : defaultMaidLevels);
    });

    return unsubscribe;
  }, []);

  async function handleLogout() {
    await signOut(auth);
    router.replace("/login");
  }

  async function handleSaveProfileBranding({
    logoFile,
    tagline,
  }: {
    logoFile: File | null;
    tagline: string;
  }) {
    if (!currentUserId) {
      throw new Error("No Firebase user session found.");
    }

    let logoUrl = maidProfile?.logoUrl ?? "";

    if (logoFile) {
      const logoRef = ref(
        storage,
        `maids/${currentUserId}/branding/${Date.now()}-${logoFile.name}`,
      );
      await uploadBytes(logoRef, logoFile);
      logoUrl = await getDownloadURL(logoRef);
    }

    await updateDoc(doc(db, "users", currentUserId), {
      logoUrl,
      tagline,
      updatedAt: serverTimestamp(),
    });

    setMaidProfile((current) => ({
      ...(current ?? {}),
      logoUrl,
      tagline,
    }));
  }

  async function handleStartSubscription() {
    setSubscriptionMessage("");

    try {
      await openStripePayment({
        amount: stripeSettings.packagePrice,
        label: "Monthly subscription",
        purpose: "subscription",
      });
    } catch (error) {
      setSubscriptionMessage(
        error instanceof Error
          ? error.message
          : "Could not start subscription payment.",
      );
    }
  }

  async function openStripePayment({
    amount,
    equipmentInput,
    label,
    purpose,
  }: {
    amount: number;
    equipmentInput?: EquipmentOrderInput;
    label: string;
    purpose: "subscription" | "equipment";
  }) {
    const paymentIntent = await createPaymentIntent(Math.round(amount * 100));

    if (!paymentIntent.paymentIntent || !paymentIntent.publishableKey) {
      throw new Error("Stripe test payment could not be started.");
    }

    setPendingPayment({
      amount,
      clientSecret: paymentIntent.paymentIntent,
      equipmentInput,
      label,
      publishableKey: paymentIntent.publishableKey,
      purpose,
    });
  }

  async function handlePaymentSuccess(payment: PendingPayment) {
    if (!currentUserId) {
      throw new Error("No Firebase user session found.");
    }

    if (payment.purpose === "subscription") {
      const period = getMonthlySubscriptionPeriod();

      await updateDoc(doc(db, "users", currentUserId), {
        subscriptionAmount: stripeSettings.packagePrice,
        subscriptionCurrency: stripeSettings.currency,
        subscriptionEndsAt: period.endsAt,
        subscriptionSource:
          stripeSettings.stripeMode === "live" ? "stripe_live" : "stripe_test",
        subscriptionStartedAt: period.startedAt,
        subscriptionStatus: "active",
        updatedAt: serverTimestamp(),
      });

      setMaidProfile((current) => ({
        ...(current ?? {}),
        subscriptionEndsAt: period.endsAt,
        subscriptionStartedAt: period.startedAt,
        subscriptionStatus: "active",
      }));
      setSubscriptionMessage("Test payment succeeded. Subscription is active.");
    } else if (payment.equipmentInput) {
      await saveEquipmentOrder(payment.equipmentInput);
    }

    setPendingPayment(null);
  }

  async function handleOrderEquipment(input: EquipmentOrderInput) {
    if (!currentUserId) {
      throw new Error("No Firebase user session found.");
    }

    if (input.paymentMethod === "pay_now") {
      await openStripePayment({
        amount: input.price,
        equipmentInput: input,
        label: input.orderType === "uniform" ? "Uniform" : "Starter kit",
        purpose: "equipment",
      });
      return;
    }

    await saveEquipmentOrder(input);
  }

  async function saveEquipmentOrder(input: EquipmentOrderInput) {
    if (!currentUserId) {
      throw new Error("No Firebase user session found.");
    }

    const paymentStatus =
      input.paymentMethod === "pay_now" ? "paid" : "deduct_from_earnings";
    const orderStatus =
      input.paymentMethod === "pay_now" ? "paid" : "deduction_pending";
    const orderDocId =
      input.orderType === "uniform" ? "uniform" : "starter_kit";
    const userRef = doc(db, "users", currentUserId);
    const orderRef = doc(
      db,
      "users",
      currentUserId,
      "onboardingOrders",
      orderDocId,
    );

    const orderRecord = {
      currency: stripeSettings.currency,
      orderType: input.orderType,
      paymentMethod: input.paymentMethod,
      paymentStatus,
      price: input.price,
      status: orderStatus,
      updatedAt: serverTimestamp(),
      ...(input.orderType === "uniform" ? { size: input.size ?? "" } : {}),
      ...(input.deliveryAddress
        ? { deliveryAddress: input.deliveryAddress }
        : {}),
    };

    if (input.orderType === "uniform") {
      await updateDoc(userRef, {
        uniformOrdered: true,
        uniformSize: input.size ?? "",
        uniformPaymentMethod: input.paymentMethod,
        uniformPaymentStatus: paymentStatus,
        uniformOrderStatus: orderStatus,
        uniformPrice: input.price,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        toolsOrdered: true,
        kitPaymentMethod: input.paymentMethod,
        kitPaymentStatus: paymentStatus,
        kitOrderStatus: orderStatus,
        kitPrice: input.price,
        kitDeliveryAddress: input.deliveryAddress ?? {
          line1: "",
          line2: "",
          city: "",
          state: "",
          zip: "",
        },
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(
      orderRef,
      {
        ...orderRecord,
        createdAt: serverTimestamp(),
      },
      { merge: true },
    );

    setMaidProfile((current) => ({
      ...(current ?? {}),
      ...(input.orderType === "uniform"
        ? {
            uniformOrdered: true,
            uniformSize: input.size ?? "",
            uniformPaymentMethod: input.paymentMethod,
            uniformPaymentStatus: paymentStatus,
            uniformOrderStatus: orderStatus,
            uniformPrice: input.price,
          }
        : {
            toolsOrdered: true,
            kitPaymentMethod: input.paymentMethod,
            kitPaymentStatus: paymentStatus,
            kitOrderStatus: orderStatus,
            kitPrice: input.price,
            kitDeliveryAddress: input.deliveryAddress,
          }),
    }));
  }

  async function handleAcceptJob(Job: JobRecord) {
    if (!currentUserId) {
      return;
    }

    await runTransaction(db, async (transaction) => {
      const jobRef = doc(db, "jobs", Job.id);
      const jobSnap = await transaction.get(jobRef);
      const current = jobSnap.data() as JobRecord | undefined;

      if (!current) {
        throw new Error("Job no longer exists.");
      }

      if (
        current.poolStatus === "assigned" &&
        current.maidId &&
        current.maidId !== currentUserId
      ) {
        throw new Error("Another maid already accepted this job.");
      }

      if (
        current.poolStatus === "direct" &&
        current.maidId &&
        current.maidId !== currentUserId
      ) {
        throw new Error("This direct job belongs to another maid.");
      }

      transaction.update(jobRef, {
        acceptedAt: serverTimestamp(),
        acceptedBy: currentUserId,
        maidId: currentUserId,
        poolStatus: "assigned",
        status: "accepted",
        updatedAt: serverTimestamp(),
      });
    });
  }

  async function handlePassJob(Job: JobRecord) {
    if (!currentUserId) {
      return;
    }

    await updateDoc(doc(db, "jobs", Job.id), {
      declinedMaidIds: arrayUnion(currentUserId),
      maidId: Job.maidId === currentUserId ? "" : Job.maidId ?? "",
      poolStatus: "open",
      releasedToPoolAt: serverTimestamp(),
      status: "pool_open",
      updatedAt: serverTimestamp(),
    });
  }

  async function handleRequestExtraTime(Job: JobRecord, hours: number) {
    if (!currentUserId || hours < 1) {
      return;
    }

    const hourlyRate = Number(Job.hourlyRate ?? 35);
    await updateDoc(doc(db, "jobs", Job.id), {
      extraTimeRequest: {
        amount: hours * hourlyRate,
        hours,
        requestedAt: serverTimestamp(),
        status: "pending",
      },
      status: "extra_time_requested",
      updatedAt: serverTimestamp(),
    });
  }

  async function handleRequestJobCompletion(Job: JobRecord) {
    if (!currentUserId || Job.maidId !== currentUserId) {
      return;
    }

    await updateDoc(doc(db, "jobs", Job.id), {
      completionRequest: {
        requestedAt: serverTimestamp(),
        status: "pending",
      },
      status: "completion_pending",
      updatedAt: serverTimestamp(),
    });
  }

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-4 text-slate-950">
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto grid size-12 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck size={24} />
          </div>
          <p className="mt-4 font-semibold">Checking Firebase session...</p>
          <p className="mt-1 text-sm text-slate-500">
            Loading maid dashboard.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 transform bg-slate-950 px-5 py-6 text-white shadow-2xl transition-transform lg:static lg:translate-x-0 ${
            mobileNavOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <SiteLogo dark size="sm" />
              <div className="sr-only">
                <h1>SpeedyMaids Partner Console</h1>
              </div>
            </div>
            <button
              aria-label="Close menu"
              className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
              onClick={() => setMobileNavOpen(false)}
            >
              <X size={20} />
            </button>
          </div>

          <nav className="mt-10 space-y-2">
            {navItems.map((item) => (
              <button
                className={`flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm font-medium transition ${
                  activeSection === item.id
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-200 hover:bg-white/10"
                }`}
                key={item.label}
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileNavOpen(false);
                }}
                type="button"
              >
                <span className="flex items-center gap-3">
                  <item.icon size={18} />
                  {item.label}
                </span>
              </button>
            ))}
          </nav>

          <div className="mt-10 rounded-lg border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
              Partner status
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-200">
              {isBlocked
                ? "Your account is blocked by admin. Please contact support before accepting new jobs."
                : canWork
                ? "Your profile is approved and ready for customer jobs."
                : `Complete admin approval and the ${formatMoney(
                    stripeSettings.packagePrice,
                    stripeSettings.currency,
                  )} plan to start working.`}
            </p>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur md:px-8">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  aria-label="Open menu"
                  className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
                  onClick={() => setMobileNavOpen(true)}
                >
                  <Menu size={20} />
                </button>
                <div>
                  <p className="text-sm text-slate-500">Welcome back</p>
                  <h2 className="text-xl font-semibold md:text-2xl">
                    {maidName} · {getSectionTitle(activeSection)}
                  </h2>
                </div>
              </div>
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  href={profilePreviewHref}
                  target="_blank"
                >
                  <Store size={18} />
                  Preview profile
                </Link>
                <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                  <ShieldCheck className="text-emerald-600" size={18} />
                  Firebase session
                </div>
                <button
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  onClick={handleLogout}
                  type="button"
                >
                  Logout
                </button>
              </div>
            </div>
          </header>

          <div className="space-y-8 p-4 md:p-8">
            {activeSection === "overview" ? (
              <>
                <DashboardHome
                  canWork={canWork}
                  currentLevel={currentLevel}
                  isBlocked={isBlocked}
                  lifetimeEarnings={lifetimeEarnings}
                  levelProgress={levelProgress}
                  nextLevel={nextLevel}
                  nextMilestone={nextMilestone}
                  packagePrice={stripeSettings.packagePrice}
                  progress={progress}
                  projectedEarnings={projectedEarnings}
                  subscriptionCurrency={stripeSettings.currency}
                  subscriptionStatus={subscriptionStatus}
                  totalHours={totalHours}
                />
                <section className="grid gap-8 xl:grid-cols-[420px_minmax(0,1fr)]">
                  <SubscriptionCard
                    canWork={canWork}
                    currency={stripeSettings.currency}
                    hasActiveSubscription={hasActiveSubscription}
                    isBlocked={isBlocked}
                    message={subscriptionMessage}
                    onStartSubscription={handleStartSubscription}
                    packagePrice={stripeSettings.packagePrice}
                    profile={maidProfile}
                  />
                  <JobHistory
                    Jobs={Jobs}
                    canWork={canWork}
                    currentUserId={currentUserId}
                    onAcceptJob={handleAcceptJob}
                    onPassJob={handlePassJob}
                    onRequestJobCompletion={handleRequestJobCompletion}
                    onRequestExtraTime={handleRequestExtraTime}
                  />
                </section>
              </>
            ) : null}

            {activeSection === "jobs" ? (
              <JobHistory
                Jobs={Jobs}
                canWork={canWork}
                currentUserId={currentUserId}
                onAcceptJob={handleAcceptJob}
                onPassJob={handlePassJob}
                onRequestJobCompletion={handleRequestJobCompletion}
                onRequestExtraTime={handleRequestExtraTime}
              />
            ) : null}

            {activeSection === "plan" ? (
              <SubscriptionCard
                canWork={canWork}
                currency={stripeSettings.currency}
                hasActiveSubscription={hasActiveSubscription}
                isBlocked={isBlocked}
                message={subscriptionMessage}
                onStartSubscription={handleStartSubscription}
                packagePrice={stripeSettings.packagePrice}
                profile={maidProfile}
              />
            ) : null}

            {activeSection === "equipment" ? (
              <EquipmentPurchasePanel
                currentUserId={currentUserId}
                onOrder={handleOrderEquipment}
                profile={maidProfile}
                settings={stripeSettings}
              />
            ) : null}

            {activeSection === "earnings" ? (
              <EarningsPanel
                Jobs={Jobs}
                lifetimeEarnings={lifetimeEarnings}
                projectedEarnings={projectedEarnings}
                totalHours={totalHours}
              />
            ) : null}

            {activeSection === "profile" ? (
              <>
                <section className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_420px]">
                  <ProfileBrandingCard
                    businessName={businessName}
                    key={`${maidProfile?.logoUrl ?? "no-logo"}-${maidProfile?.tagline ?? "no-tagline"}`}
                    onSave={handleSaveProfileBranding}
                    previewHref={profilePreviewHref}
                    profile={maidProfile}
                    setBusinessName={setBusinessName}
                  />

                  <MarketplacePreview
                    businessName={businessName}
                    palette={selectedPalette}
                    styleTrait={styleTrait}
                    zipCode={zipCode}
                    logoUrl={maidProfile?.logoUrl}
                    tagline={maidProfile?.tagline}
                  />
                </section>

                <section className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_420px]">
                  <BrandIntakeWizard
                    businessName={businessName}
                    palette={selectedPalette}
                    palettes={palettes}
                    setBusinessName={setBusinessName}
                    setPalette={setSelectedPalette}
                    setPaywallOpen={setPaywallOpen}
                    setStep={setWizardStep}
                    setStyleTrait={setStyleTrait}
                    setZipCode={setZipCode}
                    step={wizardStep}
                    styleTrait={styleTrait}
                    zipCode={zipCode}
                  />

                  <CredentialsChecklist
                    openCredential={openCredential}
                    setOpenCredential={setOpenCredential}
                  />
                  <RegistrationSnapshot profile={maidProfile} />
                </section>
              </>
            ) : null}
          </div>
        </section>
      </div>

      {paywallOpen ? (
        <PaywallModal
          businessName={businessName}
          onClose={() => setPaywallOpen(false)}
        />
      ) : null}
      {pendingPayment ? (
        <StripePaymentModal
          currency={stripeSettings.currency}
          onClose={() => setPendingPayment(null)}
          onSuccess={handlePaymentSuccess}
          payment={pendingPayment}
        />
      ) : null}
    </main>
  );
}

function DashboardHome({
  canWork,
  currentLevel,
  isBlocked,
  lifetimeEarnings,
  levelProgress,
  nextLevel,
  nextMilestone,
  packagePrice,
  progress,
  projectedEarnings,
  subscriptionCurrency,
  subscriptionStatus,
  totalHours,
}: {
  canWork: boolean;
  currentLevel: MaidLevel;
  isBlocked: boolean;
  lifetimeEarnings: number;
  levelProgress: number;
  nextLevel: MaidLevel | null;
  nextMilestone: number;
  packagePrice: number;
  progress: number;
  projectedEarnings: number;
  subscriptionCurrency: string;
  subscriptionStatus: string;
  totalHours: number;
}) {
  const remainingBusiness = nextLevel
    ? Math.max(0, nextLevel.minLifetimeBusiness - lifetimeEarnings)
    : 0;
  const remainingHours = nextLevel
    ? Math.max(0, nextLevel.minTotalHours - totalHours)
    : 0;

  return (
    <section>
      <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">Sync widget</p>
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Home dashboard status
          </h2>
        </div>
          <p className="max-w-2xl text-sm leading-6 text-slate-600">
            Track approval, subscription, hours, and earnings from Firestore.
          </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <MetricCard
          icon={<BadgeCheck size={24} />}
          label="Current operational tier"
          title={isBlocked ? "Blocked" : currentLevel.name}
        >
          <div
            className="mt-4 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white ring-1 ring-slate-200"
            style={{ backgroundColor: currentLevel.badgeColor || "#2563EB" }}
          >
            <BriefcaseBusiness size={16} />
            {isBlocked
              ? "Admin has paused this account"
              : canWork
                ? "Ready to receive jobs"
                : "Approval or subscription needed"}
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {currentLevel.description}
          </p>
        </MetricCard>

        <MetricCard
          icon={<Clock3 size={24} />}
          label="Live tracking hours"
          title={`${totalHours} / ${nextMilestone} hours`}
        >
          <div className="mt-5">
            <div className="h-3 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-3 flex justify-between text-xs font-medium text-slate-500">
              <span>{progress}% complete</span>
              <span>{nextMilestone - totalHours}h to unlock</span>
            </div>
          </div>
        </MetricCard>

        <MetricCard
          icon={<ShieldCheck size={24} />}
          label="Current subscription"
          title={
            subscriptionStatus === "active"
              ? `${formatMoney(packagePrice, subscriptionCurrency)} active`
              : `${formatMoney(packagePrice, subscriptionCurrency)} inactive`
          }
        >
          <div className="mt-4 flex flex-wrap gap-2">
            {["Monthly plan", "Admin approval", "Profile publish"].map((badge) => (
              <span
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100"
                key={badge}
              >
                <Check size={14} />
                {badge}
              </span>
            ))}
          </div>
        </MetricCard>
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">
              Estimated earnings this month
            </p>
            <p className="mt-1 text-3xl font-semibold">
              ${projectedEarnings.toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            Lifetime earnings: ${lifetimeEarnings.toLocaleString()}
          </div>
        </div>
        <div className="mt-5 rounded-lg bg-slate-50 p-4 ring-1 ring-slate-200">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-700">
                Current level: {currentLevel.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {nextLevel
                  ? `Next level: ${nextLevel.name}`
                  : "Highest admin-defined level reached."}
              </p>
            </div>
            <span
              className="rounded-lg px-3 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: currentLevel.badgeColor || "#2563EB" }}
            >
              {currentLevel.name}
            </span>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${levelProgress}%` }}
            />
          </div>
          {nextLevel ? (
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-lg bg-white px-4 py-3 ring-1 ring-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Progress
                </p>
                <p className="mt-1 text-xl font-semibold">{levelProgress}%</p>
              </div>
              <div className="rounded-lg bg-white px-4 py-3 ring-1 ring-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Business needed
                </p>
                <p className="mt-1 text-xl font-semibold">
                  ${remainingBusiness.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg bg-white px-4 py-3 ring-1 ring-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Hours needed
                </p>
                <p className="mt-1 text-xl font-semibold">{remainingHours}h</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
              You have reached the highest level configured by admin.
            </p>
          )}
          {nextLevel ? (
            <p className="mt-4 text-sm leading-6 text-slate-600">
              To upgrade to {nextLevel.name}, complete enough paid jobs to add{" "}
              <span className="font-semibold">
                ${remainingBusiness.toLocaleString()} lifetime business
              </span>{" "}
              and{" "}
              <span className="font-semibold">{remainingHours} verified hours</span>.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function SubscriptionCard({
  canWork,
  currency,
  hasActiveSubscription,
  isBlocked,
  message,
  onStartSubscription,
  packagePrice,
  profile,
}: {
  canWork: boolean;
  currency: string;
  hasActiveSubscription: boolean;
  isBlocked: boolean;
  message: string;
  onStartSubscription: () => void;
  packagePrice: number;
  profile: MaidProfile | null;
}) {
  const subscriptionStartedAt = formatDateValue(profile?.subscriptionStartedAt);
  const subscriptionEndsAt = formatSubscriptionEndDate(profile);

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-emerald-700">Subscription</p>
      <h2 className="mt-1 text-2xl font-semibold">
        {formatMoney(packagePrice, currency)} monthly plan
      </h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Maid must have an active subscription and admin approval before the
        profile can be published and start receiving jobs.
      </p>
      <div className="mt-5 space-y-3">
        {[
          ["Admin approval", profile?.onboardingStatus === "ACTIVE" ? "Approved" : "Pending"],
          ["Admin block", isBlocked ? "Blocked" : "Clear"],
          ["Profile", profile?.isPublished ? "Published" : "Not published"],
          ["Subscription", hasActiveSubscription ? "Active" : "Inactive"],
          ["Started", subscriptionStartedAt || "Not started"],
          ["Ends", subscriptionEndsAt || "Not available"],
          ["Working status", canWork ? "Can work" : "Locked"],
        ].map(([label, value]) => (
          <div
            className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm ring-1 ring-slate-200"
            key={label}
          >
            <span className="text-slate-500">{label}</span>
            <span className="font-semibold">{value}</span>
          </div>
        ))}
      </div>
      {hasActiveSubscription ? (
        <div className="mt-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
          Monthly subscription is active.
        </div>
      ) : (
        <button
          className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          onClick={onStartSubscription}
          type="button"
        >
          Pay {formatMoney(packagePrice, currency)} and start working
        </button>
      )}
      {message ? (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700 ring-1 ring-amber-100">
          {message}
        </p>
      ) : null}
    </section>
  );
}

function EquipmentPurchasePanel({
  currentUserId,
  onOrder,
  profile,
  settings,
}: {
  currentUserId: string;
  onOrder: (input: EquipmentOrderInput) => Promise<void>;
  profile: MaidProfile | null;
  settings: StripeSettings;
}) {
  const defaultAddress = profile?.kitDeliveryAddress ?? profile?.address ?? {
    line1: "",
    line2: "",
    city: profile?.city ?? "",
    state: "",
    zip: profile?.zipCode ?? "",
  };
  const [uniformSize, setUniformSize] = useState(
    profile?.uniformSize || settings.uniformSizes[0] || "Medium (M)",
  );
  const [uniformPaymentMethod, setUniformPaymentMethod] =
    useState<"pay_now" | "deduct">("pay_now");
  const [kitPaymentMethod, setKitPaymentMethod] =
    useState<"pay_now" | "deduct">("pay_now");
  const [kitAddress, setKitAddress] = useState<DeliveryAddress>(defaultAddress);
  const [message, setMessage] = useState("");
  const [isOrdering, setIsOrdering] = useState<"uniform" | "starter_kit" | "">(
    "",
  );
  const uniformPrice = Number(settings.uniformPrice ?? 50);
  const starterKitPrice = Number(settings.starterKitPrice ?? 150);
  const deductionBalance =
    (profile?.uniformPaymentStatus === "deduct_from_earnings"
      ? Number(profile.uniformPrice ?? uniformPrice)
      : 0) +
    (profile?.kitPaymentStatus === "deduct_from_earnings"
      ? Number(profile.kitPrice ?? starterKitPrice)
      : 0);

  function updateAddress(field: keyof DeliveryAddress, value: string) {
    setKitAddress((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function submitUniform(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsOrdering("uniform");

    try {
      await onOrder({
        orderType: "uniform",
        paymentMethod: uniformPaymentMethod,
        price: uniformPrice,
        size: uniformSize,
      });
      setMessage("Uniform order saved.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save uniform order.",
      );
    } finally {
      setIsOrdering("");
    }
  }

  async function submitStarterKit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsOrdering("starter_kit");

    try {
      await onOrder({
        deliveryAddress: kitAddress,
        orderType: "starter_kit",
        paymentMethod: kitPaymentMethod,
        price: starterKitPrice,
      });
      setMessage("Starter kit order saved.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not save starter kit order.",
      );
    } finally {
      setIsOrdering("");
    }
  }

  return (
    <section className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-medium text-emerald-700">
              Onboarding equipment
            </p>
            <h2 className="mt-1 text-2xl font-semibold">
              Uniform and starter kit
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Order your SpeedyMaids uniform and starter kit. Pay now through
              Stripe or choose deduction from future earnings.
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm ring-1 ring-slate-200">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Deduction balance
            </span>
            <span className="mt-1 block text-xl font-semibold">
              {formatMoney(deductionBalance, settings.currency)}
            </span>
          </div>
        </div>
        {message ? (
          <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200">
            {message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <form
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
          onSubmit={submitUniform}
        >
          <div className="flex items-start gap-3">
            <span className="grid size-11 place-items-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <Shirt size={22} />
            </span>
            <div>
              <h3 className="text-xl font-semibold">Uniform</h3>
              <p className="mt-1 text-sm text-slate-600">
                {formatMoney(uniformPrice, settings.currency)} one-time order
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            <label className="block">
              <span className="text-sm font-semibold text-slate-700">
                Uniform size
              </span>
              <select
                className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                onChange={(event) => setUniformSize(event.target.value)}
                value={uniformSize}
              >
                {settings.uniformSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>

            <PaymentMethodPicker
              name="uniform-payment"
              onChange={setUniformPaymentMethod}
              value={uniformPaymentMethod}
            />
          </div>

          <EquipmentStatusRows
            rows={[
              ["Ordered", profile?.uniformOrdered ? "Yes" : "No"],
              ["Size", profile?.uniformSize || "Not selected"],
              [
                "Payment",
                formatEquipmentPayment(profile?.uniformPaymentMethod),
              ],
              ["Status", formatEquipmentStatus(profile?.uniformPaymentStatus)],
            ]}
          />

          <button
            className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={!currentUserId || isOrdering !== "" || profile?.uniformOrdered}
            type="submit"
          >
            {profile?.uniformOrdered
              ? "Uniform ordered"
              : isOrdering === "uniform"
                ? "Saving..."
                : "Order uniform"}
          </button>
        </form>

        <form
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
          onSubmit={submitStarterKit}
        >
          <div className="flex items-start gap-3">
            <span className="grid size-11 place-items-center rounded-lg bg-blue-50 text-blue-700 ring-1 ring-blue-100">
              <PackageCheck size={22} />
            </span>
            <div>
              <h3 className="text-xl font-semibold">Starter kit</h3>
              <p className="mt-1 text-sm text-slate-600">
                {formatMoney(starterKitPrice, settings.currency)} equipment kit
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field
              label="Address line 1"
              onChange={(value) => updateAddress("line1", value)}
              value={kitAddress.line1}
            />
            <Field
              label="Address line 2"
              onChange={(value) => updateAddress("line2", value)}
              value={kitAddress.line2}
            />
            <Field
              label="City"
              onChange={(value) => updateAddress("city", value)}
              value={kitAddress.city}
            />
            <Field
              label="State"
              onChange={(value) => updateAddress("state", value)}
              value={kitAddress.state}
            />
            <Field
              label="Zip"
              onChange={(value) => updateAddress("zip", value)}
              value={kitAddress.zip}
            />
          </div>

          <div className="mt-4">
            <PaymentMethodPicker
              name="kit-payment"
              onChange={setKitPaymentMethod}
              value={kitPaymentMethod}
            />
          </div>

          <EquipmentStatusRows
            rows={[
              ["Ordered", profile?.toolsOrdered ? "Yes" : "No"],
              ["Payment", formatEquipmentPayment(profile?.kitPaymentMethod)],
              ["Status", formatEquipmentStatus(profile?.kitPaymentStatus)],
              [
                "Delivery",
                formatDeliveryAddress(profile?.kitDeliveryAddress) ||
                  "Not provided",
              ],
            ]}
          />

          <button
            className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={!currentUserId || isOrdering !== "" || profile?.toolsOrdered}
            type="submit"
          >
            {profile?.toolsOrdered
              ? "Starter kit ordered"
              : isOrdering === "starter_kit"
                ? "Saving..."
                : "Order starter kit"}
          </button>
        </form>
      </div>
    </section>
  );
}

function PaymentMethodPicker({
  name,
  onChange,
  value,
}: {
  name: string;
  onChange: (value: "pay_now" | "deduct") => void;
  value: "pay_now" | "deduct";
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-slate-700">
        Payment method
      </legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {[
          ["pay_now", "Pay now with Stripe", "Marks the order as paid."],
          [
            "deduct",
            "Deduct from earnings",
            "Admin can deduct this from future payouts.",
          ],
        ].map(([method, label, description]) => (
          <label
            className={`rounded-lg border p-3 text-sm transition ${
              value === method
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-slate-200 bg-white text-slate-700"
            }`}
            key={method}
          >
            <input
              checked={value === method}
              className="mr-2"
              name={name}
              onChange={() => onChange(method as "pay_now" | "deduct")}
              type="radio"
            />
            <span className="font-semibold">{label}</span>
            <span className="mt-1 block text-xs leading-5 text-slate-500">
              {description}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function EquipmentStatusRows({ rows }: { rows: string[][] }) {
  return (
    <div className="mt-5 space-y-2">
      {rows.map(([label, value]) => (
        <div
          className="flex items-start justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200"
          key={label}
        >
          <span className="text-slate-500">{label}</span>
          <span className="max-w-[220px] text-right font-semibold">{value}</span>
        </div>
      ))}
    </div>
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

function JobHistory({
  canWork,
  currentUserId,
  Jobs,
  onAcceptJob,
  onPassJob,
  onRequestJobCompletion,
  onRequestExtraTime,
}: {
  canWork: boolean;
  currentUserId: string;
  Jobs: JobRecord[];
  onAcceptJob: (Job: JobRecord) => Promise<void>;
  onPassJob: (Job: JobRecord) => Promise<void>;
  onRequestJobCompletion: (Job: JobRecord) => Promise<void>;
  onRequestExtraTime: (Job: JobRecord, hours: number) => Promise<void>;
}) {
  const openPoolCount = Jobs.filter((Job) => Job.poolStatus === "open").length;

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-5">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-700">Jobs</p>
            <h2 className="mt-1 text-2xl font-semibold">
              My jobs and local pool
            </h2>
          </div>
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
            {openPoolCount} open pool jobs
          </p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Service</th>
              <th className="px-5 py-3">Area</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Hours</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Earnings</th>
              <th className="px-5 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {Jobs.length === 0 ? (
              <tr>
                <td className="px-5 py-6 text-slate-500" colSpan={8}>
                  No jobs available.
                </td>
              </tr>
            ) : null}
            {Jobs.map((Job) => (
              <tr key={Job.id}>
                <td className="px-5 py-4 font-semibold">
                  {Job.customerName}
                  {Job.source === "maid_profile" ? (
                    <span className="mt-1 block text-xs font-medium text-slate-500">
                      Direct profile request
                    </span>
                  ) : null}
                </td>
                <td className="px-5 py-4">{Job.service}</td>
                <td className="px-5 py-4">
                  {[Job.serviceCity, Job.serviceZip].filter(Boolean).join(" ")}
                </td>
                <td className="px-5 py-4">{Job.scheduledDate}</td>
                <td className="px-5 py-4">{Job.bookingHours ?? 3}h</td>
                <td className="px-5 py-4">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {formatJobStatus(Job)}
                  </span>
                </td>
                <td className="px-5 py-4">
                  ${Number(Job.amount ?? 0).toLocaleString()}
                </td>
                <td className="px-5 py-4">
                  <JobAction
                    canWork={canWork}
                    currentUserId={currentUserId}
                    Job={Job}
                    onAcceptJob={onAcceptJob}
                    onPassJob={onPassJob}
                    onRequestJobCompletion={onRequestJobCompletion}
                    onRequestExtraTime={onRequestExtraTime}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function JobAction({
  canWork,
  currentUserId,
  Job,
  onAcceptJob,
  onPassJob,
  onRequestJobCompletion,
  onRequestExtraTime,
}: {
  canWork: boolean;
  currentUserId: string;
  Job: JobRecord;
  onAcceptJob: (Job: JobRecord) => Promise<void>;
  onPassJob: (Job: JobRecord) => Promise<void>;
  onRequestJobCompletion: (Job: JobRecord) => Promise<void>;
  onRequestExtraTime: (Job: JobRecord, hours: number) => Promise<void>;
}) {
  const [message, setMessage] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const [extraHours, setExtraHours] = useState(1);
  const isAcceptedByMe =
    Job.poolStatus === "assigned" && Job.maidId === currentUserId;
  const canAccept =
    canWork &&
    (Job.poolStatus === "open" ||
      (Job.poolStatus === "direct" && Job.maidId === currentUserId));
  const canPass =
    canWork &&
    (Job.poolStatus === "open" ||
      (Job.poolStatus === "direct" && Job.maidId === currentUserId));

  async function runAction(action: "accept" | "pass") {
    setMessage("");
    setIsWorking(true);

    try {
      if (action === "accept") {
        await onAcceptJob(Job);
        setMessage("Accepted");
      } else {
        await onPassJob(Job);
        setMessage("Sent to pool");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Job action failed.");
    } finally {
      setIsWorking(false);
    }
  }

  async function requestExtraTime() {
    setMessage("");
    setIsWorking(true);

    try {
      await onRequestExtraTime(Job, extraHours);
      setMessage("Extra time sent to customer");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not request extra time.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  async function requestCompletion() {
    setMessage("");
    setIsWorking(true);

    try {
      await onRequestJobCompletion(Job);
      setMessage("Completion sent to customer");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not request completion.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  if (isAcceptedByMe) {
    const isCompletionPending = Job.completionRequest?.status === "pending";
    const isCompleted =
      Job.status === "completed" || Job.completionRequest?.status === "approved";

    return (
      <div className="min-w-[220px] rounded-lg border border-slate-200 bg-slate-50 p-3">
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
          {isCompleted
            ? "Completed"
            : isCompletionPending
              ? "Completion pending"
              : "Accepted"}
        </span>
        <button
          className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-lg bg-slate-950 px-3 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
          disabled={isWorking || isCompletionPending || isCompleted}
          onClick={requestCompletion}
          type="button"
        >
          {isCompleted
            ? "Completed"
            : isCompletionPending
              ? "Pending"
              : "Complete job"}
        </button>
        <div className="mt-3 rounded-lg bg-white p-2 ring-1 ring-slate-200">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Extra hours
          </label>
          <div className="flex gap-2">
            <input
              className="h-10 w-16 rounded-lg border border-slate-300 px-2 text-center text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              min={1}
              onChange={(event) =>
                setExtraHours(Math.max(1, Number(event.target.value)))
              }
              type="number"
              value={extraHours}
            />
            <button
              className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
              disabled={isWorking || Job.extraTimeRequest?.status === "pending"}
              onClick={requestExtraTime}
              type="button"
            >
              Ask for time
            </button>
          </div>
        </div>
        {Job.extraTimeRequest?.status === "pending" ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-100">
            Waiting customer approval
          </p>
        ) : null}
        {message ? (
          <span className="mt-2 block text-xs font-semibold text-slate-500">
            {message}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          disabled={!canAccept || isWorking}
          onClick={() => runAction("accept")}
          type="button"
        >
          Accept
        </button>
        <button
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          disabled={!canPass || isWorking}
          onClick={() => runAction("pass")}
          type="button"
        >
          Pass to pool
        </button>
      </div>
      {message ? <span className="text-xs text-slate-500">{message}</span> : null}
    </div>
  );
}

function ProfileBrandingCard({
  businessName,
  onSave,
  previewHref,
  profile,
  setBusinessName,
}: {
  businessName: string;
  onSave: (input: { logoFile: File | null; tagline: string }) => Promise<void>;
  previewHref: string;
  profile: MaidProfile | null;
  setBusinessName: (value: string) => void;
}) {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState(profile?.logoUrl ?? "");
  const [tagline, setTagline] = useState(profile?.tagline ?? "");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSaving(true);

    try {
      await onSave({ logoFile, tagline });
      setLogoFile(null);
      setMessage("Profile branding saved.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save branding.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <p className="text-sm font-medium text-emerald-700">
        Profile management
      </p>
      <h2 className="mt-1 text-2xl font-semibold tracking-tight">
        Logo and tagline
      </h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Upload the logo customers will see on your public job page and set a
        short tagline for SEO and marketplace previews.
      </p>
      <Link
        className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        href={previewHref}
        target="_blank"
      >
        <Store size={17} />
        Preview maid page
      </Link>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Business display name
          </span>
          <input
            className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            onChange={(event) => setBusinessName(event.target.value)}
            value={businessName}
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">Tagline</span>
          <input
            className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
            onChange={(event) => setTagline(event.target.value)}
            value={tagline}
          />
        </label>

        <label className="block rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center">
          <UploadCloud className="mx-auto text-slate-400" size={28} />
          <span className="mt-3 block text-sm font-semibold">
            Upload profile logo
          </span>
          <span className="mt-1 block text-xs text-slate-500">
            JPG, PNG, or WebP recommended.
          </span>
          <input
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setLogoFile(file);

              if (file) {
                setLogoPreview(URL.createObjectURL(file));
              }
            }}
            type="file"
          />
        </label>

        <div className="rounded-lg border border-slate-200 p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Preview
          </p>
          {logoPreview ? (
            <img
              alt={`${businessName} logo preview`}
              className="max-h-24 max-w-full object-contain"
              src={logoPreview}
            />
          ) : null}
          <p className="mt-3 text-lg font-semibold">{businessName}</p>
          <p className="mt-1 text-sm text-slate-600">{tagline}</p>
        </div>

        <button
          className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? "Saving..." : "Save logo and tagline"}
        </button>
        {message ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200">
            {message}
          </p>
        ) : null}
      </form>
    </section>
  );
}

function EarningsPanel({
  Jobs,
  lifetimeEarnings,
  projectedEarnings,
  totalHours,
}: {
  Jobs: JobRecord[];
  lifetimeEarnings: number;
  projectedEarnings: number;
  totalHours: number;
}) {
  const JobEarnings = Jobs.reduce(
    (sum, Job) => sum + Number(Job.amount ?? 0),
    0,
  );

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-700">Earnings</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
          Job income and working hours
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard
          icon={<Banknote size={24} />}
          label="This month"
          title={`$${projectedEarnings.toLocaleString()}`}
        >
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Current month earnings from completed jobs.
          </p>
        </MetricCard>
        <MetricCard
          icon={<BriefcaseBusiness size={24} />}
          label="Lifetime earnings"
          title={`$${lifetimeEarnings.toLocaleString()}`}
        >
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Total business earned through the platform.
          </p>
        </MetricCard>
        <MetricCard
          icon={<Clock3 size={24} />}
          label="Working hours"
          title={`${totalHours}h`}
        >
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Verified working hours synced from Job history.
          </p>
        </MetricCard>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-xl font-semibold">Job earnings</h3>
            <p className="mt-1 text-sm text-slate-600">
              Total from loaded job records.
            </p>
          </div>
          <p className="text-3xl font-semibold">
            ${JobEarnings.toLocaleString()}
          </p>
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  children,
  icon,
  label,
  title,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  label: string;
  title: string;
}) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight">{title}</h3>
        </div>
        <div className="grid size-11 place-items-center rounded-lg bg-slate-100 text-slate-700">
          {icon}
        </div>
      </div>
      {children}
    </article>
  );
}

function BrandIntakeWizard({
  businessName,
  palette,
  palettes,
  setBusinessName,
  setPalette,
  setPaywallOpen,
  setStep,
  setStyleTrait,
  setZipCode,
  step,
  styleTrait,
  zipCode,
}: {
  businessName: string;
  palette: ColorPalette;
  palettes: ColorPalette[];
  setBusinessName: (value: string) => void;
  setPalette: (value: ColorPalette) => void;
  setPaywallOpen: (value: boolean) => void;
  setStep: (value: number) => void;
  setStyleTrait: (value: number) => void;
  setZipCode: (value: string) => void;
  step: number;
  styleTrait: number;
  zipCode: string;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <div className="mx-auto max-w-xl">
        <div className="mb-6">
          <p className="text-sm font-medium text-emerald-700">
            Free trial hook
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Brand intake wizard
          </h2>
        </div>

        <div className="mb-8 grid grid-cols-3 gap-2">
          {[1, 2, 3].map((item) => (
            <button
              className={`h-2 rounded-full transition ${
                item <= step ? "bg-emerald-500" : "bg-slate-200"
              }`}
              key={item}
              onClick={() => setStep(item)}
              type="button"
              aria-label={`Go to step ${item}`}
            />
          ))}
        </div>

        {step === 1 ? (
          <div className="space-y-5">
            <label className="block">
              <span className="text-sm font-medium text-slate-700">
                Business name
              </span>
              <input
                className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                onChange={(event) => setBusinessName(event.target.value)}
                value={businessName}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">
                Primary zip code
              </span>
              <input
                className="mt-2 h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                onChange={(event) => setZipCode(event.target.value)}
                value={zipCode}
              />
            </label>
            <label className="block">
              <span className="flex justify-between text-sm font-medium text-slate-700">
                <span>Elegant</span>
                <span>Casual</span>
              </span>
              <input
                className="mt-4 w-full accent-emerald-500"
                max="100"
                min="0"
                onChange={(event) => setStyleTrait(Number(event.target.value))}
                type="range"
                value={styleTrait}
              />
            </label>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {palettes.map((item) => (
              <button
                className={`rounded-lg border p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                  item.name === palette.name
                    ? "border-emerald-500 ring-4 ring-emerald-100"
                    : "border-slate-200"
                }`}
                key={item.name}
                onClick={() => setPalette(item)}
                type="button"
              >
                <div className="flex gap-2">
                  {item.colors.map((color) => (
                    <span
                      className="h-10 flex-1 rounded-lg"
                      key={color}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <p className="mt-3 text-sm font-semibold">{item.name}</p>
              </button>
            ))}
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-5 md:grid-cols-2">
            <PhoneMockup
              businessName={businessName}
              palette={palette}
              styleTrait={styleTrait}
            />
            <div className="flex flex-col justify-center rounded-lg bg-slate-50 p-5 ring-1 ring-slate-200">
              <p className="text-sm font-medium text-slate-500">
                Preview approved
              </p>
              <h3 className="mt-2 text-2xl font-semibold">
                Publish your live brand storefront.
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Activate the marketplace page and connect billing verification
                through the mobile app.
              </p>
              <button
                className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                onClick={() => setPaywallOpen(true)}
                type="button"
              >
                <Store size={18} />
                Publish Your Live Brand Storefront
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex justify-between">
          <button
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
            disabled={step === 1}
            onClick={() => setStep(Math.max(1, step - 1))}
            type="button"
          >
            Back
          </button>
          <button
            className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            disabled={step === 3}
            onClick={() => setStep(Math.min(3, step + 1))}
            type="button"
          >
            Continue
          </button>
        </div>
      </div>
    </section>
  );
}

function PhoneMockup({
  businessName,
  palette,
  styleTrait,
}: {
  businessName: string;
  palette: ColorPalette;
  styleTrait: number;
}) {
  return (
    <div className="mx-auto w-full max-w-[240px] rounded-[2rem] border-8 border-slate-900 bg-white p-3 shadow-xl">
      <div
        className="rounded-[1.35rem] p-4 text-white"
        style={{ backgroundColor: palette.colors[0] }}
      >
        <div className="h-1.5 w-16 rounded-full bg-white/40" />
        <h4 className="mt-8 text-lg font-semibold">{businessName}</h4>
        <p className="mt-1 text-xs text-white/80">
          {styleTrait > 50 ? "Casual, friendly service" : "Elegant home care"}
        </p>
        <button
          className="mt-5 h-9 w-full rounded-lg text-xs font-bold"
          style={{ backgroundColor: palette.colors[1], color: "#0F172A" }}
          type="button"
        >
          Book cleaning
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {marketplaceServices.slice(0, 4).map((item) => (
          <div className="rounded-lg bg-slate-100 p-2 text-[10px]" key={item}>
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function MarketplacePreview({
  businessName,
  logoUrl,
  palette,
  styleTrait,
  tagline,
  zipCode,
}: {
  businessName: string;
  logoUrl?: string;
  palette: ColorPalette;
  styleTrait: number;
  tagline?: string;
  zipCode: string;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-700">
            Marketplace page
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Public storefront preview
          </h2>
        </div>
        <Store className="text-slate-400" size={24} />
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200">
        <div
          className="p-5 text-white"
          style={{ backgroundColor: palette.colors[0] }}
        >
          <div className="flex items-center gap-2 text-sm text-white/80">
            <Home size={16} />
            Serving zip {zipCode || "not set"}
          </div>
          <div className="mt-4 rounded-lg bg-white p-3">
            <img
              alt={`${businessName} logo`}
              className="max-h-20 max-w-full object-contain"
              src={logoUrl || "/speedymaids-logo.jpg"}
            />
          </div>
          <h3 className="mt-4 text-3xl font-semibold">{businessName}</h3>
          <p className="mt-2 max-w-sm text-sm leading-6 text-white/80">
            {tagline ||
              (styleTrait > 50
              ? "Warm, reliable cleaning support for busy households."
                : "Premium, detail-oriented care for polished homes.")}
          </p>
        </div>
        <div className="grid gap-3 bg-white p-4 sm:grid-cols-2">
          {marketplaceServices.map((service) => (
            <div
              className="rounded-lg border border-slate-200 p-3 text-sm font-medium"
              key={service}
            >
              <ImageIcon className="mb-3 text-slate-400" size={18} />
              {service}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CredentialsChecklist({
  openCredential,
  setOpenCredential,
}: {
  openCredential: number;
  setOpenCredential: (index: number) => void;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <div className="mb-6">
        <p className="text-sm font-medium text-emerald-700">
          Trust and credentials
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          Legitimacy checklist
        </h2>
      </div>

      <div className="space-y-4">
        {credentials.map((item, index) => (
          <article className="rounded-lg border border-slate-200" key={item.title}>
            <button
              className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left"
              onClick={() =>
                setOpenCredential(openCredential === index ? -1 : index)
              }
              type="button"
            >
              <span>
                <span className="block font-semibold">{item.title}</span>
                <span
                  className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusClass(
                    item.status,
                  )}`}
                >
                  {item.status}
                </span>
              </span>
              <ChevronDown
                className={`shrink-0 transition ${
                  openCredential === index ? "rotate-180" : ""
                }`}
                size={20}
              />
            </button>
            {openCredential === index ? (
              <div className="border-t border-slate-200 px-4 py-4">
                <p className="text-sm leading-6 text-slate-600">{item.body}</p>
                <div className="mt-4 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <UploadCloud className="mx-auto text-slate-400" size={28} />
                  <p className="mt-3 text-sm font-semibold">
                    Drag files here or click to upload
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Frontend dropzone shell ready for Firebase Storage.
                  </p>
                </div>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function RegistrationSnapshot({ profile }: { profile: MaidProfile | null }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-700">Maid registration</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">
            Intake data model
          </h2>
        </div>
        <UserRoundPlus className="text-slate-400" size={24} />
      </div>

      <div className="mt-6 space-y-3">
        {[
          ["Full name", getProfileName(profile)],
          [
            "Service area",
            `${profile?.city ?? "City not set"} ${profile?.zipCode ?? ""}`,
          ],
          [
            "Profile status",
            profile?.isPublished ? "Published" : "Not published",
          ],
          [
            "Admin approval",
            profile?.onboardingStatus === "ACTIVE" ? "Approved" : "Pending",
          ],
        ].map(([label, value]) => (
          <div
            className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-4 py-3 ring-1 ring-slate-200"
            key={label}
          >
            <span className="text-sm text-slate-500">{label}</span>
            <span className="text-right text-sm font-semibold">{value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function getMaidLevel(profile: MaidProfile | null, levels: MaidLevel[]) {
  const lifetimeBusiness = Number(profile?.earnings?.lifetime ?? 0);
  const totalHours = Number(profile?.totalHours ?? 0);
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

function getNextMaidLevel(profile: MaidProfile | null, levels: MaidLevel[]) {
  const currentLevel = getMaidLevel(profile, levels);
  const sortedLevels = [...levels].sort(
    (a, b) =>
      a.minLifetimeBusiness - b.minLifetimeBusiness ||
      a.minTotalHours - b.minTotalHours,
  );
  const currentIndex = sortedLevels.findIndex(
    (level) => level.key === currentLevel.key,
  );

  return currentIndex >= 0 ? sortedLevels[currentIndex + 1] ?? null : null;
}

function getLevelProgress(
  lifetimeBusiness: number,
  totalHours: number,
  currentLevel: MaidLevel,
  nextLevel: MaidLevel | null,
) {
  if (!nextLevel) {
    return 100;
  }

  const businessRange = Math.max(
    1,
    nextLevel.minLifetimeBusiness - currentLevel.minLifetimeBusiness,
  );
  const hourRange = Math.max(1, nextLevel.minTotalHours - currentLevel.minTotalHours);
  const businessProgress =
    (lifetimeBusiness - currentLevel.minLifetimeBusiness) / businessRange;
  const hourProgress = (totalHours - currentLevel.minTotalHours) / hourRange;

  return Math.max(
    0,
    Math.min(100, Math.round(Math.min(businessProgress, hourProgress) * 100)),
  );
}

function getProfileName(profile: MaidProfile | null) {
  if (!profile) {
    return "Partner account";
  }

  return (
    profile.displayName ||
    `${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim() ||
    "Partner account"
  );
}

function formatJobStatus(Job: JobRecord) {
  if (Job.status === "completed" || Job.completionRequest?.status === "approved") {
    return "Completed";
  }

  if (Job.completionRequest?.status === "pending") {
    return "Completion pending";
  }

  if (Job.poolStatus === "open") {
    return "Open pool";
  }

  if (Job.poolStatus === "direct") {
    return "Direct request";
  }

  if (Job.poolStatus === "assigned") {
    return "Accepted";
  }

  return Job.status ?? "Pending";
}

function getSectionTitle(section: DashboardSection) {
  const titles: Record<DashboardSection, string> = {
    equipment: "Uniform & Kit",
    jobs: "Jobs",
    earnings: "Earnings",
    overview: "Dashboard",
    plan: "Plan Details",
    profile: "Profile Management",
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

function getSubscriptionEndDate(profile: MaidProfile | null) {
  const explicitEnd = toDateValue(profile?.subscriptionEndsAt);

  if (explicitEnd) {
    return explicitEnd;
  }

  const startedAt = toDateValue(profile?.subscriptionStartedAt);

  if (!startedAt) {
    return null;
  }

  const endsAt = new Date(startedAt);
  endsAt.setMonth(endsAt.getMonth() + 1);

  return endsAt;
}

function formatSubscriptionEndDate(profile: MaidProfile | null) {
  const endsAt = getSubscriptionEndDate(profile);

  return endsAt ? formatDate(endsAt) : "";
}

function formatDateValue(value: unknown) {
  const date = toDateValue(value);

  return date ? formatDate(date) : "";
}

function toDateValue(value: unknown) {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate() as Date;
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "seconds" in value &&
    typeof value.seconds === "number"
  ) {
    return new Date(value.seconds * 1000);
  }

  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    currency: currency || "USD",
    style: "currency",
  }).format(amount);
}

function StripePaymentModal({
  currency,
  onClose,
  onSuccess,
  payment,
}: {
  currency: string;
  onClose: () => void;
  onSuccess: (payment: PendingPayment) => Promise<void>;
  payment: PendingPayment;
}) {
  const stripePromise = useMemo(
    () => loadStripe(payment.publishableKey),
    [payment.publishableKey],
  );

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <section className="w-full max-w-lg rounded-lg bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-emerald-700">
              Stripe test payment
            </p>
            <h2 className="mt-1 text-2xl font-semibold">{payment.label}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {formatMoney(payment.amount, currency)} will be confirmed in
              Stripe test mode.
            </p>
          </div>
          <button
            aria-label="Close Stripe payment"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            onClick={onClose}
            type="button"
          >
            <X size={20} />
          </button>
        </div>

        <Elements stripe={stripePromise}>
          <StripePaymentForm
            onClose={onClose}
            onSuccess={onSuccess}
            payment={payment}
          />
        </Elements>
      </section>
    </div>
  );
}

function StripePaymentForm({
  onClose,
  onSuccess,
  payment,
}: {
  onClose: () => void;
  onSuccess: (payment: PendingPayment) => Promise<void>;
  payment: PendingPayment;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [message, setMessage] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!stripe || !elements) {
      setMessage("Stripe is still loading. Please try again.");
      return;
    }

    const card = elements.getElement(CardElement);

    if (!card) {
      setMessage("Card field is not ready.");
      return;
    }

    setIsPaying(true);

    try {
      const result = await stripe.confirmCardPayment(payment.clientSecret, {
        payment_method: {
          card,
        },
      });

      if (result.error) {
        throw new Error(result.error.message ?? "Stripe test payment failed.");
      }

      if (result.paymentIntent?.status !== "succeeded") {
        throw new Error(
          `Stripe returned status ${result.paymentIntent?.status ?? "unknown"}.`,
        );
      }

      await onSuccess(payment);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Stripe test payment failed.",
      );
    } finally {
      setIsPaying(false);
    }
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
      <div className="rounded-lg border border-slate-300 px-4 py-4">
        <CardElement
          options={{
            style: {
              base: {
                color: "#020617",
                fontFamily: "Arial, sans-serif",
                fontSize: "16px",
              },
              invalid: {
                color: "#DC2626",
              },
            },
          }}
        />
      </div>
      <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600 ring-1 ring-slate-200">
        Use Stripe test card <span className="font-semibold">4242 4242 4242 4242</span>,
        any future expiry, any CVC, and any ZIP.
      </div>
      {message ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-100">
          {message}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          className="inline-flex h-12 flex-1 items-center justify-center rounded-lg bg-slate-950 px-5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          disabled={!stripe || isPaying}
          type="submit"
        >
          {isPaying ? "Confirming..." : "Confirm test payment"}
        </button>
        <button
          className="inline-flex h-12 items-center justify-center rounded-lg border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          onClick={onClose}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function PaywallModal({
  businessName,
  onClose,
}: {
  businessName: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <section className="w-full max-w-md rounded-lg bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-emerald-700">
              Secure billing verification
            </p>
            <h2 className="mt-1 text-2xl font-semibold">
              Activate {businessName}
            </h2>
          </div>
          <button
            aria-label="Close billing modal"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            onClick={onClose}
            type="button"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Storefront plan
              </p>
          <p className="mt-1 text-lg font-semibold">
            Billing amount is managed by admin.
          </p>
            </div>
            <div className="grid size-20 place-items-center rounded-lg bg-slate-100 text-slate-700">
              <QrCode size={46} />
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Scan in the SpeedyMaids mobile app to verify billing and publish the
            live marketplace page.
          </p>
        </div>
      </section>
    </div>
  );
}
