import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyACDECG7Wu2n-0jgCYnEwo8anoYJj4qAWE',
  authDomain: 'relink123.firebaseapp.com',
  projectId: 'relink123',
  storageBucket: 'relink123.firebasestorage.app',
  messagingSenderId: '254155792976',
  appId: '1:254155792976:web:992fac525bb1e8ae25a755',
  measurementId: 'G-XCXXBQX8KR',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
