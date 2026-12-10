import css from './Recovery.css?inline';
import background from './bg.jpg';
import { useMessage, usePasswords } from './hooks';
import { useState, useEffect, useRef } from 'react';
export default function Recovery(props) {
  const { notice, setNotice } = useMessage();
  const { visible, togglePass, setPassword, strength, strengthWidth } = usePasswords();
  const [step, goToStep] = useState(1);
  const [email, setEmail] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [code, setCode] = useState('');
  const section = useRef(null);
  useEffect(() => {
    if (!seconds || step !== 2) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds, step]);
  function issueCode() {
    setCode(String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000));
    setSeconds(60);
    for (const input of section.current.querySelectorAll('.otp-input')) input.value = '';
  }
  function handleSendOtp() {
    const input = section.current.querySelector('#resetEmail');
    if (!input.value || !input.reportValidity()) return setNotice('Enter a valid email.');
    setEmail(input.value); issueCode(); goToStep(2);
  }
  function handleResend() { if (!seconds) issueCode(); }
  function changeDigit(event) {
    const input = event.currentTarget;
    input.value = input.value.replace(/[^0-9]/g, '').slice(-1);
    if (input.value) input.nextElementSibling?.focus();
  }
  function pasteCode(event) {
    event.preventDefault();
    const digits = event.clipboardData.getData('text').replace(/[^0-9]/g, '');
    section.current.querySelectorAll('.otp-input').forEach((input, index) => { input.value = digits[index] || ''; });
  }
  function handleVerifyOtp() {
    const value = Array.from(section.current.querySelectorAll('.otp-input'), input => input.value).join('');
    if (value !== code) return setNotice('Enter the six-digit demo code.');
    goToStep(3);
  }
  function handleResetPassword() {
    const pass = section.current.querySelector('#newPassword').value;
    if (pass.length < 8 || pass !== section.current.querySelector('#confirmPassword').value) return setNotice('Use matching passwords of at least 8 characters.');
    goToStep(4);
  }
  return <div ref={section}>
<style>{css}</style><div style={{"position": "relative", "zIndex": "10000", "textAlign": "center", "background": "#241519", "color": "white", "padding": "6px"}}>Password recovery demo ? No email is sent or account password changed.</div>

<div className="bg-wrapper">
<img src={background} alt="Gym Background" />
<div className="bg-overlay"></div>
</div>

<div id="toast" className={'toast ' + (notice ? 'show info' : '')} role="status">
<i className="fa-solid fa-circle-check"></i>
<span id="toastMsg">{notice}</span>
</div>

<div className="main-container">

<div className="hero-section">
<div className="brand-icon">
<div className="bar"></div>
<div className="circle"></div>
<div className="bar"></div>
</div>
<h1 className="hero-title">
                DON'T<br />WORRY,<br /><span className="highlight">WE GOT YOU</span>
</h1>
<div className="hero-subtitle">
<p>Recover your account in a few simple steps and get back to crushing your workouts.</p>
</div>
<ul className="hero-features">
<li>
<i className="fa-solid fa-envelope"></i>
                    Enter your registered email
                </li>
<li>
<i className="fa-solid fa-shield-halved"></i>
                    Verify with a 6-digit OTP
                </li>
<li>
<i className="fa-solid fa-key"></i>
                    Create a new strong password
                </li>
</ul>
</div>

<div className="auth-wrapper">
<div className="auth-card">

<div className="logo-section">
<div className="logo-icon">
<div className="l-bar"></div>
<div className="l-circle"></div>
<div className="l-bar"></div>
</div>
<div className="logo-text">DREAM<span> FITNESS</span></div>
<div className="logo-tagline">Gym &amp; Fitness</div>
</div>

<div className="step-dots">
<div id="dot1" className={'dot' + (step === 1 ? ' active' : step > 1 ? ' done' : '')}></div>
<div id="dot2" className={'dot' + (step === 2 ? ' active' : step > 2 ? ' done' : '')}></div>
<div id="dot3" className={'dot' + (step === 3 ? ' active' : step > 3 ? ' done' : '')}></div>
</div>

<div id="panel1" className={'step-panel' + (step === 1 ? ' active' : '')}>
<div className="icon-header">
<div className="icon-circle">
<i className="fa-solid fa-lock"></i>
</div>
<h2>Forgot Password?</h2>
<p>No worries! Enter the email linked to your account and we'll send you a verification code.</p>
</div>
<div className="input-group">
<label>Email Address</label>
<i className="fa-regular fa-envelope icon"></i>
<input type="email" id="resetEmail" placeholder="john@example.com" required name="resetEmail" />
</div>
<button className="btn btn-primary" id="sendOtpBtn" onClick={event => { event.preventDefault(); handleSendOtp(); }}>
<span>Send Verification Code</span>
<div className="arrow-icon">
<i className="fa-solid fa-paper-plane"></i>
</div>
</button>
<button className="btn btn-secondary" onClick={event => { event.preventDefault(); location.hash='login'; }}>
<i className="fa-solid fa-arrow-left"></i>
<span>Back to Login</span>
</button>
</div>

