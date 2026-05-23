# SpeedyMaids Firebase Functions And Data Model

This document summarizes the Firebase collections, shared settings, and app functions created for the SpeedyMaids web dashboard, admin console, public maid pages, booking pool, and customer portal.

## Collections And Documents

### `users/{maidId}`

Used for maid profiles, admin users, dashboard state, public profile visibility, subscription status, and service area matching.

```ts
{
  uid: string,
  userType: "maid" | "admin",
  email: string,
  displayName?: string,
  firstName?: string,
  lastName?: string,
  mobile?: string,
  city?: string,
  zipCode?: string,
  address?: {
    city?: string,
    line1?: string,
    line2?: string,
    state?: string,
    zip?: string
  },
  about?: string,
  aboutMe?: string,
  headline?: string,
  services?: string[],
  logoUrl?: string,
  tagline?: string,
  profileSlug?: string,
  isPublished: boolean,
  isBlocked?: boolean,
  onboardingStatus: "ACTIVE" | "PENDING_REVIEW" | "REJECTED" | string,
  status: "active" | "pending_review" | "rejected" | "blocked" | string,
  subscriptionStatus: "active" | "inactive",
  subscriptionSource?: "stripe" | "admin_override",
  subscriptionAmount?: number,
  subscriptionCurrency?: string,
  subscriptionStartedAt?: Timestamp,
  subscriptionEndsAt?: Timestamp,
  uniformOrdered?: boolean,
  uniformSize?: string,
  uniformPaymentMethod?: "pay_now" | "deduct",
  uniformPaymentStatus?: "paid" | "deduct_from_earnings",
  uniformOrderStatus?: "paid" | "deduction_pending",
  uniformPrice?: number,
  toolsOrdered?: boolean,
  kitPaymentMethod?: "pay_now" | "deduct",
  kitPaymentStatus?: "paid" | "deduct_from_earnings",
  kitOrderStatus?: "paid" | "deduction_pending",
  kitPrice?: number,
  kitDeliveryAddress?: {
    line1: string,
    line2: string,
    city: string,
    state: string,
    zip: string
  },
  earnings?: {
    currentMonth?: number,
    lifetime?: number
  },
  totalHours?: number,
  createdAt?: Timestamp,
  updatedAt?: Timestamp
}
```

### `users/{maidId}/onboardingOrders/uniform`

Detailed uniform order record for web and mobile onboarding screens.

