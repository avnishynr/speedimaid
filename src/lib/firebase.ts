import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyAaWPu5WIrxDtq-LXCIJplPw1uQGU-NBEA",
  authDomain: "speedimaid-v2.firebaseapp.com",
  projectId: "speedimaid-v2",
  storageBucket: "speedimaid-v2.firebasestorage.app",
  messagingSenderId: "587075652304",
  appId: "1:587075652304:android:c1e73cd42d2d4cd8b4acd5",
};

export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);
