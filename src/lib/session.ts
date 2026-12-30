import { useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInAnonymously,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import type { Role } from '@/types';

export interface Session {
  role: Role;
  userId: string;
  name: string;
}

export const DEMO_ACCOUNTS: { role: Role; name: string; email: string; password: string }[] = [
  { role: 'donor', name: 'Donor Account', email: 'donor.demo@relink.app', password: 'donor123' },
  { role: 'receiver', name: 'Receiver Account', email: 'receiver.demo@relink.app', password: 'receiver123' },
  { role: 'agent', name: 'Delivery Agent Account', email: 'agent.demo@relink.app', password: 'agent123' },
  { role: 'admin', name: 'Admin Master Account', email: 'admin.demo@relink.app', password: 'admin123' },
];

function roleFromEmail(email: string): Role {
  if (email.startsWith('donor')) return 'donor';
  if (email.startsWith('receiver')) return 'receiver';
  if (email.startsWith('agent')) return 'agent';
  return 'admin';
}

export async function quickLogin(account: (typeof DEMO_ACCOUNTS)[number]): Promise<Session> {
  try {
    const cred = await signInWithEmailAndPassword(auth, account.email, account.password);
    return { role: account.role, userId: cred.user.uid, name: account.name };
  } catch {
    // First run: create the demo account, then sign in.
    const cred = await createUserWithEmailAndPassword(auth, account.email, account.password);
    return { role: account.role, userId: cred.user.uid, name: account.name };
  }
}

export async function loginWithEmail(email: string, password: string): Promise<Session> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return { role: roleFromEmail(cred.user.email || ''), userId: cred.user.uid, name: cred.user.email || 'User' };
}

export async function registerWithEmail(email: string, password: string, role: Role): Promise<Session> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  return { role, userId: cred.user.uid, name: email };
}

export async function guestLogin(): Promise<Session> {
  try {
    const cred = await signInAnonymously(auth);
    return { role: 'receiver', userId: cred.user.uid, name: 'Guest' };
  } catch (err) {
    console.error(err);
    // Offline fallback: local session so the demo still works.
    return { role: 'receiver', userId: 'guest-local', name: 'Guest (local)' };
  }
}

export async function logout(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.error(err);
  }
}

/** Persistent per-tab session for owner-based privacy filtering. */
export function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem('relink_session');
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(s: Session | null): void {
  try {
    if (s) sessionStorage.setItem('relink_session', JSON.stringify(s));
    else sessionStorage.removeItem('relink_session');
  } catch {
    // storage unavailable; session lives in state only
  }
}

export function useAdminPasscode() {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem('relink_admin_ok') === '1',
  );
  function unlock(code: string): boolean {
    const ok = code === 'ADMIN2026';
    if (ok) {
      sessionStorage.setItem('relink_admin_ok', '1');
      setUnlocked(true);
    }
    return ok;
  }
  function lock() {
    sessionStorage.removeItem('relink_admin_ok');
    setUnlocked(false);
  }
  return { unlocked, unlock, lock };
}
