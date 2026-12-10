import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import '@fortawesome/fontawesome-free/css/all.min.css';

const oldMemberRoutes = {
  '/member/index.html': 'login', '/member/register.html': 'register',
  '/member/forgot-password.html': 'forgot-password', '/member/dashboard.html': 'dashboard',
};
const legacyRoute = oldMemberRoutes[location.pathname];
if (legacyRoute) history.replaceState(null, '', '/#' + legacyRoute);

createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>,
);
