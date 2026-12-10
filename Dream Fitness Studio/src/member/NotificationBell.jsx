import { useEffect, useMemo, useRef, useState } from 'react';

export default function NotificationBell({ user, booking, onOpenChat }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const readKey = 'dream-fitness:notif-read:' + (user?.email || 'guest');
  const [readIds, setReadIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem(readKey) || '[]'); } catch { return []; }
  });

  const items = useMemo(() => {
    const list = [];
    if (booking?.status) {
      list.push({
        id: 'booking-' + booking.status + '-' + (booking.plan || ''),
        icon: 'fa-id-card',
        title: 'Membership: ' + booking.status,
        body: (booking.plan || 'Studio') + ' plan status is ' + booking.status.toLowerCase() + '.',
      });
    }
    try {
      const msgs = JSON.parse(localStorage.getItem('dream-fitness:chat:' + user?.email) || '[]');
      const lastAdmin = [...msgs].reverse().find(m => m.sender === 'admin');
      if (lastAdmin) {
        list.push({
          id: 'chat-' + (lastAdmin.id || lastAdmin.at || lastAdmin.text?.slice(0, 16)),
          icon: 'fa-comments',
          title: 'Message from Studio Admin',
          body: lastAdmin.text || 'Sent an attachment',
          action: onOpenChat,
        });
      }
    } catch { /* ignore storage errors */ }
    list.push({
      id: 'daily-workout-' + new Date().toISOString().slice(0, 10),
      icon: 'fa-dumbbell',
      title: 'Today’s workout ready',
      body: 'Check your routine and log your sets to keep your streak going.',
    });
    return list;
  }, [user?.email, booking?.status, booking?.plan, onOpenChat]);

  const unreadCount = items.filter(item => !readIds.includes(item.id)).length;

  useEffect(() => {
    if (!open) return;
    function handleOutside(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    }
    function handleKey(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  function markAllRead() {
    const all = items.map(item => item.id);
    setReadIds(all);
    try { localStorage.setItem(readKey, JSON.stringify(all)); } catch { /* ignore */ }
  }

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="notif-btn"
        aria-label={'Notifications' + (unreadCount ? ` (${unreadCount} unread)` : '')}
        aria-expanded={open}
        onClick={() => setOpen(v => !v)}
      >
        <i className="fa-regular fa-bell" aria-hidden="true" />
        {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
      </button>
      {open && (
        <div className="notif-popover" role="region" aria-label="Notifications">
          <div className="notif-popover-head">
            <strong>Notifications</strong>
            <div className="notif-head-actions">
              {unreadCount > 0 && (
                <button type="button" className="notif-clear" onClick={markAllRead}>Mark all read</button>
              )}
              <button type="button" className="notif-close" aria-label="Close notifications" onClick={() => setOpen(false)}>×</button>
            </div>
          </div>
          <ul className="notif-list">
            {items.map(item => {
              const unread = !readIds.includes(item.id);
              return (
                <li key={item.id} className={'notif-item' + (unread ? ' unread' : '')}>
                  <button
                    type="button"
                    className="notif-item-btn"
                    onClick={() => {
                      if (!readIds.includes(item.id)) {
                        const next = [...readIds, item.id];
                        setReadIds(next);
                        try { localStorage.setItem(readKey, JSON.stringify(next)); } catch { /* ignore */ }
                      }
                      if (item.action) {
                        setOpen(false);
                        item.action();
                      }
                    }}
                  >
                    <span className="notif-icon" aria-hidden="true"><i className={'fa-solid ' + item.icon} /></span>
                    <span className="notif-copy">
                      <strong>{item.title}</strong>
                      <small>{item.body}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
