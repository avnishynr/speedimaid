import { addDoc, collection, doc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

type JobRequestBody = {
  bookingHours?: number;
  customerName?: string;
  customerPhone?: string;
  requestedMaidId?: string;
  requestedMaidName?: string;
  scheduledDate?: string;
  service?: string;
  serviceAddress?: string;
  serviceCity?: string;
  serviceZip?: string;
  source?: "main_page" | "maid_profile";
};

export async function POST(request: Request) {
  const body = (await request.json()) as JobRequestBody;
  const bookingHours = Math.max(3, Number(body.bookingHours ?? 3));
  const customerName = clean(body.customerName);
  const customerPhone = clean(body.customerPhone);
  const scheduledDate = clean(body.scheduledDate);
  const service = clean(body.service);
  const serviceAddress = clean(body.serviceAddress);
  const serviceCity = clean(body.serviceCity);
  const serviceZip = clean(body.serviceZip);
  const requestedMaidId = clean(body.requestedMaidId);
  const requestedMaidName = clean(body.requestedMaidName);
  const source = body.source === "maid_profile" ? "maid_profile" : "main_page";
  const hourlyRate = await getMaidHourlyRate();

  if (
    !customerName ||
    !customerPhone ||
    !scheduledDate ||
    !service ||
    !serviceAddress ||
    !serviceCity ||
    !serviceZip
  ) {
    return Response.json(
      { error: "Please fill all required booking fields." },
      { status: 400 },
    );
  }

  const isDirectMaidRequest = source === "maid_profile" && Boolean(requestedMaidId);
  const amount = bookingHours * hourlyRate;
  const job = {
    acceptedAt: null,
    acceptedBy: "",
    amount,
    bookingHours,
    createdAt: serverTimestamp(),
    customerName,
    customerPhone,
    declinedMaidIds: [],
    extraTimeRequest: null,
    hourlyRate,
    maidId: isDirectMaidRequest ? requestedMaidId : "",
    poolStatus: isDirectMaidRequest ? "direct" : "open",
    requestedMaidId,
    requestedMaidName,
    scheduledDate,
    service,
    serviceAddress,
    serviceCity,
    serviceZip,
    source,
    status: isDirectMaidRequest ? "pending_maid_acceptance" : "pool_open",
    updatedAt: serverTimestamp(),
  };

  const created = await addDoc(collection(db, "jobs"), job);

  return Response.json({
    customerPortalUrl: `/jobs/${created.id}`,
    jobId: created.id,
  });
}

function clean(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

async function getMaidHourlyRate() {
  const snapshot = await getDoc(doc(db, "settings", "stripe"));
  const value = snapshot.data()?.maidHourlyRate;
  const rate = Number(value ?? 35);

  return Number.isFinite(rate) && rate > 0 ? rate : 35;
}