```ts
{
  orderType: "uniform",
  paymentMethod: "pay_now" | "deduct",
  paymentStatus: "paid" | "deduct_from_earnings",
  status: "paid" | "deduction_pending",
  price: number,
  currency: "USD" | string,
  size: string,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### `users/{maidId}/onboardingOrders/starter_kit`

Detailed starter kit order record for web and mobile onboarding screens.

```ts
{
  orderType: "starter_kit",
  paymentMethod: "pay_now" | "deduct",
  paymentStatus: "paid" | "deduct_from_earnings",
  status: "paid" | "deduction_pending",
  price: number,
  currency: "USD" | string,
  deliveryAddress: {
    line1: string,
    line2: string,
    city: string,
    state: string,
    zip: string
  },
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### `jobs/{jobId}`

Used for customer booking requests, direct maid profile requests, open pool jobs, accepted jobs, extra-time approval, and completion approval.

```ts
{
  customerName: string,
  customerPhone: string,
  scheduledDate: string,
  service: string,
  serviceAddress: string,
  serviceCity: string,
  serviceZip: string,
  source: "main_page" | "maid_profile",
  poolStatus: "open" | "direct" | "assigned",
  status:
    | "pool_open"
    | "pending_maid_acceptance"
    | "accepted"
    | "extra_time_requested"
    | "completion_pending"
    | "completed",
  maidId: string,
  requestedMaidId: string,
  requestedMaidName: string,
  acceptedBy: string,
  acceptedAt: Timestamp | null,
  declinedMaidIds: string[],
  bookingHours: number,
  hourlyRate: number,
  amount: number,
  extraTimeRequest?: {
    hours: number,
    amount: number,
    status: "pending" | "approved",
    requestedAt: Timestamp
  } | null,
  completionRequest?: {
    status: "pending" | "approved",
    requestedAt: Timestamp
  } | null,
  releasedToPoolAt?: Timestamp,
  extraTimeApprovedAt?: Timestamp,
  completedAt?: Timestamp,
  completionApprovedAt?: Timestamp,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### `settings/stripe`

Used for package price, Stripe configuration, and dynamic maid hourly payout.

```ts
{
  packagePrice: number,
  maidHourlyRate: number,
  uniformPrice: number,
  starterKitPrice: number,
  uniformSizes: string[],
  currency: string,
  stripeMode: "sandbox" | "live",
  publishableKey?: string,
  stripePriceId?: string,
  webhookEndpoint?: string,
  backendSecretKeyReference?: string,
  updatedAt: Timestamp
}
```

### `settings/maidLevels`

Used by admin, maid dashboard, public maid profile, and mobile app for level rules.

```ts
{
  metric: "lifetimeBusinessAndHours",
  levels: [
    {
      key: string,
      name: string,
      minLifetimeBusiness: number,
      minTotalHours: number,
      badgeColor: string,
      description: string
    }
  ],
  updatedAt: Timestamp
}
```

Default seeded levels:

```ts
[
  {
    key: "starter",
    name: "Starter",
    minLifetimeBusiness: 0,
    minTotalHours: 0,
    badgeColor: "#64748B",
    description: "New approved maid building first jobs."
  },
  {
    key: "pro",
    name: "Pro",
    minLifetimeBusiness: 500,
    minTotalHours: 50,
    badgeColor: "#10B981",
    description: "Reliable maid with consistent job completion."
  },
  {
    key: "elite",
    name: "Elite",
    minLifetimeBusiness: 1500,
    minTotalHours: 150,
    badgeColor: "#2563EB",
    description: "Top-performing maid with strong business history."
  }
]
```

## Firebase Auth Functions

### Register Maid

Creates a Firebase Auth account and a `users/{uid}` Firestore profile.

```ts
async function registerMaid(input) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    input.email,
    input.password
  );

  await updateProfile(credential.user, {
    displayName: input.fullName,
  });

  const slug = createSlug(input.fullName);
  const [firstName, ...lastNameParts] = input.fullName.trim().split(/\s+/);

  await setDoc(doc(db, "users", credential.user.uid), {
    about: input.about,
    aboutMe: input.about,
    address: {
      city: input.city,
      line1: "",
      line2: "",
      state: "",
      zip: input.zipCode,
    },
    city: input.city,
    createdAt: serverTimestamp(),
    displayName: input.fullName,
    earnings: {
      currentMonth: 0,
      lifetime: 0,
    },
    email: input.email,
    firstName: firstName || input.fullName,
    lastName: lastNameParts.join(" "),
    isPublished: false,
    onboardingStatus: "PENDING_REVIEW",
    profileSlug: slug,
    services: input.services,
    subscriptionAmount: 60,
    subscriptionCurrency: "USD",
    subscriptionStatus: "inactive",
    status: "pending_review",
    totalHours: 0,
    uid: credential.user.uid,
    updatedAt: serverTimestamp(),
    userType: "maid",
    zipCode: input.zipCode,
  });

  return credential.user;
}
```

### Login Maid

```ts
async function loginMaid(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}
```

### Admin Auth Guard

```ts
onAuthStateChanged(auth, async (user) => {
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
});
```

## Admin Functions

### Load Maids

```ts
const maidsQuery = query(
  collection(db, "users"),
  where("userType", "==", "maid")
);

