import studioCss from './styles.css?inline';
import PageSkeleton from './Skeleton';
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { useStoredState } from './storage';
import NotificationBell from './member/NotificationBell';

const AdminPortal = lazy(() => import('./AdminPortal'));
const AdminMembers = lazy(() => import('./MemberArrival'));
const Profile = lazy(() => import('./member/Profile'));
const SupportChat = lazy(() => import('./SupportChat'));
const Login = lazy(() => import('./member/Login'));
const Register = lazy(() => import('./member/Register'));
const Recovery = lazy(() => import('./member/Recovery'));
const Dashboard = lazy(() => import('./member/Dashboard'));

const sharedFeatures = [
  'Gym floor access',
  'Strength and cardio equipment',
  'Equipment orientation',
  'Group training sessions',
];

const plans = [
  { id: 'starter', name: '1 Month', period: '1 month', price: '999', features: sharedFeatures },
  { id: 'performance', name: '2 Months', period: '2 months', price: '3,500', features: sharedFeatures },
  { id: 'elite', name: '6 Months', period: '6 months', price: '8,000', features: sharedFeatures },
];

const admin = { name: 'Studio Admin', email: 'admin@dreamfitness.demo', role: 'admin' };
function activeBooking(item) {
  return ['Pending', 'Confirmed', 'Approved'].includes(item.status);
}
const enquiryStatuses = ['New', 'Resolved'];
const pages = ['home', 'plans', 'contact', 'login', 'register', 'account', 'admin', 'dashboard', 'forgot-password', 'profile'];

function currentPage() {
  const page = window.location.hash.slice(1);
  return pages.includes(page) ? page : 'home';
}

function Field({ label, name, type = 'text', ...props }) {
  return <label>{label}<input name={name} type={type} required {...props} /></label>;
}

