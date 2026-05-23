export const BACKEND_URL =
  "https://speedimaid-server-app-7f5e432401a0.herokuapp.com";

export async function createConnectedAccount(userId: string) {
  const response = await fetch(`${BACKEND_URL}/create-connected-account`, {
    body: JSON.stringify({ userId }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`Connected account failed: ${response.status}`);
  }

  return response.json() as Promise<{ accountId: string }>;
}

export async function updatePayoutInformation(
  accountId: string,
  routingNumber: string,
  accountNumber: string,
) {
  const response = await fetch(`${BACKEND_URL}/update-payout-information`, {
    body: JSON.stringify({ accountId, routingNumber, accountNumber }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`Payout update failed: ${response.status}`);
  }

  return response.json() as Promise<{ success: boolean }>;
}

export async function submitIdentityDocuments(
  accountId: string,
  frontUri: string,
  backUri: string,
  selfieUri: string,
) {
  const formData = new FormData();
  formData.append("accountId", accountId);
  formData.append("front", toUploadPart(frontUri, "front.jpg"));
  formData.append("back", toUploadPart(backUri, "back.jpg"));
  formData.append("selfie", toUploadPart(selfieUri, "selfie.jpg"));

  const response = await fetch(`${BACKEND_URL}/submit-identity-documents`, {
    body: formData,
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`Document submission failed: ${response.status}`);
  }

  return response.json() as Promise<{ success: boolean; message?: string }>;
}

export async function createPaymentIntent(amountInCents: number) {
  const response = await fetch("/api/payments/payment-intent", {
    body: JSON.stringify({ amount: amountInCents }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`Payment intent failed: ${response.status}`);
  }

  return response.json() as Promise<{
    customer?: string;
    ephemeralKey?: string;
    paymentIntent?: string;
    publishableKey?: string;
  }>;
}

function toUploadPart(uri: string, name: string) {
  return {
    name,
    type: "image/jpeg",
    uri,
  } as unknown as Blob;
}
