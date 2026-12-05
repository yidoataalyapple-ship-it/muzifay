import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'AIzaSyDummy-Key-For-Build-Only',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'muzifay-app.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'muzifay-app',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'muzifay-app.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:000000000000:android:0000000000000000',
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-XXXXXXXXXX',
};

// Firebase baslatmasi tembel (lazy) tutulur: uygulama acilisinda initializeApp +
// initializeAuth + AsyncStorage kaliciligi kurulumu JS thread'i uzerinde calisiyor
// ve ilk ekranin gorunmesini geciktiriyordu. Ilk gereksinim aninda olusturulur.

let appInstance = null;
let authInstance = null;
let dbInstance = null;
let storageInstance = null;

const getApp = () => {
  if (!appInstance) {
    appInstance = initializeApp(firebaseConfig);
  }
  return appInstance;
};

const getAuth = () => {
  if (!authInstance) {
    authInstance = initializeAuth(getApp(), {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  }
  return authInstance;
};

const getDb = () => {
  if (!dbInstance) {
    dbInstance = getFirestore(getApp());
  }
  return dbInstance;
};

const getStorageService = () => {
  if (!storageInstance) {
    storageInstance = getStorage(getApp());
  }
  return storageInstance;
};

export { getAuth, getDb, getStorageService };
export default { get app() { return getApp(); } };
