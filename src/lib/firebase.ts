
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';


// This is the standard, secure, and public configuration for a Firebase web app.
// It should not be modified dynamically.
const firebaseConfig = {
  projectId: "pytyv-financiero",
  appId: "1:286881175174:web:35241dea81e04b1b66e307",
  storageBucket: "pytyv-financiero.firebasestorage.app",
  apiKey: "AIzaSyAG-i1cAbOV36Gf86r9BwQwWFMtxlGNlIU",
  authDomain: "pytyv-financiero.firebaseapp.com",
  messagingSenderId: "286881175174"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const storage = getStorage(app);

// Initialize Firestore with multi-tab persistence enabled
// This solves the data synchronization issue between multiple devices/tabs
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});


export { app, auth, db, storage };
