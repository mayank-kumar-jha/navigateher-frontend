import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// --- REPLACE THIS OBJECT WITH YOUR REAL KEYS FROM FIREBASE CONSOLE ---
const firebaseConfig = {
  apiKey: "AIzaSyCDSUbC5AYB563Qnu3z1i0aDSb7VF6seRk",
  authDomain: "women-companion-39ce0.firebaseapp.com",
  projectId: "women-companion-39ce0",
  storageBucket: "women-companion-39ce0.firebasestorage.app",
  messagingSenderId: "257853328515",
  appId: "1:257853328515:web:bd08ef838936255e4a9fb6",
  measurementId: "G-G1RLQR84TC"
};
// Initialize Firebase
let app;
let auth;
let db;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  console.log("Firebase initialized successfully");
} catch (error) {
  console.error("Firebase initialization error:", error);
}

export { auth, db };