<div id="panel2" className={'step-panel' + (step === 2 ? ' active' : '')}>
<div className="icon-header">
<div className="icon-circle">
<i className="fa-solid fa-shield-halved"></i>
</div>
<h2>Verify OTP</h2>
<p>Use the demo code below for<br /><span className="email-display" id="displayEmail">{email} ? Demo code: {code}</span></p>
</div>
<div className="otp-container" id="otpContainer">
<input type="text" className="otp-input" maxLength="1" data-index="0" inputMode="numeric" autoComplete="one-time-code" onChange={event => changeDigit(event)} onPaste={event => pasteCode(event)} />
<input type="text" className="otp-input" maxLength="1" data-index="1" inputMode="numeric" onChange={event => changeDigit(event)} onPaste={event => pasteCode(event)} />
<input type="text" className="otp-input" maxLength="1" data-index="2" inputMode="numeric" onChange={event => changeDigit(event)} onPaste={event => pasteCode(event)} />
<input type="text" className="otp-input" maxLength="1" data-index="3" inputMode="numeric" onChange={event => changeDigit(event)} onPaste={event => pasteCode(event)} />
<input type="text" className="otp-input" maxLength="1" data-index="4" inputMode="numeric" onChange={event => changeDigit(event)} onPaste={event => pasteCode(event)} />
<input type="text" className="otp-input" maxLength="1" data-index="5" inputMode="numeric" onChange={event => changeDigit(event)} onPaste={event => pasteCode(event)} />
</div>
<div className="resend-row">
<span>Didn't get the code? </span>
<a id="resendLink" onClick={event => { event.preventDefault(); handleResend(); }} className={seconds ? 'disabled' : ''}>Resend</a>
<span className="timer-text" id="timerText">{seconds}</span>
</div>
<button className="btn btn-primary" id="verifyOtpBtn" onClick={event => { event.preventDefault(); handleVerifyOtp(); }}>
<span>Verify Code</span>
<div className="arrow-icon">
<i className="fa-solid fa-arrow-right"></i>
</div>
</button>
<button className="btn btn-secondary" onClick={event => { event.preventDefault(); goToStep(1); }}>
<i className="fa-solid fa-arrow-left"></i>
<span>Change Email</span>
</button>
</div>

<div id="panel3" className={'step-panel' + (step === 3 ? ' active' : '')}>
<div className="icon-header">
<div className="icon-circle">
<i className="fa-solid fa-key"></i>
</div>
<h2>Reset Password</h2>
<p>Create a strong new password for your Dream Fitness Studio account.</p>
</div>
<div className="input-group">
<label>New Password</label>
<i className="fa-solid fa-lock icon"></i>
<input type={visible['newPassword'] ? 'text' : 'password'} id="newPassword" placeholder="Create a strong password" onChange={event => setPassword(event.target.value)} name="newPassword" />
<button type="button" className="toggle-password" onClick={event => { event.preventDefault(); togglePass('newPassword'); }}>
<i className="fa-regular fa-eye-slash"></i>
</button>
</div>
<div className="password-strength" id="strengthBar" style={{display: strength ? 'block' : 'none'}}>
<div className="bar" id="strengthLevel" style={{width: strengthWidth + '%', background: 'var(--primary, #e33)'}}></div>
</div>
<div className="strength-text" id="strengthText">{strength}</div>
<div className="input-group" style={{"marginTop": "10px"}}>
<label>Confirm New Password</label>
<i className="fa-solid fa-shield-halved icon"></i>
<input type={visible['confirmPassword'] ? 'text' : 'password'} id="confirmPassword" placeholder="Re-enter new password" name="confirmPassword" />
<button type="button" className="toggle-password" onClick={event => { event.preventDefault(); togglePass('confirmPassword'); }}>
<i className="fa-regular fa-eye-slash"></i>
</button>
</div>
<button className="btn btn-primary" id="resetBtn" onClick={event => { event.preventDefault(); handleResetPassword(); }}>
<span>Reset Password</span>
<div className="arrow-icon">
<i className="fa-solid fa-check"></i>
</div>
</button>
</div>

<div id="panelSuccess" className={'step-panel' + (step === 4 ? ' active' : '')}>
<div className="icon-header" style={{"marginBottom": "0"}}>
<div className="success-icon">
<i className="fa-solid fa-check"></i>
</div>
<h2>Password Reset! 🎉</h2>
<p style={{"marginBottom": "28px"}}>Password reset demo completed.<br />Sign in with your existing password.</p>
</div>
<button className="btn btn-primary" onClick={event => { event.preventDefault(); location.hash='login'; }}>
<span>Go to Login</span>
<div className="arrow-icon">
<i className="fa-solid fa-right-to-bracket"></i>
</div>
</button>
</div>

<div className="switch-form" style={{"marginTop": "10px"}}>
                    Remember your password? <a href="#login">Login Now</a>
</div>
</div>
</div>
</div>


</div>;
}
