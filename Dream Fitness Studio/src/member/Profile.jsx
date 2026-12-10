import { useEffect, useRef, useState } from 'react';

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

export function MembershipIdCard({ user, booking }) {
  const info = user.profile || {};
  const initials = user.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();
  const planName = booking?.plan || info.preferredPlan || 'Studio Member';
  const status = booking?.status || 'No active booking';
  const memberCode = 'DFS-' + (user.salt ? user.salt.slice(0, 6).toUpperCase() : 'MEMBER');
  const statusTone = ['Approved', 'Confirmed'].includes(status) ? 'active' : status === 'Pending' ? 'pending' : 'neutral';

  return (
    <article className="id-card" aria-label="Membership ID Card">
      <div className="id-card-top">
        <span className="id-card-brand">DREAM FITNESS STUDIO</span>
        <span className={'id-status-pill ' + statusTone}>{status}</span>
      </div>
      <div className="id-card-body">
        <div className="id-card-photo">
          {info.photo ? <img src={info.photo} alt={user.name} /> : <span>{initials}</span>}
        </div>
        <div className="id-card-info">
          <h3>{user.name}</h3>
          <p className="id-card-email">{user.email}</p>
          <div className="id-card-meta">
            <div><small>Membership</small><strong>{planName}</strong></div>
            <div><small>Member ID</small><strong>{memberCode}</strong></div>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Profile({ user, booking, onBack, onPhotoChange }) {
  const info = user.profile || {};
  const fileInput = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [status, setStatus] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const initials = user.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();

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

  const sections = [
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
  ];
  return <section className="section member-profile">
    {!onBack && <a className="button profile-back" href="#dashboard"><i className="fa-solid fa-arrow-left" aria-hidden="true" />Back to dashboard</a>}
    <h1>{onBack ? user.name + '’s profile' : 'My profile'}</h1>
    <div className="card profile-header">
      <div className="profile-avatar">
        {info.photo ? <img src={info.photo} alt={user.name} /> : <span>{initials}</span>}
      </div>
      <div className="profile-identity">
        <strong>{user.name}</strong>
        <span>{user.email}</span>
        {onPhotoChange && <div className="profile-photo-actions">
          <input ref={fileInput} type="file" accept="image/*" onChange={handleFile} hidden />
          <button type="button" className="button compact" onClick={() => fileInput.current?.click()}>
            <i className="fa-solid fa-image" aria-hidden="true" />{info.photo ? 'Change photo' : 'Add photo'}
          </button>
          <button type="button" className="button secondary compact" onClick={cameraOpen ? stopCamera : openCamera}>
            <i className="fa-solid fa-camera" aria-hidden="true" />{cameraOpen ? 'Close camera' : 'Take photo'}
          </button>
          {info.photo && <button type="button" className="button secondary compact" onClick={() => { onPhotoChange(''); setStatus('Profile photo removed.'); }}>Remove</button>}
        </div>}
        {status && <p className="profile-photo-note" role="status">{status}</p>}
      </div>
    </div>
    {cameraOpen && <div className="card profile-camera">
      <video ref={videoRef} autoPlay playsInline muted />
      <div className="profile-photo-actions">
        <button type="button" className="button compact" onClick={capturePhoto}>
          <i className="fa-solid fa-circle-dot" aria-hidden="true" />Capture
        </button>
        <button type="button" className="button secondary compact" onClick={stopCamera}>Cancel</button>
      </div>
    </div>}
    <section className="profile-group">
      <h2>Membership ID Card</h2>
      <MembershipIdCard user={user} booking={booking} />
    </section>
    {sections.map(([heading, fields]) => {
      const visible = fields.filter(([, value]) => value);
      return visible.length > 0 && <section className="profile-group" key={heading}>
        <h2>{heading}</h2>
        <dl className="profile-fields">{visible.map(([label, value]) => <div className="card profile-field" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </section>;
    })}
  </section>;
}
