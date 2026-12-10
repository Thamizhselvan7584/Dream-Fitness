import { useState, useEffect } from 'react';

export function useMessage() {
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  return { notice, setNotice };
}

export function usePasswords() {
  const [visible, setVisible] = useState({});
  const [password, setPassword] = useState('');
  const score = [password.length >= 8, /[A-Z]/.test(password), /\d/.test(password), /[^a-zA-Z0-9]/.test(password)].filter(Boolean).length;
  return {
    visible, setPassword,
    togglePass: key => setVisible(value => ({ ...value, [key]: !value[key] })),
    strength: password ? ['Weak', 'Weak', 'Fair', 'Good', 'Strong'][score] : '',
    strengthWidth: password ? Math.max(1, score) * 25 : 0,
  };
}
