import { useEffect, useRef, useState } from 'react';
import { useStoredState } from './storage';

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image'));
      img.onload = () => {
        const max = 600;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function readFileData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

export default function SupportChat({ memberEmail, memberName, role }) {
  const [messages, saveMessages] = useStoredState('chat:' + memberEmail, []);
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [error, setError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const listRef = useRef(null);
  const fileRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  useEffect(() => () => streamRef.current?.getTracks().forEach(track => track.stop()), []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOpen]);

  function stopCamera() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  async function openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      return setError('Camera is not supported in this browser.');
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = stream;
      setCameraOpen(true);
      setError('');
    } catch {
      setError('Could not access camera. Check browser permissions.');
    }
  }

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    try {
      const max = 600;
      const scale = Math.min(1, max / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      setAttachment({
        name: 'camera-photo.jpg',
        type: 'image/jpeg',
        dataUrl: canvas.toDataURL('image/jpeg', 0.8),
      });
      stopCamera();
    } catch {
      setError('Could not capture photo.');
    }
  }

  async function handleFileSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    try {
      if (file.type.startsWith('image/')) {
        const dataUrl = await compressImage(file);
        setAttachment({ name: file.name, type: 'image/jpeg', dataUrl });
      } else {
        if (file.size > 300 * 1024) {
          return setError('Please choose a file under 300 KB.');
        }
        const dataUrl = await readFileData(file);
        setAttachment({ name: file.name, type: file.type || 'application/octet-stream', dataUrl });
      }
    } catch {
      setError('Could not attach this file.');
    }
  }

  function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text && !attachment) return;
    try {
      const next = [
        ...messages,
        {
          id: crypto.randomUUID(),
          sender: role,
          text,
          attachment,
          time: new Date().toISOString(),
        },
      ];
      saveMessages(next);
      setDraft('');
      setAttachment(null);
      setError('');
    } catch {
      setError('Could not send message. Browser storage may be full.');
    }
  }

  return (
    <div className="support-chat">
      <div className="chat-thread" ref={listRef} role="log" aria-live="polite">
        {messages.length === 0 ? (
          <p className="chat-empty">
            {role === 'member'
              ? 'Have a question about your workout, diet, or membership? Send a message, photo, or file to Studio Admin below.'
              : `No messages from ${memberName} yet. Start the conversation below.`}
          </p>
        ) : (
          messages.map(msg => {
            const mine = msg.sender === role;
            const senderLabel = mine ? 'You' : msg.sender === 'admin' ? 'Studio Admin' : memberName;
            return (
              <div key={msg.id} className={'chat-bubble ' + (mine ? 'mine' : 'theirs')}>
                <div className="chat-meta">
                  <strong>{senderLabel}</strong>
                  <time>{new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
                </div>
                {msg.attachment && (
                  msg.attachment.type.startsWith('image/') ? (
                    <a href={msg.attachment.dataUrl} download={msg.attachment.name} title="Download image">
                      <img src={msg.attachment.dataUrl} alt={msg.attachment.name} className="chat-image" />
                    </a>
                  ) : (
                    <a href={msg.attachment.dataUrl} download={msg.attachment.name} className="chat-file-link">
                      <i className="fa-solid fa-file-arrow-down" aria-hidden="true" />
                      <span>{msg.attachment.name}</span>
                    </a>
                  )
                )}
                {msg.text && <p>{msg.text}</p>}
              </div>
            );
          })
        )}
      </div>
      {cameraOpen && (
        <div className="chat-camera">
          <video ref={videoRef} autoPlay playsInline muted />
          <div className="chat-camera-actions">
            <button type="button" className="button compact checkin-btn" onClick={capturePhoto}>
              <i className="fa-solid fa-circle-dot" aria-hidden="true" />
              <span>Capture</span>
            </button>
            <button type="button" className="calorie-edit" onClick={stopCamera}>Cancel</button>
          </div>
        </div>
      )}
      {attachment && (
        <div className="chat-attachment-preview">
          {attachment.type.startsWith('image/') && <img src={attachment.dataUrl} alt={attachment.name} />}
          <span>{attachment.name}</span>
          <button type="button" className="calorie-edit" onClick={() => setAttachment(null)} aria-label="Remove attachment">×</button>
        </div>
      )}
      {error && <p className="chat-error" role="status">{error}</p>}
      <form className="chat-form" onSubmit={sendMessage}>
        <input ref={fileRef} type="file" accept="image/*,.pdf,.doc,.docx,.txt,.csv" onChange={handleFileSelect} hidden />
        <button type="button" className="button secondary compact chat-attach-btn" onClick={() => fileRef.current?.click()} aria-label="Attach photo or file" title="Attach photo or file">
          <i className="fa-solid fa-paperclip" aria-hidden="true" />
        </button>
        <button type="button" className="button secondary compact chat-attach-btn" onClick={cameraOpen ? stopCamera : openCamera} aria-label={cameraOpen ? 'Close camera' : 'Take live photo'} title={cameraOpen ? 'Close camera' : 'Take live photo'}>
          <i className="fa-solid fa-camera" aria-hidden="true" />
        </button>
        <input
          type="text"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={role === 'member' ? 'Ask Studio Admin or attach a photo/file...' : `Reply to ${memberName}...`}
          maxLength={500}
          aria-label="Chat message"
        />
        <button type="submit" className="button compact checkin-btn" disabled={!draft.trim() && !attachment}>
          <i className="fa-solid fa-paper-plane" aria-hidden="true" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
