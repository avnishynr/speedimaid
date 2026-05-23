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
        completionRequest?: {
          status?: string;
        } | null;
      }
    | undefined;

  if (!job || job.completionRequest?.status !== "pending") {
    return Response.json(
      { error: "No pending completion request found." },
      { status: 400 },
    );
  }

  await updateDoc(jobRef, {
    completedAt: serverTimestamp(),
    completionApprovedAt: serverTimestamp(),
    "completionRequest.status": "approved",
    status: "completed",
    updatedAt: serverTimestamp(),
  });

  return Response.json({ success: true });
}
