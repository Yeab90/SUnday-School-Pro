import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// Use initializeFirestore with experimentalForceLongPolling to fix connectivity issues in restricted environments
const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  host: 'firestore.googleapis.com',
  ssl: true,
}, databaseId);

export const auth = getAuth(app);
export const storage = getStorage(app);

async function testConnection() {
  console.log("Testing Firestore connectivity to database:", databaseId);
  try {
    // Attempt to fetch a document from the server to verify connectivity
    await getDocFromServer(doc(db, '_test_connection_', 'ping'));
    console.log("Firestore connection successful.");
  } catch (error: any) {
    console.warn("Firestore connectivity test result:", error?.code || error?.message);
    if (error?.message?.includes('the client is offline') || error?.code === 'unavailable') {
      console.error("Firestore connection failed: The client is offline or backend is unreachable. This may be due to a network restriction or a configuration issue. Please ensure your Firebase project is correctly provisioned and your API key is valid.");
    } else {
      // If we get a permission error, it means we REACHED the backend
      console.log("Firestore connectivity verified (reached backend). Status:", error?.code);
    }
  }
}

testConnection();
