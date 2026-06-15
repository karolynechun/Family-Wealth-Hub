import { initializeApp, FirebaseApp, getApps } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getDatabase, Database } from "firebase/database";

const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const databaseURL = import.meta.env.VITE_FIREBASE_DATABASE_URL;

export const isFirebaseConfigured =
  Boolean(apiKey) &&
  apiKey !== "your_api_key_here" &&
  Boolean(databaseURL) &&
  databaseURL !== "https://your_project_id-default-rtdb.firebaseio.com";

let _app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Database | null = null;

if (isFirebaseConfigured) {
  const firebaseConfig = {
    apiKey,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  _app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  _auth = getAuth(_app);
  _db = getDatabase(_app);
}

export const app = _app as FirebaseApp;
export const auth = _auth as Auth;
export const db = _db as Database;
export default app;
