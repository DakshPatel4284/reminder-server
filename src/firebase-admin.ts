import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  throw new Error(
    'GOOGLE_APPLICATION_CREDENTIALS environment variable is not set. It must point to a Firebase service account JSON file.'
  );
}

if (!getApps().length) {
  initializeApp({
    credential: applicationDefault(),
  });
}

export const db = getFirestore();
