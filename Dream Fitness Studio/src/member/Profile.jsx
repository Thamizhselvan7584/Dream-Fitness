import { memo, useEffect, useMemo, useRef, useState } from 'react';
import idCardCss from './idCard.css?inline';

const IdCardStyles = memo(function IdCardStyles() {
  return <style>{idCardCss}</style>;
});

function resizeToDataUrl(source, width, height) {
  const size = Math.min(400, Math.max(width, height));
  const scale = size / Math.max(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

function resizePhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image'));
      img.onload = () => resolve(resizeToDataUrl(img, img.width, img.height));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const CARD_FINISHES = [
  { id: 'holo', label: 'Holo', icon: 'fa-wand-magic-sparkles' },
  { id: 'gloss', label: 'Gloss', icon: 'fa-sparkles' },
  { id: 'metal', label: 'Metal', icon: 'fa-layer-group' },
  { id: 'matte', label: 'Matte', icon: 'fa-eye' },
];

export const MembershipIdCard = memo(function MembershipIdCard({ user, booking }) {
  const [flipped, setFlipped] = useState(false);
  const [finish, setFinish] = useState('matte');
  const sceneRef = useRef(null);
  const dragElRef = useRef(null);
  const strapRef = useRef(null);
  const physRef = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    raf: 0,
    moved: false,
  });
  const info = user.profile || {};
  const initials = user.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();
  const planName = booking?.plan || info.preferredPlan || 'Studio Member';
  const status = booking?.status || 'Active Member';
  const memberCode = 'DFS-' + (user.salt ? user.salt.slice(0, 6).toUpperCase() : 'MEMBER');
  const isVerified = ['Approved', 'Confirmed', 'Active Member'].includes(status);

  useEffect(() => {
    const p = physRef.current;
    function step() {
      const el = dragElRef.current;
      const strap = strapRef.current;
      if (!el || !strap) { p.raf = 0; return; }
      const stiffness = p.dragging ? 0.32 : 0.12;
      const damping = p.dragging ? 0.7 : 0.84;
      p.vx = (p.vx + (p.tx - p.x) * stiffness) * damping;
      p.vy = (p.vy + (p.ty - p.y) * stiffness) * damping;
      p.x += p.vx;
      p.y += p.vy;

      const rot = (p.x * 0.32 + p.vx * 0.45).toFixed(2);
      el.style.transform = `rotate(${rot}deg)`;
      strap.style.height = Math.max(48, 62 + p.y).toFixed(1) + 'px';

      const settled = !p.dragging && Math.abs(p.x) < 0.15 && Math.abs(p.y) < 0.15 && Math.abs(p.vx) < 0.15 && Math.abs(p.vy) < 0.15;
      if (settled) {
        p.x = 0; p.y = 0; p.vx = 0; p.vy = 0;
        el.style.transform = 'rotate(0deg)';
        strap.style.height = '62px';
        p.raf = 0;
        return;
      }
      p.raf = requestAnimationFrame(step);
    }

    function onWindowMove(event) {
      if (!p.dragging) return;
      const dx = Math.max(-72, Math.min(72, event.clientX - p.startX));
      const dy = Math.max(-10, Math.min(82, event.clientY - p.startY));
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) p.moved = true;
      p.tx = dx * 0.65;
      p.ty = dy;
      if (!p.raf) p.raf = requestAnimationFrame(step);
    }

    function onWindowUp() {
      if (!p.dragging) return;
      p.dragging = false;
      p.tx = 0;
      p.ty = 0;
      if (!p.raf) p.raf = requestAnimationFrame(step);
    }

    window.addEventListener('pointermove', onWindowMove, { passive: true });
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
    return () => {
      cancelAnimationFrame(p.raf);
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
    };
  }, []);

  function handlePointerDown(event) {
    if (event.button && event.button !== 0) return;
    const p = physRef.current;
    p.dragging = true;
    p.moved = false;
    p.startX = event.clientX - p.x / 0.65;
    p.startY = event.clientY - p.y;
  }

  function handleViewportHover(event) {
    if (physRef.current.dragging || event.pointerType === 'touch' || !sceneRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    const el = sceneRef.current;
    el.style.setProperty('--rx', (-(ny - 0.5) * 16).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((nx - 0.5) * 20).toFixed(2) + 'deg');
    el.style.setProperty('--mx', Math.round(nx * 100) + '%');
    el.style.setProperty('--my', Math.round(ny * 100) + '%');
  }

  function resetTilt() {
    if (!sceneRef.current) return;
    const el = sceneRef.current;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '35%');
  }

  return (
    <div className="id-pass-stage">
      <IdCardStyles />
      <div className="id-pass-header">
        <div className="id-pass-title-row">
          <span className="id-pass-shield" aria-hidden="true"><i className="fa-solid fa-shield-halved" /></span>
          <div>
            <div className="id-pass-heading">
              <span>DIGITAL MEMBER ID PASS</span>
              <span className="id-live-pill">• 3D LIVE</span>
            </div>
            <p className="id-pass-sub">Pull &amp; drag badge or tap to flip • <strong>{memberCode}</strong></p>
          </div>
        </div>
        <div className="id-pass-actions">
          <button type="button" className="id-flip-btn" onClick={() => setFlipped(v => !v)}>
            <i className="fa-solid fa-rotate" aria-hidden="true" /> Flip Badge
          </button>
          <button type="button" className="id-reset-btn" onClick={() => { setFlipped(false); resetTilt(); }} aria-label="Reset card angle" title="Reset angle">
            <i className="fa-solid fa-arrows-rotate" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="id-pass-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handleViewportHover}
        onPointerLeave={resetTilt}
      >
        <div className={'id-card-hanging' + (flipped ? ' is-flipped' : '')}>
          <div ref={dragElRef} className="id-card-spring">
            <div className="id-lanyard" aria-hidden="true">
              <span ref={strapRef} className="id-strap" />
              <span className="id-clasp" />
              <span className="id-hook" />
            </div>
            <div ref={sceneRef} className="id-card-scene">
              <button
                type="button"
                className={'id-card-flipper' + (flipped ? ' is-flipped' : '')}
                onClick={() => {
                  if (physRef.current.moved) { physRef.current.moved = false; return; }
                  setFlipped(v => !v);
                }}
                aria-pressed={flipped}
                aria-label="Membership ID Card. Pull to stretch or tap to flip."
              >
              <article className={'id-card id-card-face id-card-front finish-' + finish}>
                <span className="id-card-slot" aria-hidden="true" />
                <div className="id-badge-banner">
                  <strong>DREAM FITNESS STUDIO</strong>
                  <small>MEMBER IDENTITY &amp; ACCESS PASS</small>
                </div>
                <div className="id-badge-tech" aria-hidden="true">
                  <span className="id-emv-chip" />
                  <i className="fa-solid fa-wifi id-nfc-icon" />
                </div>
                <div className="id-card-body">
                  <div className="id-card-photo">
                    {info.photo ? <img src={info.photo} alt={user.name} /> : <span>{initials}</span>}
                    {isVerified && <span className="id-verified-dot" aria-hidden="true"><i className="fa-solid fa-check" /></span>}
                  </div>
                  <div className="id-card-info">
                    <h3>{user.name}</h3>
                    <span className="id-code-pill">ID: {memberCode}</span>
                    <p className="id-plan-line">{planName.toUpperCase()} • DREAM FITNESS</p>
                    <p className="id-card-email">{user.email}</p>
                  </div>
                </div>
                <span className="id-holo-seal" aria-hidden="true">VERIFIED</span>
                <div className="id-badge-footer">
                  <span className="id-active-status"><i className="fa-solid fa-circle" aria-hidden="true" /> {status.toUpperCase()}</span>
                  <span className="id-card-barcode" aria-hidden="true" />
                </div>
              </article>

              <article className={'id-card id-card-face id-card-back finish-' + finish} aria-hidden={!flipped}>
                <span className="id-card-slot" aria-hidden="true" />
                <div className="id-card-strip" aria-hidden="true" />
                <p className="id-back-legal">PROPERTY OF DREAM FITNESS STUDIO • NON-TRANSFERABLE</p>
                <div className="id-qr-box" aria-hidden="true">
                  <svg viewBox="0 0 21 21" className="id-qr-svg">
                    <rect width="21" height="21" fill="#ffffff" />
                    <path fill="#0f172a" d="M1 1h7v7H1zm2 2v3h3V3zm10-2h7v7h-7zm2 2v3h3V3zM1 13h7v7H1zm2 2v3h3v-3zm6-12h2v2H9zm0 4h2v4H9zm2 2h2v2h-2zm-8 2h2v2H3zm4 0h2v2H7zm4 2h4v2h-4zm4-2h2v2h-2zm2 2h2v4h-2zm-4 2h2v2h-2zm-4 2h2v4H9zm4 2h2v2h-2zm2-2h2v2h-2zm2 2h2v2h-2z" />
                  </svg>
                </div>
                <p className="id-qr-caption">SCAN TO VERIFY OFFICIAL CREDENTIALS</p>
                <div className="id-back-table">
                  <div><span>CARDHOLDER</span><strong>{user.name}</strong></div>
                  <div><span>MEMBER ID</span><strong>{memberCode}</strong></div>
                  <div><span>PHONE</span><strong>{info.phone || 'Not set'}</strong></div>
                  <div><span>EMAIL</span><strong>{user.email}</strong></div>
                  <div><span>MEMBERSHIP</span><strong>{planName}</strong></div>
                  <div><span>EMERGENCY</span><strong>{info.emergencyName || info.emergencyPhone || 'Not set'}</strong></div>
                </div>
                <div className="id-back-sign-row" aria-hidden="true">
                  <span className="id-back-stamp">VERIFIED</span>
                  <span className="id-back-sign">Authorized Signature</span>
                </div>
                <div className="id-back-barcode-wrap" aria-hidden="true">
                  <div className="id-card-barcode" />
                </div>
              </article>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="id-finish-bar">
        <span className="id-finish-label"><i className="fa-solid fa-sparkles" aria-hidden="true" /> CARD MATERIAL FINISH:</span>
        <div className="id-finish-pills" role="group" aria-label="Card material finish">
          {CARD_FINISHES.map(item => (
            <button
              key={item.id}
              type="button"
              className={'id-finish-pill' + (finish === item.id ? ' active' : '')}
              onClick={() => setFinish(item.id)}
            >
              <i className={'fa-solid ' + item.icon} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
});

export default function Profile({ user, booking, onBack, onPhotoChange, onProfileUpdate, onSignOut }) {
  const info = user.profile || {};
  const fileInput = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [status, setStatus] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => ({
    name: user.name || '',
    phone: info.phone || '',
    dob: info.dob || '',
    gender: info.gender || '',
    fitnessLevel: info.fitnessLevel || '',
    height: info.height || '',
    weight: info.weight || '',
    medicalNotes: info.medicalNotes || '',
    emergencyName: info.emergencyName || '',
    emergencyPhone: info.emergencyPhone || '',
  }));
  const initials = user.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();

  useEffect(() => {
    const next = user.profile || {};
    setDraft({
      name: user.name || '',
      phone: next.phone || '',
      dob: next.dob || '',
      gender: next.gender || '',
      fitnessLevel: next.fitnessLevel || '',
      height: next.height || '',
      weight: next.weight || '',
      medicalNotes: next.medicalNotes || '',
      emergencyName: next.emergencyName || '',
      emergencyPhone: next.emergencyPhone || '',
    });
  }, [user]);

  function saveProfile(event) {
    event.preventDefault();
    if (!onProfileUpdate) return;
    const trimmedName = draft.name.trim();
    if (!trimmedName) return setStatus('Name cannot be empty.');
    onProfileUpdate({
      name: trimmedName,
      profile: {
        phone: draft.phone.trim(),
        dob: draft.dob,
        gender: draft.gender,
        fitnessLevel: draft.fitnessLevel,
        height: draft.height.trim(),
        weight: draft.weight.trim(),
        medicalNotes: draft.medicalNotes.trim(),
        emergencyName: draft.emergencyName.trim(),
        emergencyPhone: draft.emergencyPhone.trim(),
      },
    });
    setEditing(false);
    setStatus('Profile updated.');
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  useEffect(() => () => streamRef.current?.getTracks().forEach(track => track.stop()), []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  async function openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      return setStatus('Camera is not supported in this browser.');
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = stream;
      setCameraOpen(true);
      setStatus('');
    } catch {
      setStatus('Could not access camera. Check browser permissions.');
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    try {
      onPhotoChange(resizeToDataUrl(video, video.videoWidth, video.videoHeight));
      setStatus('Profile photo updated.');
      stopCamera();
    } catch {
      setStatus('Could not save this photo. Try again.');
    }
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setStatus('Please select an image file.');
    try {
      const photo = await resizePhoto(file);
      onPhotoChange(photo);
      setStatus('Profile photo updated.');
    } catch {
      setStatus('Could not save this photo. Try a smaller image.');
    }
  }

  const sections = useMemo(() => [
    ['Personal details', [
      ['Name', user.name], ['Email', user.email], ['Phone', info.phone],
      ['Date of birth', info.dob], ['Gender', info.gender],
    ]],
    ['Fitness details', [
      ['Fitness level', info.fitnessLevel], ['Goals', info.goals?.join(', ')],
      ['Height', info.height && info.height + ' cm'], ['Body weight', info.weight && info.weight + ' kg'],
      ['Preferred plan', info.preferredPlan], ['Health notes', info.medicalNotes],
    ]],
    ['Emergency contact', [['Name', info.emergencyName], ['Phone', info.emergencyPhone]]],
  ], [user.name, user.email, info.phone, info.dob, info.gender, info.fitnessLevel, info.goals, info.height, info.weight, info.preferredPlan, info.medicalNotes, info.emergencyName, info.emergencyPhone]);
  return <section className="section member-profile">
    <div className="profile-top-row">
      <h1>{onBack ? user.name + '’s profile' : 'My profile'}</h1>
      {!onBack && onSignOut && (
        <button type="button" className="button secondary compact profile-logout-btn" onClick={onSignOut}>
          <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      )}
    </div>
    <section className="profile-group profile-id-first">
      <h2>Membership ID Card</h2>
      <MembershipIdCard user={user} booking={booking} />
    </section>
    <div className="card profile-header">
      <div className="profile-avatar">
        {info.photo ? <img src={info.photo} alt={user.name} /> : <span>{initials}</span>}
      </div>
      <div className="profile-identity">
        <strong>{user.name}</strong>
        <span>{user.email}</span>
        {(onPhotoChange || onProfileUpdate) && <div className="profile-photo-actions">
          {onPhotoChange && <>
            <input ref={fileInput} type="file" accept="image/*" onChange={handleFile} hidden />
            <button type="button" className="button compact" onClick={() => fileInput.current?.click()}>
              <i className="fa-solid fa-image" aria-hidden="true" />{info.photo ? 'Change photo' : 'Add photo'}
            </button>
            <button type="button" className="button secondary compact" onClick={cameraOpen ? stopCamera : openCamera}>
              <i className="fa-solid fa-camera" aria-hidden="true" />{cameraOpen ? 'Close camera' : 'Take photo'}
            </button>
            {info.photo && <button type="button" className="button secondary compact" onClick={() => { onPhotoChange(''); setStatus('Profile photo removed.'); }}>Remove</button>}
          </>}
          {onProfileUpdate && <button type="button" className="button secondary compact" onClick={() => setEditing(v => !v)}>
            <i className="fa-solid fa-pen-to-square" aria-hidden="true" />{editing ? 'Close editor' : 'Edit profile'}
          </button>}
        </div>}
        {status && <p className="profile-photo-note" role="status">{status}</p>}
      </div>
    </div>
    {editing && onProfileUpdate && <form className="card profile-edit-form" onSubmit={saveProfile}>
      <h2>Edit profile</h2>
      <div className="profile-edit-grid">
        <label><span>Full name</span><input type="text" required value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} /></label>
        <label><span>Phone</span><input type="tel" value={draft.phone} onChange={e => setDraft(d => ({ ...d, phone: e.target.value }))} /></label>
        <label><span>Date of birth</span><input type="date" value={draft.dob} onChange={e => setDraft(d => ({ ...d, dob: e.target.value }))} /></label>
        <label><span>Gender</span>
          <select value={draft.gender} onChange={e => setDraft(d => ({ ...d, gender: e.target.value }))}>
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
            <option value="prefer-not">Prefer not to say</option>
          </select>
        </label>
        <label><span>Fitness level</span>
          <select value={draft.fitnessLevel} onChange={e => setDraft(d => ({ ...d, fitnessLevel: e.target.value }))}>
            <option value="">Select level</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
        <label><span>Height (cm)</span><input type="text" value={draft.height} onChange={e => setDraft(d => ({ ...d, height: e.target.value }))} /></label>
        <label><span>Body weight (kg)</span><input type="text" value={draft.weight} onChange={e => setDraft(d => ({ ...d, weight: e.target.value }))} /></label>
        <label><span>Emergency contact name</span><input type="text" value={draft.emergencyName} onChange={e => setDraft(d => ({ ...d, emergencyName: e.target.value }))} /></label>
        <label><span>Emergency contact phone</span><input type="tel" value={draft.emergencyPhone} onChange={e => setDraft(d => ({ ...d, emergencyPhone: e.target.value }))} /></label>
        <label className="profile-edit-full"><span>Health notes</span><textarea rows={2} value={draft.medicalNotes} onChange={e => setDraft(d => ({ ...d, medicalNotes: e.target.value }))} /></label>
      </div>
      <div className="profile-edit-actions">
        <button type="submit" className="button compact">Save changes</button>
        <button type="button" className="button secondary compact" onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </form>}
    {cameraOpen && <div className="card profile-camera">
      <video ref={videoRef} autoPlay playsInline muted />
      <div className="profile-photo-actions">
        <button type="button" className="button compact" onClick={capturePhoto}>
          <i className="fa-solid fa-circle-dot" aria-hidden="true" />Capture
        </button>
        <button type="button" className="button secondary compact" onClick={stopCamera}>Cancel</button>
      </div>
    </div>}
    {sections.map(([heading, fields]) => {
      const visible = fields.filter(([, value]) => value);
      return visible.length > 0 && <section className="profile-group" key={heading}>
        <h2>{heading}</h2>
        <dl className="profile-fields">{visible.map(([label, value]) => <div className="card profile-field" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </section>;
    })}
    {!onBack && (
      <nav className="mobile-bottom-nav" aria-label="Mobile dashboard navigation">
        {[
          { id: 'overview', label: 'Home', icon: 'fa-house' },
          { id: 'workouts', label: 'Workouts', icon: 'fa-dumbbell' },
          { id: 'nutrition', label: 'Nutrition', icon: 'fa-bowl-food' },
          { id: 'classes', label: 'Classes', icon: 'fa-calendar-check' },
          { id: 'profile', label: 'Profile', icon: 'fa-user' },
        ].map(item => (
          <button
            key={item.id}
            type="button"
            className={'mobile-bottom-nav-item' + (item.id === 'profile' ? ' active' : '')}
            aria-current={item.id === 'profile' ? 'page' : undefined}
            onClick={() => {
              if (item.id === 'profile') return;
              sessionStorage.setItem('dashboardTab', item.id);
              location.hash = '#dashboard';
              window.scrollTo(0, 0);
            }}
          >
            <i className={'fa-solid ' + item.icon} aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    )}
  </section>;
}
