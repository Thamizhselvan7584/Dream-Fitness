import { useEffect, useReducer } from 'react';
import Profile from './member/Profile';

export default function AdminMembers({ members, view = 'all', onOpen, selectedEmail, onMember, onBack }) {
  const [, refresh] = useReducer(count => count + 1, 0);
  const today = new Date().toLocaleDateString('sv-SE');
  useEffect(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timer = setTimeout(refresh, midnight.getTime() - Date.now() + 50);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [today]);
  if (view !== 'summary') {
    const selected = members.find(member => member.email === selectedEmail);
    if (selected) return <Profile user={selected} onBack={onBack} />;
  }
  const renderMemberList = (list, emptyText) => list.length ? <ul className="records">{list.map(member =>
    <li key={member.email}><button className="card member-details-link" onClick={() => onMember(member.email)}><strong>{member.name}</strong><span>{member.email}</span></button></li>
  )}</ul> : <p>{emptyText}</p>;
  if (view !== 'all') {
    const arrivals = members.filter(member => {
      try {
        const records = JSON.parse(localStorage.getItem('dream-fitness:routine:' + member.email));
        return records?.[today]?.checkIn === true;
      } catch { return false; }
    });
    return <section className="today-arrivals">
      <h2>Today's check-ins</h2>
      {view === 'summary' ? <button className="card arrival-summary" onClick={onOpen}>
        <strong>{arrivals.length}</strong><span>Members checked in</span>
        <small>{arrivals.slice(0, 3).map(member => member.name).join(', ') || 'No check-ins yet'}{arrivals.length > 3 && ' +' + (arrivals.length - 3)}</small>
        <i className="fa-solid fa-arrow-right" aria-hidden="true" />
      </button> : <>
        <p>{arrivals.length} checked in today</p>
        {renderMemberList(arrivals, 'No check-ins yet.')}
      </>}
    </section>;
  }
  return <>
    <h2>All members</h2>
    {renderMemberList(members, 'No registered members yet.')}
  </>;
}
