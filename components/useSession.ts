'use client';

import { useAuth } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { setTokenSource } from '@/client/api';
import { openStore, sync } from '@/client/store';

const REFRESH_MS = 30_000;
const LOGIN_WAIT_MS = 10_000;
const RELOAD_GAP_MS = 60_000;
const RELOAD_KEY = 'evenly-reloaded';

/**
 * Opens this device's copy of the data at once, then connects it to the server when Clerk confirms
 * the login. With no internet Clerk never loads, and the app carries on with what it has.
 */
export function useSession(): { signedIn: boolean } {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    if (!isLoaded) void openStore();
  }, [isLoaded]);

  useEffect(() => {
    if (!isLoaded) return undefined;
    if (!isSignedIn) {
      const here = window.location.pathname + window.location.search;
      router.replace(`/sign-in?redirect_url=${encodeURIComponent(here)}`);
      return undefined;
    }
    let current = true;
    void openStore(userId).then(() => {
      if (!current) return;
      setTokenSource(() => getToken());
      setSignedIn(true);
      void sync();
    });
    return () => {
      current = false;
      setTokenSource(null);
    };
  }, [isLoaded, isSignedIn, userId, getToken, router]);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') void sync();
    };
    const timer = setInterval(check, REFRESH_MS);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('online', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('online', check);
    };
  }, []);

  // Opened with no internet, so Clerk's script failed to load. Once back online, only a reload
  // brings it back. Nothing is lost, but wait if a form is open.
  useEffect(() => {
    if (isLoaded) return undefined;
    let wentOnline = 0;
    const timer = setInterval(() => {
      if (!navigator.onLine) wentOnline = 0;
      else if (wentOnline === 0) wentOnline = Date.now();
      else if (Date.now() - wentOnline > LOGIN_WAIT_MS && !document.querySelector('dialog[open]')) {
        if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) < RELOAD_GAP_MS) return;
        clearInterval(timer);
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
        window.location.reload();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isLoaded]);

  return { signedIn };
}