onSnapshot(maidsQuery, (snapshot) => {
  const maids = snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
});
```

### Approve / Publish / Reject / Unpublish Maid

```ts
async function updateMaidStatus(maid, status, isPublished) {
  await updateDoc(doc(db, "users", maid.id), {
    isPublished,
    onboardingStatus: status,
    profileSlug: maid.profileSlug || createSlug(getMaidName(maid)),
    status: status.toLowerCase(),
    updatedAt: serverTimestamp(),
  });
}
```

### Block / Unblock Maid

```ts
async function updateMaidBlock(maid, isBlocked) {
  await updateDoc(doc(db, "users", maid.id), {
    isBlocked,
    isPublished: isBlocked ? false : maid.isPublished === true,
    status: isBlocked
      ? "blocked"
      : maid.onboardingStatus?.toLowerCase() ?? "pending_review",
    updatedAt: serverTimestamp(),
  });
}
```

### Start Maid Plan Without Payment

```ts
async function startMaidPlan(maid) {
  const startedAt = new Date();
  const endsAt = new Date(startedAt);
  endsAt.setMonth(endsAt.getMonth() + 1);

  await updateDoc(doc(db, "users", maid.id), {
    subscriptionAmount: stripeSettings.packagePrice,
    subscriptionCurrency: stripeSettings.currency,
    subscriptionEndsAt: endsAt,
    subscriptionSource: "admin_override",
    subscriptionStartedAt: startedAt,
    subscriptionStatus: "active",
    updatedAt: serverTimestamp(),
  });
}
```

### Save Stripe And Pricing Settings

```ts
async function saveStripeSettings(settings) {
  await setDoc(
    doc(db, "settings", "stripe"),
    {
      ...settings,
      packagePrice: Number(settings.packagePrice),
      maidHourlyRate: Number(settings.maidHourlyRate),
      uniformPrice: Number(settings.uniformPrice),
      starterKitPrice: Number(settings.starterKitPrice),
      stripeMode: settings.stripeMode,
      uniformSizes: settings.uniformSizes
        .map((size) => size.trim())
        .filter(Boolean),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
```

### Show Maid Equipment Orders

Admin reads these fields from each `users/{uid}` maid row and can also inspect
the detailed subcollection records at
`users/{uid}/onboardingOrders/{uniform|starter_kit}`.

```ts
const uniformOrdered = maid.uniformOrdered ? "Yes" : "No";
const uniformSize = maid.uniformSize;
const uniformPaymentMethod =
  maid.uniformPaymentMethod === "pay_now"
    ? "Stripe paid"
    : "Deduct from future earnings";
const uniformPaymentStatus = maid.uniformPaymentStatus;

const starterKitOrdered = maid.toolsOrdered ? "Yes" : "No";
const kitDeliveryAddress = maid.kitDeliveryAddress;
const kitPaymentMethod =
  maid.kitPaymentMethod === "pay_now"
    ? "Stripe paid"
    : "Deduct from future earnings";
const kitPaymentStatus = maid.kitPaymentStatus;

const totalOnboardingEquipmentBalance =
  (maid.uniformPaymentStatus === "deduct_from_earnings"
    ? Number(maid.uniformPrice ?? 0)
    : 0) +
  (maid.kitPaymentStatus === "deduct_from_earnings"
    ? Number(maid.kitPrice ?? 0)
    : 0);
```

### Load Stripe And Pricing Settings

```ts
onSnapshot(doc(db, "settings", "stripe"), (snapshot) => {
  const stripeSettings = {
    ...defaultStripeSettings,
    ...snapshot.data(),
  };
});
```

### Create Stripe Payment Intent For Web

The web app calls the local Next route first to avoid browser CORS issues with
the external payment backend.

Route: `POST /api/payments/payment-intent`

```ts
async function createPaymentIntent(amountInCents) {
  const response = await fetch("/api/payments/payment-intent", {
    body: JSON.stringify({ amount: amountInCents }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

  return response.json();
}
```

### Save Maid Levels

```ts
async function saveMaidLevels(levels) {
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
            a.minTotalHours - b.minTotalHours
        ),
      metric: "lifetimeBusinessAndHours",
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
```

## Maid Dashboard Functions

### Load Maid Profile

```ts
const profileSnap = await getDoc(doc(db, "users", user.uid));
const profile = profileSnap.data();
setMaidProfile(profile ?? null);
```

### Upload Maid Logo And Tagline

```ts
async function handleSaveProfileBranding({ logoFile, tagline }) {
  let logoUrl = maidProfile?.logoUrl ?? "";

  if (logoFile) {
    const logoRef = ref(
      storage,
      `maids/${currentUserId}/branding/${Date.now()}-${logoFile.name}`
    );

    await uploadBytes(logoRef, logoFile);
    logoUrl = await getDownloadURL(logoRef);
  }

  await updateDoc(doc(db, "users", currentUserId), {
    logoUrl,
    tagline,
    updatedAt: serverTimestamp(),
  });
}
```

### Load Visible Jobs For Maid

```ts
onSnapshot(collection(db, "jobs"), (snapshot) => {
  const allJobs = snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));

  const visibleJobs = allJobs.filter((job) => {
    const isAssignedToMe =
      job.maidId === user.uid && job.poolStatus !== "open";

    const isDirectForMe =
      job.poolStatus === "direct" &&
      (job.maidId === user.uid || job.requestedMaidId === user.uid);

    const isDeclined = job.declinedMaidIds?.includes(user.uid);
    const isOpenPool = job.poolStatus === "open" && !isDeclined;

    const zipMatches =
      maidZip && String(job.serviceZip ?? "").toLowerCase() === maidZip;

    const cityMatches =
      maidCity &&
      String(job.serviceCity ?? "").trim().toLowerCase() === maidCity;

    return (
      isAssignedToMe ||
      isDirectForMe ||
      (isOpenPool && (zipMatches || cityMatches))
    );
  });

  setJobs(visibleJobs);
});
```

### Accept Job

```ts
async function handleAcceptJob(job) {
  await runTransaction(db, async (transaction) => {
    const jobRef = doc(db, "jobs", job.id);
    const jobSnap = await transaction.get(jobRef);
    const current = jobSnap.data();

    if (
      current.poolStatus === "assigned" &&
      current.maidId &&
      current.maidId !== currentUserId
    ) {
      throw new Error("Another maid already accepted this job.");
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
```

### Pass Job To Pool

```ts
async function handlePassJob(job) {
  await updateDoc(doc(db, "jobs", job.id), {
    declinedMaidIds: arrayUnion(currentUserId),
    maidId: job.maidId === currentUserId ? "" : job.maidId ?? "",
    poolStatus: "open",
    releasedToPoolAt: serverTimestamp(),
    status: "pool_open",
    updatedAt: serverTimestamp(),
  });
}
```

### Request Extra Time

```ts
async function handleRequestExtraTime(job, hours) {
  const hourlyRate = Number(job.hourlyRate ?? 35);

  await updateDoc(doc(db, "jobs", job.id), {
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
```

### Request Job Completion

```ts
async function handleRequestJobCompletion(job) {
  await updateDoc(doc(db, "jobs", job.id), {
    completionRequest: {
      requestedAt: serverTimestamp(),
      status: "pending",
    },
    status: "completion_pending",
    updatedAt: serverTimestamp(),
  });
}
```

### Purchase Uniform Or Starter Kit

The maid dashboard writes summary fields to `users/{uid}` and detailed records
to `users/{uid}/onboardingOrders/uniform` or
`users/{uid}/onboardingOrders/starter_kit`.

```ts
async function handleOrderEquipment(input) {
  if (input.paymentMethod === "pay_now") {
    await createPaymentIntent(Math.round(input.price * 100));
  }

  const paymentStatus =
    input.paymentMethod === "pay_now" ? "paid" : "deduct_from_earnings";
  const orderStatus =
    input.paymentMethod === "pay_now" ? "paid" : "deduction_pending";
  const orderDocId =
    input.orderType === "uniform" ? "uniform" : "starter_kit";

  await updateDoc(doc(db, "users", currentUserId), {
    ...(input.orderType === "uniform"
      ? {
          uniformOrdered: true,
          uniformSize: input.size,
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
    updatedAt: serverTimestamp(),
  });

  await setDoc(
    doc(db, "users", currentUserId, "onboardingOrders", orderDocId),
    {
      orderType: input.orderType,
      paymentMethod: input.paymentMethod,
      paymentStatus,
      status: orderStatus,
      price: input.price,
      currency: stripeSettings.currency,
      size: input.size,
      deliveryAddress: input.deliveryAddress,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}
```

## Booking And Customer Portal Functions

### Create Booking / Job

Route: `POST /api/jobs`

```ts
async function createJobRequest(body) {
  const bookingHours = Math.max(3, Number(body.bookingHours ?? 3));
  const hourlyRate = await getMaidHourlyRate();
  const amount = bookingHours * hourlyRate;

  const isDirectMaidRequest =
    body.source === "maid_profile" && Boolean(body.requestedMaidId);

  const created = await addDoc(collection(db, "jobs"), {
    acceptedAt: null,
    acceptedBy: "",
    amount,
    bookingHours,
    createdAt: serverTimestamp(),
    customerName: body.customerName,
    customerPhone: body.customerPhone,
    declinedMaidIds: [],
    extraTimeRequest: null,
    hourlyRate,
    maidId: isDirectMaidRequest ? body.requestedMaidId : "",
    poolStatus: isDirectMaidRequest ? "direct" : "open",
    requestedMaidId: body.requestedMaidId || "",
    requestedMaidName: body.requestedMaidName || "",
    scheduledDate: body.scheduledDate,
    service: body.service,
    serviceAddress: body.serviceAddress,
    serviceCity: body.serviceCity,
    serviceZip: body.serviceZip,
    source: body.source,
    status: isDirectMaidRequest
      ? "pending_maid_acceptance"
      : "pool_open",
    updatedAt: serverTimestamp(),
  });

  return {
    jobId: created.id,
    customerPortalUrl: `/jobs/${created.id}`,
  };
}
```

### Get Dynamic Maid Hourly Rate

```ts
async function getMaidHourlyRate() {
  const snapshot = await getDoc(doc(db, "settings", "stripe"));
  const value = snapshot.data()?.maidHourlyRate;
  const rate = Number(value ?? 35);

  return Number.isFinite(rate) && rate > 0 ? rate : 35;
}
```

### Customer Approves Extra Time

Route: `POST /api/jobs/{jobId}/approve-extra-time`

```ts
async function approveExtraTime(jobId) {
  const jobRef = doc(db, "jobs", jobId);
  const jobSnap = await getDoc(jobRef);
  const job = jobSnap.data();

  if (job.extraTimeRequest?.status !== "pending") {
    throw new Error("No pending extra time request found.");
  }

  const extraHours = Number(job.extraTimeRequest.hours ?? 0);
  const extraAmount = Number(job.extraTimeRequest.amount ?? 0);

  await updateDoc(jobRef, {
    amount: Number(job.amount ?? 0) + extraAmount,
    bookingHours: Number(job.bookingHours ?? 3) + extraHours,
    extraTimeApprovedAt: serverTimestamp(),
    "extraTimeRequest.status": "approved",
    status: "accepted",
    updatedAt: serverTimestamp(),
  });
}
```

### Customer Approves Job Completion

Route: `POST /api/jobs/{jobId}/approve-completion`

```ts
async function approveJobCompletion(jobId) {
  const jobRef = doc(db, "jobs", jobId);
  const jobSnap = await getDoc(jobRef);
  const job = jobSnap.data();

  if (job.completionRequest?.status !== "pending") {
    throw new Error("No pending completion request found.");
  }

  await updateDoc(jobRef, {
    completedAt: serverTimestamp(),
    completionApprovedAt: serverTimestamp(),
    "completionRequest.status": "approved",
    status: "completed",
    updatedAt: serverTimestamp(),
  });
}
```

## Public Maid Profile Functions

### Public Profile Visibility Rule

```ts
const isBookable =
  maid?.isBlocked !== true &&
  maid?.isPublished === true &&
  maid?.onboardingStatus === "ACTIVE" &&
  maid?.subscriptionStatus === "active";
```

### Profile Lookup By Slug Or ID

```ts
async function getMaidBySlug(slug) {
  const profileMatch = await runMaidQuery({
    fieldFilter: {
      field: { fieldPath: "profileSlug" },
      op: "EQUAL",
      value: { stringValue: slug },
    },
  });

  if (profileMatch) return profileMatch;

  const idMatch = await getMaidById(slug);
  if (idMatch) return idMatch;

  return null;
}
```

## Maid Level Calculation

```ts
function getMaidLevel(profile, levels) {
  const lifetimeBusiness = Number(profile?.earnings?.lifetime ?? 0);
  const totalHours = Number(profile?.totalHours ?? 0);

  const sortedLevels = [...levels].sort(
    (a, b) =>
      a.minLifetimeBusiness - b.minLifetimeBusiness ||
      a.minTotalHours - b.minTotalHours
  );

  return (
    sortedLevels
      .filter(
        (level) =>
          lifetimeBusiness >= Number(level.minLifetimeBusiness) &&
          totalHours >= Number(level.minTotalHours)
      )
      .at(-1) ?? sortedLevels[0]
  );
}
```

```ts
function getNextMaidLevel(profile, levels) {
  const currentLevel = getMaidLevel(profile, levels);
  const sortedLevels = [...levels].sort(
    (a, b) =>
      a.minLifetimeBusiness - b.minLifetimeBusiness ||
      a.minTotalHours - b.minTotalHours
  );

  const currentIndex = sortedLevels.findIndex(
    (level) => level.key === currentLevel.key
  );

  return currentIndex >= 0 ? sortedLevels[currentIndex + 1] ?? null : null;
}
```

## Important Routes

```txt
/register
/login
/dashboard
/admin
/book
/maids/[slug]
/jobs/[id]
/api/jobs
/api/jobs/[id]/approve-extra-time
/api/jobs/[id]/approve-completion
```
