import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';

// Firebase configuration for CampusConnect (campusconnect-27013)
const firebaseConfig = {
  apiKey: "AIzaSyDA150HwvGQKruKwsGQ06d4sY-x7vSZsY0",
  authDomain: "campusconnect-27013.firebaseapp.com",
  projectId: "campusconnect-27013",
  storageBucket: "campusconnect-27013.firebasestorage.app",
  messagingSenderId: "462075626790",
  appId: "1:462075626790:web:fd5b2dd231a40583b32de7",
  measurementId: "G-GPC60F76C5"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
};
