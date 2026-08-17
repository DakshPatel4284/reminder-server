import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function resolveCredential() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return applicationDefault();
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
    const serviceAccount = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
    return cert(serviceAccount);
  }

  throw new Error(
    'Missing Firebase credentials: set GOOGLE_APPLICATION_CREDENTIALS (path to a service account file, for local dev) or GOOGLE_APPLICATION_CREDENTIALS_JSON (service account JSON as a string, for deployment).'
  );
}

if (!getApps().length) {
  initializeApp({
    credential: resolveCredential(),
  });
}

export const db = getFirestore();
