import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyB5UM5RGxmitigPpuWJTfUJ-ggf_oi8M1k",
  authDomain: "stock-platform-e5b78.firebaseapp.com",
  databaseURL: "https://stock-platform-e5b78-default-rtdb.firebaseio.com",
  projectId: "stock-platform-e5b78",
  storageBucket: "stock-platform-e5b78.firebasestorage.app",
  messagingSenderId: "782349000386",
  appId: "1:782349000386:web:294e763785b528d4cbe55b",
  measurementId: "G-CQH5CXC4N5"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export type Profile = {
  id: string;
  email: string;
  balance: number;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type Trade = {
  id: string;
  userId: string;
  symbol: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  total: number;
  createdAt: Date;
};

export type Holding = {
  id: string;
  userId: string;
  symbol: string;
  quantity: number;
};

export type CryptoAsset = {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
};

// Profile functions
export const createUserProfile = async (user: User): Promise<Profile> => {
  const profileRef = doc(db, 'profiles', user.uid);
  const profileSnap = await getDoc(profileRef);

  if (profileSnap.exists()) {
    return profileSnap.data() as Profile;
  }

  const newProfile: Profile = {
    id: user.uid,
    email: user.email || '',
    balance: 10000.00,
    createdAt: serverTimestamp() as unknown as Date,
    updatedAt: serverTimestamp() as unknown as Date,
  };

  await setDoc(profileRef, newProfile);
  return newProfile;
};

export const getUserProfile = async (userId: string): Promise<Profile | null> => {
  const profileRef = doc(db, 'profiles', userId);
  const profileSnap = await getDoc(profileRef);

  if (profileSnap.exists()) {
    return profileSnap.data() as Profile;
  }
  return null;
};

export const updateUserBalance = async (userId: string, newBalance: number): Promise<void> => {
  const profileRef = doc(db, 'profiles', userId);
  await setDoc(profileRef, { balance: newBalance, updatedAt: serverTimestamp() }, { merge: true });
};

export {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
};
