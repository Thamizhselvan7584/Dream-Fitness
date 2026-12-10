import { useEffect, useState } from 'react';

export function useStoredState(key, fallback) {
  const storageKey = 'dream-fitness:' + key;
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) ?? fallback;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    function refresh(event) {
      if (event.type === 'storage' && event.key && event.key !== storageKey) return;
      try { setValue(JSON.parse(localStorage.getItem(storageKey)) ?? fallback); }
      catch { setValue(fallback); }
    }
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [storageKey]);

  function save(next) {
    localStorage.setItem(storageKey, JSON.stringify(next));
    setValue(next);
  }

  return [value, save];
}

export async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    hash: 'SHA-256',
    salt: new TextEncoder().encode(salt),
    iterations: 600000,
  }, key, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}