function App() {
  const [navOpen, setNavOpen] = useState(false);
  const [page, setPage] = useState(currentPage);
  const [users, saveUsers] = useStoredState('users', []);
  const [session, saveSession] = useStoredState('session', null);
  const [bookings, saveBookings] = useStoredState('bookings', []);
  const [enquiries, saveEnquiries] = useStoredState('enquiries', []);
  const [theme, saveTheme] = useStoredState('theme', 'light');
  const [notice, setNotice] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(() => plans.find(plan => plan.id === sessionStorage.getItem("pendingPlan")));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => saveTheme(theme === 'dark' ? 'light' : 'dark'), [saveTheme, theme]);

  const user = useMemo(() => (session === admin.email ? admin : users.find(member => member.email === session)), [session, users]);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const syncPage = () => {
      setNavOpen(false);
      setPage(currentPage());
      setNotice('');
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', syncPage);
    return () => window.removeEventListener('hashchange', syncPage);
  }, []);

  const go = useCallback((next, replace = false) => {
    setPage(next);
    if (replace) window.location.replace('#' + next);
    else window.location.hash = next;
  }, []);

  const effectivePage = useMemo(() => {
    if (['account', 'admin', 'dashboard', 'profile'].includes(page) && !user) return 'login';
    if (user && isAdmin && page !== 'admin') return 'admin';
    if (user && !isAdmin && !['dashboard', 'profile'].includes(page)) return 'dashboard';
    return page;
  }, [page, user, isAdmin]);

  const profileStreak = useMemo(() => {
    if (!user || isAdmin) return 0;
    try {
      const records = JSON.parse(localStorage.getItem('dream-fitness:routine:' + user.email) || '{}');
      return Object.values(records).filter(r => Boolean(r?.checkIn || r?.finished || (r?.done?.length ?? 0) >= 4)).length;
    } catch { return 0; }
  }, [user, isAdmin, effectivePage]);

  useEffect(() => {
    if (effectivePage !== page) go(effectivePage, true);
  }, [effectivePage, page, go]);

  useEffect(() => {
    if (!user) return;
    const landing = isAdmin ? 'admin' : 'dashboard';
    if (page === landing && !window.history.state?.portalGuard) {
      window.history.replaceState({ portalRoot: true }, '', '#' + landing);
      window.history.pushState({ portalGuard: true }, '', '#' + landing);
    }
    const keepInPortal = event => {
      if (event.state?.portalRoot) {
        window.history.pushState({ portalGuard: true }, '', '#' + landing);
        setPage(landing);
      }
    };
    window.addEventListener('popstate', keepInPortal);
    return () => window.removeEventListener('popstate', keepInPortal);
  }, [user, isAdmin, page]);

  function choosePlan(plan) {
    setNotice('');
    setSelectedPlan(plan);
    if (!user) { sessionStorage.setItem('pendingPlan', plan.id); go('login'); }
  }

  function bookPlan() {
    if (!selectedPlan || !user || isAdmin) return;
    const duplicate = bookings.some(item => item.email === user.email && item.plan === selectedPlan.name && activeBooking(item));
    if (duplicate) return setNotice('You already have an active request for this plan.');
    try {
      saveBookings([...bookings, { id: crypto.randomUUID(), email: user.email, plan: selectedPlan.name, status: 'Pending', date: new Date().toISOString() }]);
      sessionStorage.removeItem('pendingPlan'); setSelectedPlan(null);
      setNotice('Booking request sent. View the request in your dashboard’s Membership tab.');
    } catch {
      setNotice('Could not save your booking. Check your browser storage and try again.');
    }
  }

  function sendEnquiry(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = data.get('name').trim();
    const message = data.get('message').trim();
    if (!name || !message) return setNotice('Enter your name and a message.');
    try {
      saveEnquiries([...enquiries, { id: crypto.randomUUID(), name, email: data.get('email').trim(), message, status: 'New' }]);
      form.reset();
      setNotice('Enquiry submitted.');
    } catch {
      setNotice('Could not save your enquiry. Check your browser storage and try again.');
    }
  }

  const updateStatus = useCallback((items, saveItems, id, status) => {
    try {
      saveItems(items.map(item => item.id === id ? { ...item, status } : item));
    } catch {
      setNotice('Could not save the status change.');
    }
  }, []);

  const logout = useCallback(() => {
    try {
      saveSession(null);
      sessionStorage.removeItem('pendingPlan'); setSelectedPlan(null);
      go('home', true);
    } catch {
      setNotice('Could not sign out. Check your browser storage.');
    }
  }, [go, saveSession]);

  if (effectivePage === 'login') return <Suspense fallback={<PageSkeleton />}><Login users={users} admin={admin} onLogin={email => {
    if (email !== admin.email) {
      const key = 'dream-fitness:routine:' + email;
      const records = JSON.parse(localStorage.getItem(key) || '{}');
      const day = new Date().toLocaleDateString('sv-SE');
      if (!records[day]?.checkIn) {
        records[day] = { ...records[day], checkIn: true };
        localStorage.setItem(key, JSON.stringify(records));
      }
    }
    saveSession(email);
    const landing = email === admin.email ? 'admin' : 'dashboard';
    window.history.replaceState({ portalRoot: true }, '', '#' + landing);
    window.history.pushState({ portalGuard: true }, '', '#' + landing);
    setPage(landing);
  }} /></Suspense>;
  if (effectivePage === 'register') return <Suspense fallback={<PageSkeleton />}><Register saveUsers={saveUsers} admin={admin} /></Suspense>;
  if (effectivePage === 'forgot-password') return <Suspense fallback={<PageSkeleton />}><Recovery /></Suspense>;
  if (effectivePage === 'dashboard' && user && !isAdmin) return <Suspense fallback={<PageSkeleton />}><Dashboard key={user.email} user={user} signOut={logout} theme={theme} onToggleTheme={toggleTheme}
    booking={bookings.filter(item => item.email === user.email && activeBooking(item)).at(-1)} /></Suspense>;

  const themeBtn = (
    <button type="button" className="button secondary compact theme-toggle" onClick={event => { event.stopPropagation(); toggleTheme(); }}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title={theme === 'dark' ? 'Light theme' : 'Dark theme'}>
      <i className={'fa-solid ' + (theme === 'dark' ? 'fa-sun' : 'fa-moon')} aria-hidden="true" />
      <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );

  return (
    <>
      <style>{studioCss}</style>
      {effectivePage === 'profile' && user && !isAdmin ? (
        <header className="top-navbar">
          <div className="nav-left">
            <a className="mobile-brand" href="#dashboard">
              <span className="mobile-brand-mark" aria-hidden="true">DF</span>
              <span className="mobile-brand-name">{'Hello, ' + user.name + '!'}</span>
            </a>
            <div className="greeting">
              <h2>{'Hello, ' + user.name + '!'}</h2>
              <p>Ready to crush today's workout? Let's go!</p>
            </div>
          </div>
          <div className="nav-right">
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              <i className={'fa-solid ' + (theme === 'dark' ? 'fa-sun' : 'fa-moon')} aria-hidden="true" />
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <NotificationBell
              user={user}
              booking={bookings.filter(item => item.email === user.email && activeBooking(item)).at(-1)}
              onOpenChat={() => {
                sessionStorage.setItem('dashboardTab', 'chat');
                location.hash = '#dashboard';
              }}
            />
            <div className="streak-pill">
              <i className="fa-solid fa-fire" aria-hidden="true" />
              <span>{profileStreak} Day Streak</span>
            </div>
          </div>
        </header>
      ) : (
      <header className="header">
        {effectivePage === 'admin' ? <span className="brand"><span className="brand-mark" aria-hidden="true">DF</span><span>DREAM FITNESS<small>STUDIO</small></span></span> : <a className="brand" href="#home"><span className="brand-mark" aria-hidden="true">DF</span><span>DREAM FITNESS<small>STUDIO</small></span></a>}
        {effectivePage === 'admin' ? <div className="actions">{themeBtn}<button className="button secondary compact" onClick={logout}>Sign out</button></div> : <>
        <div className="mobile-controls">
          {!user && <a className="button compact mobile-signin" href="#login">Sign in</a>}
          <button className="mobile-menu" aria-controls="studio-nav" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>Menu</button>
        </div>
        <nav id="studio-nav" className={navOpen ? "expanded" : ""} aria-label="Primary navigation" onClick={() => setNavOpen(false)}>
          <a href="#home" aria-current={effectivePage === 'home' ? 'page' : undefined}>Home</a>
          <a href="#plans" aria-current={effectivePage === 'plans' ? 'page' : undefined}>Membership</a>
          <a href="#contact" aria-current={effectivePage === 'contact' ? 'page' : undefined}>Contact</a>
          {themeBtn}
          {user ? <>
            {!isAdmin && <a href="#dashboard">Dashboard</a>}
            {isAdmin && <a href="#admin">Admin portal</a>}
            <button className="button secondary compact" onClick={logout}>Sign out</button>
          </> : <a className="button compact desktop-signin" href="#login">Sign in</a>}
        </nav>
        </>}
      </header>
      )}

      <main key={effectivePage} className="page-transition">
        <Suspense fallback={<PageSkeleton />}>
        {effectivePage === 'profile' && user && !isAdmin && <Profile user={user}
          booking={bookings.filter(item => item.email === user.email && activeBooking(item)).at(-1)}
          onSignOut={logout}
          onPhotoChange={photo => {
            saveUsers(users.map(member => member.email === user.email ? { ...member, profile: { ...member.profile, photo } } : member));
          }}
          onProfileUpdate={updated => {
            saveUsers(users.map(member => member.email === user.email
              ? { ...member, name: updated.name, profile: { ...member.profile, ...updated.profile } }
              : member));
          }} />}
        {effectivePage === 'home' && <>
          <section className="hero">
            <div className="hero-inner">
              <p className="eyebrow">Strength · Conditioning · Coaching</p>
              <h1>Build your<br /><em>strongest self.</em></h1>
              <p className="hero-copy">Train on your terms with dedicated strength equipment, group sessions, and personal coaching.</p>
              <div className="actions"><a className="button" href="#plans">Explore memberships <span aria-hidden="true">↗</span></a><a className="button secondary" href="#contact">Contact the studio</a></div>
            </div>
          </section>
          <section className="section" aria-labelledby="training">
            <h2 id="training">Find your training style</h2>
            <div className="grid">
              <article className="card"><h3>Strength training</h3><p>Build a routine around free weights and resistance equipment.</p></article>
              <article className="card"><h3>Group sessions</h3><p>Train alongside other members in coached conditioning sessions.</p></article>
              <article className="card"><h3>Personal coaching</h3><p>Work with a coach on a plan that fits your goals and schedule.</p></article>
            </div>
          </section>
        </>}

        {notice && <p className="notice" role="status">{notice}</p>}

        {effectivePage === 'plans' && <section className="section">
          <h1>Membership</h1>
          <p>Choose a monthly plan and send a booking request to the studio.</p>
          {selectedPlan && user && !isAdmin && <div className="card confirmation">
            <h2>Confirm {selectedPlan.name}</h2>
            <p>₹{selectedPlan.price} per month. Your request will be pending until the studio confirms it.</p>
            <div className="actions"><button className="button" onClick={bookPlan}>Send booking request</button><button className="button secondary" onClick={() => { sessionStorage.removeItem('pendingPlan'); setSelectedPlan(null); setNotice(''); }}>Cancel</button></div>
          </div>}
          <div className="grid">
            {plans.map(plan => <article className={'card plan ' + (plan.id === 'performance' ? 'featured' : '')} key={plan.id}>
              <h2>{plan.name}</h2>
              <p className="price">₹{plan.price}<small> / {plan.period}</small></p>
              <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
              {!isAdmin && <button className="button" onClick={() => choosePlan(plan)}>Choose {plan.name}</button>}
            </article>)}
          </div>
        </section>}

        {effectivePage === 'contact' && <section className="section narrow">
          <form className="card form" onSubmit={sendEnquiry}>
            <h1>Contact the studio</h1>
            <Field label="Name" name="name" defaultValue={user?.name} maxLength={80} />
            <Field label="Email" name="email" type="email" defaultValue={user?.email} />
            <label>Message<textarea name="message" required rows={5} maxLength={1500} /></label>
            <button className="button">Send enquiry</button>
          </form>
        </section>}

        {effectivePage === 'admin' && isAdmin && <AdminPortal onLogout={logout} user={user} panels={{
          overview: openSection => <><h2>Overview</h2>
            <p>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}</p>
            <dl className="overview-counts">
              <div><dt><button type="button" className="member-count-link" onClick={() => openSection('members')} aria-label="Total members: open All members"><i className="fa-solid fa-users" aria-hidden="true" />Total members</button></dt><dd>{users.length}</dd></div>
              <div><dt><button type="button" className="member-count-link" onClick={() => openSection('pending')} aria-label="View pending requests"><i className="fa-solid fa-clock" aria-hidden="true" />Pending requests</button></dt><dd>{bookings.filter(item => item.status === 'Pending').length}</dd></div>
            </dl>
            <AdminMembers members={users} view="summary" onOpen={() => openSection('today')} /></>,
          today: (email, openMember, back) => <AdminMembers members={users} view="today" selectedEmail={email} onMember={openMember} onBack={back} />,
          members: (email, openMember, back) => <AdminMembers members={users} selectedEmail={email} onMember={openMember} onBack={back} />,
          requests: pendingOnly => <><h2>{pendingOnly ? 'Pending requests' : 'Membership requests'}</h2>
            <BookingList bookings={pendingOnly ? bookings.filter(item => item.status === 'Pending') : bookings} members={users} emptyMessage={pendingOnly ? 'No pending requests.' : 'No booking requests yet.'} onStatusChange={(id, status) => {
              try {
                const current = JSON.parse(localStorage.getItem('dream-fitness:bookings') || '[]');
                if (!current.some(item => item.id === id && item.status === 'Pending')) {
                  saveBookings(current);
                  return setNotice('This request has already been reviewed.');
                }
                saveBookings(current.map(item => item.id === id ? { ...item, status } : item));
                setNotice('Membership request ' + status.toLowerCase() + '.');
              } catch { setNotice('Could not save the decision. Try again.'); }
            }} /></>,
          security: <><h2>Security</h2>
            <a href="#forgot-password">Password recovery demo</a></>,
          enquiries: <><h2>Enquiries</h2>
            {enquiries.length ? <ul className="records">{enquiries.map(item => <li className="card" key={item.id}>
              <strong>{item.name}</strong><span>{item.email}</span><p>{item.message}</p>
              <StatusSelect label="Enquiry status" value={item.status} options={enquiryStatuses} onChange={status => updateStatus(enquiries, saveEnquiries, item.id, status)} />
            </li>)}</ul> : <p>No enquiries yet.</p>}</>,
          chat: (selectedEmail, openMember, back) => {
            const activeMember = users.find(member => member.email === selectedEmail);
            if (activeMember) {
              return (
                <div className="admin-chat-panel">
                  <button type="button" className="button secondary compact" onClick={back} style={{marginBottom: '1rem'}}>
                    <i className="fa-solid fa-arrow-left" aria-hidden="true" />All member chats
                  </button>
                  <h2>Chat with {activeMember.name}</h2>
                  <div className="card">
                    <SupportChat memberEmail={activeMember.email} memberName={activeMember.name} role="admin" />
                  </div>
                </div>
              );
            }
            return (
              <>
                <h2>Member chat</h2>
                {users.length ? (
                  <ul className="records">
                    {users.map(member => {
                      let lastText = 'No messages yet';
                      try {
                        const msgs = JSON.parse(localStorage.getItem('dream-fitness:chat:' + member.email) || '[]');
                        if (msgs.length) lastText = (msgs.at(-1).sender === 'admin' ? 'You: ' : '') + msgs.at(-1).text;
                      } catch {}
                      return (
                        <li key={member.email}>
                          <button type="button" className="card member-details-link" onClick={() => openMember(member.email)}>
                            <strong>{member.name}</strong>
                            <span>{lastText}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : <p>No registered members yet.</p>}
              </>
            );
          },
        }} />}
        </Suspense>
      </main>
      <footer><strong>Dream Fitness Studio</strong><span>Fitness studio demo</span></footer>
    </>
  );
}

function StatusSelect({ label, value, options, onChange }) {
  return <label>{label}<select value={value} onChange={event => onChange(event.target.value)}>
    {options.map(option => <option key={option}>{option}</option>)}
  </select></label>;
}

function BookingList({ bookings, members = [], onStatusChange, emptyMessage }) {
  if (!bookings.length) return <p>{emptyMessage}</p>;
  return <ul className="records">{bookings.map(item => <li className="card" key={item.id}>
    <strong>{item.plan}</strong>
    <time dateTime={item.date}>{new Date(item.date).toLocaleDateString('en-IN')}</time>
    {onStatusChange ? <>
      <span>{members.find(member => member.email === item.email)?.name} · {item.email}</span>
      <strong>{item.status}</strong>
      {item.status === 'Pending' && <div className="actions">
        <button className="button compact" onClick={() => onStatusChange(item.id, 'Approved')}>Approve</button>
        <button className="button secondary compact" onClick={() => onStatusChange(item.id, 'Rejected')}>Reject</button>
      </div>}
    </> : <span>{item.status}</span>}
  </li>)}</ul>;
}

export default App;
