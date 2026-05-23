import { BACKEND_URL } from "@/lib/backend";

export async function POST(request: Request) {
  const body = (await request.json()) as { amount?: number };
  const amount = Number(body.amount ?? 0);

  if (!Number.isFinite(amount) || amount < 50) {
    return Response.json(
      { error: "Payment amount must be at least 50 cents." },
      { status: 400 },
    );
  }

  const response = await fetch(`${BACKEND_URL}/create-payment-intent`, {
    body: JSON.stringify({ amount }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    return Response.json(
      {
        error:
          typeof result.error === "string"
            ? result.error
            : `Payment intent failed: ${response.status}`,
      },
      { status: response.status },
    );
  }

  return Response.json(result);
}
