import { useState } from 'react';

const sections = [
  ['overview', 'Overview', 'chart-pie'],
  ['today', "Today's check-ins", 'calendar-check'],
  ['members', 'All members', 'users'],
  ['requests', 'Membership requests', 'clipboard-list'],
  ['enquiries', 'Enquiries', 'envelope'],
  ['chat', 'Member chat', 'comments'],
  ['security', 'Security', 'shield-halved'],
];

export default function AdminPortal({ panels, user, onLogout }) {
  const [trail, setTrail] = useState([{ section: 'overview' }]);
  const { section: active, email } = trail[trail.length - 1];
  function select(section, email) {
    setTrail(previous => {
      const last = previous[previous.length - 1];
      return last.section === section && last.email === email ? previous : [...previous, { section, email }];
    });
  }
  function back() {
    setOpen(false);
    setTrail(previous => previous.length > 1 ? previous.slice(0, -1) : previous);
  }
  const [open, setOpen] = useState(false);
  return <div className="admin-layout">
    <aside className="admin-sidebar">
      <h1>Admin portal</h1>
      <button className="admin-toggle" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>Admin menu</button>
      {trail.length > 1 && <button type="button" className="admin-back" aria-label="Go back" title="Go back" onClick={back}><i className="fa-solid fa-arrow-left" aria-hidden="true" /></button>}
      <nav id="admin-nav" className={open ? 'open' : ''} aria-label="Admin sections">
        {sections.map(([key, label, icon]) => <button key={key} aria-current={(active === key || (active === 'pending' && key === 'requests')) ? 'page' : undefined}
          onClick={() => { select(key); setOpen(false); }}>
          <i className={'fa-solid fa-' + icon} aria-hidden="true" />{label}
        </button>)}
        <div className="admin-profile-row">
        <button className="admin-identity" aria-label={'Open profile for ' + user.name} aria-current={active === 'profile' ? 'page' : undefined}
          onClick={() => { select('profile'); setOpen(false); }}>
          <span className="admin-avatar" aria-hidden="true"><i className="fa-solid fa-user-shield" /></span>
          <span><strong>{user.name}</strong><small>View profile</small></span>
        </button>
          <button className="admin-logout" type="button" onClick={onLogout} aria-label="Sign out" title="Sign out">
            <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </aside>
    <section className="admin-panel" key={active}>{active === 'profile' ? <>
      <h2>Admin profile</h2>
      <dl className="card admin-profile-details">
        <dt>Name</dt><dd>{user.name}</dd>
        <dt>Email</dt><dd>{user.email}</dd>
        <dt>Role</dt><dd>Administrator</dd>
      </dl>
    </> : ['members', 'today', 'chat'].includes(active) ? panels[active](email, memberEmail => select(active, memberEmail), back) : active === 'overview' ? panels.overview(select) : ['pending', 'requests'].includes(active) ? panels.requests(active === 'pending') : panels[active]}</section>
  </div>;
}
