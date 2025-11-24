"use server";

import "dotenv/config";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const app = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: cert({
        project_id: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        client_email: process.env.NEXT_CLIENT_EMAIL,
        private_key: process.env.NEXT_PRIVATE_KEY?.replace(/\\n/g, "\n")!,
      }),
    });

export const db = getFirestore(app);