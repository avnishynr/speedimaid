import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { createConnectedAccount } from "@/lib/backend";
import { auth, db } from "@/lib/firebase";

export type MaidRegistrationInput = {
  about: string;
  city: string;
  email: string;
  fullName: string;
  mobile: string;
  password: string;
  services: string[];
  zipCode: string;
};

export async function registerMaid(input: MaidRegistrationInput) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    input.email,
    input.password,
  );

  await updateProfile(credential.user, {
    displayName: input.fullName,
  });

  const slug = createSlug(input.fullName);
  const [firstName, ...lastNameParts] = input.fullName.trim().split(/\s+/);
  const lastName = lastNameParts.join(" ");
  const connectedAccount = await createConnectedAccountSafely(
    credential.user.uid,
  );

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
    headline: `${input.city} home cleaning professional`,
    isPublished: false,
    lastName,
    mobile: input.mobile,
    onboardingStatus: "PENDING_REVIEW",
    payoutAccountId: connectedAccount.accountId,
    payoutStatus: connectedAccount.status,
    payoutStatusMessage: connectedAccount.message,
    profileSlug: slug,
    services: input.services,
    stripeAccountStatus: connectedAccount.status,
    subscriptionAmount: 60,
    subscriptionCurrency: "USD",
    subscriptionStatus: "inactive",
    status: "pending_review",
    totalHours: 0,
    uid: credential.user.uid,
    updatedAt: serverTimestamp(),
    userType: "maid",
    yearsOfExperience: 0,
    zipCode: input.zipCode,
  });

  return credential.user;
}

async function createConnectedAccountSafely(userId: string) {
  try {
    const account = await createConnectedAccount(userId);

    return {
      accountId: account.accountId,
      message: "",
      status: "connected_account_created",
    };
  } catch (error) {
    return {
      accountId: "",
      message:
        error instanceof Error
          ? error.message
          : "Connected account creation failed.",
      status: "connected_account_pending",
    };
  }
}

export async function loginMaid(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(auth, email, password);

  return credential.user;
}

export function getFirebaseAuthErrorMessage(error: unknown) {
  if (!isFirebaseLikeError(error)) {
    return "Something went wrong. Please try again.";
  }

  const messages: Record<string, string> = {
    "auth/email-already-in-use": "This email is already registered. Please log in.",
    "auth/invalid-credential": "Invalid email or password.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/missing-password": "Please enter a password.",
    "auth/operation-not-allowed":
      "Email/password login is not enabled in Firebase Authentication yet.",
    "auth/weak-password": "Password should be at least 6 characters.",
    "permission-denied":
      "Firebase saved the login, but Firestore rejected the profile write. Please check Firestore rules.",
  };

  return messages[error.code] ?? error.message;
}

function createSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isFirebaseLikeError(error: unknown): error is {
  code: string;
  message: string;
} {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    "message" in error
  );
}
