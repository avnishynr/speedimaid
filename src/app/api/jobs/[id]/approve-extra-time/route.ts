import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(_request: Request, { params }: Params) {
  const { id } = await params;
  const jobRef = doc(db, "jobs", id);
  const jobSnap = await getDoc(jobRef);
  const job = jobSnap.data() as
    | {
        amount?: number;
        bookingHours?: number;
        extraTimeRequest?: {
          amount?: number;
          hours?: number;
          status?: string;
        } | null;
      }
    | undefined;

  if (!job || job.extraTimeRequest?.status !== "pending") {
    return Response.json(
      { error: "No pending extra time request found." },
      { status: 400 },
    );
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

  return Response.json({ success: true });
}
