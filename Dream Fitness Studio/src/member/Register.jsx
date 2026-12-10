import css from './Register.css?inline';
import background from './bg.jpg';
import { useMessage, usePasswords } from './hooks';
import { useState, useRef } from 'react';
import { passwordHash } from '../storage';
export default function Register(props) {
  const { saveUsers, admin } = props;
  const form = useRef(null);
  const { notice, setNotice } = useMessage();
  const { visible, togglePass, setPassword, strength, strengthWidth } = usePasswords();
  const [step, setStep] = useState(1);
  const [plan, setPlan] = useState('');
  const [goals, setGoals] = useState([]);
  const [busy, setBusy] = useState(false);
  const toggleGoal = goal => setGoals(list => list.includes(goal) ? list.filter(item => item !== goal) : [...list, goal]);
  function nextStep(current) {
    for (const input of form.current.querySelectorAll('#step' + current + ' input, #step' + current + ' select')) {
      if (!input.reportValidity()) return;
    }
    const data = new FormData(form.current);
    if (current === 1 && (data.get('regPassword').length < 8 || data.get('regPassword') !== data.get('regConfirm'))) {
      return setNotice('Use at least 8 characters and matching passwords.');
    }
    setStep(current + 1);
  }
  const prevStep = current => setStep(current - 1);
  async function handleSubmit() {
    if (busy) return;
    const data = new FormData(form.current);
    if (!plan || !data.has('termsCheck')) return setNotice('Choose a plan and accept the terms to continue.');
    setBusy(true);
    try {
      const email = data.get('email').trim().toLowerCase();
      const salt = crypto.randomUUID();
      const hash = await passwordHash(data.get('regPassword'), salt);
      const users = JSON.parse(localStorage.getItem('dream-fitness:users') || '[]');
      if (users.some(member => member.email === email) || email === admin.email) return setNotice('This email is already registered.');
      const profile = { goals, preferredPlan: plan };
      for (const key of ['phone','dob','gender','height','weight','fitnessLevel','emergencyName','emergencyPhone','medicalNotes']) profile[key] = data.get(key);
      saveUsers([...users, { name: [data.get('firstName').trim(), data.get('lastName').trim()].join(' '), email, salt, hash, profile }]);
      setStep(4);
    } catch { setNotice('Could not create the account. Check your browser storage.'); }
    finally { setBusy(false); }
  }
  return <>
<style>{css}</style>

<div className="bg-wrapper">
<img src={background} alt="Gym Background" />
<div className="bg-overlay"></div>
</div>

<div id="toast" className={'toast ' + (notice ? 'show info' : '')} role="status">
<i className="fa-solid fa-circle-check"></i>
<span id="toastMsg">{notice}</span>
</div>

<div className="page-container">

<div className="page-header">
<div className="logo-icon">
<div className="l-bar"></div>
<div className="l-circle"></div>
<div className="l-bar"></div>
</div>
<div className="logo-text">DREAM<span> FITNESS</span></div>
<h1>Join the Movement</h1>
<p>Create your account and start your fitness journey</p>
</div>

<div className="stepper">
<div data-step="1" className={'step' + (step === 1 ? ' active' : step > 1 ? ' done' : '')}>
<div className="step-circle">1</div>
<span className="step-label">Personal Info</span>
</div>
<div id="line1" className={'step-line' + (step > 1 ? ' filled' : '')}><div className="fill"></div></div>
<div data-step="2" className={'step' + (step === 2 ? ' active' : step > 2 ? ' done' : '')}>
<div className="step-circle">2</div>
<span className="step-label">Fitness Profile</span>
</div>
<div id="line2" className={'step-line' + (step > 2 ? ' filled' : '')}><div className="fill"></div></div>
<div data-step="3" className={'step' + (step === 3 ? ' active' : step > 3 ? ' done' : '')}>
<div className="step-circle">3</div>
<span className="step-label">Choose Plan</span>
</div>
</div>

<div className="form-card">
<form ref={form} id="registerForm" onSubmit={event => event.preventDefault()} autoComplete="off">

<div id="step1" className={'form-step' + (step === 1 ? ' active' : '')}>
<h3 className="step-title">Personal Information</h3>
<p className="step-subtitle">Let's start with your basic details</p>
<div className="form-row">
<div className="input-group">
<label>First Name</label>
<i className="fa-regular fa-user icon"></i>
<input type="text" id="firstName" placeholder="John" required name="firstName" />
</div>
<div className="input-group">
<label>Last Name</label>
<i className="fa-regular fa-user icon"></i>
<input type="text" id="lastName" placeholder="Doe" required name="lastName" />
</div>
</div>
<div className="form-row">
<div className="input-group">
<label>Email Address</label>
<i className="fa-regular fa-envelope icon"></i>
<input type="email" id="email" placeholder="john@example.com" required name="email" />
</div>
<div className="input-group">
<label>Phone Number</label>
<i className="fa-solid fa-phone icon"></i>
<input type="tel" id="phone" placeholder="+91 98765 43210" required name="phone" />
</div>
</div>
<div className="form-row">
<div className="input-group">
<label>Date of Birth</label>
<i className="fa-regular fa-calendar icon"></i>
<input type="date" id="dob" required name="dob" />
</div>
<div className="input-group">
<label>Gender</label>
<i className="fa-solid fa-venus-mars icon"></i>
<select defaultValue="" id="gender" required name="gender">
<option value="" disabled>Select Gender</option>
<option value="male">Male</option>
<option value="female">Female</option>
<option value="other">Other</option>
<option value="prefer-not">Prefer not to say</option>
</select>
</div>
</div>
<div className="form-row">
<div className="input-group">
<label>Password</label>
<i className="fa-solid fa-lock icon"></i>
<input type={visible['regPassword'] ? 'text' : 'password'} id="regPassword" placeholder="Create a strong password" required onChange={event => setPassword(event.target.value)} name="regPassword" />
<button type="button" className="toggle-password" onClick={event => { event.preventDefault(); togglePass('regPassword'); }}>
<i className="fa-regular fa-eye-slash"></i>
</button>
</div>
<div className="input-group">
<label>Confirm Password</label>
<i className="fa-solid fa-shield-halved icon"></i>
<input type={visible['regConfirm'] ? 'text' : 'password'} id="regConfirm" placeholder="Re-enter password" required name="regConfirm" />
<button type="button" className="toggle-password" onClick={event => { event.preventDefault(); togglePass('regConfirm'); }}>
<i className="fa-regular fa-eye-slash"></i>
</button>
</div>
</div>
<div className="password-strength" id="strengthBar" style={{display: strength ? 'block' : 'none'}}>
<div className="bar" id="strengthLevel" style={{width: strengthWidth + '%', background: 'var(--primary, #e33)'}}></div>
</div>
<div className="strength-text" id="strengthText">{strength}</div>

<div className="divider">
<span>or sign up with</span>
</div>
<div className="social-buttons">
<button type="button" className="social-btn" title="Google" onClick={event => { event.preventDefault(); setNotice('Use your studio email and password.'); }}>
<i className="fa-brands fa-google"></i>
</button>
<button type="button" className="social-btn" title="Facebook" onClick={event => { event.preventDefault(); setNotice('Use your studio email and password.'); }}>
<i className="fa-brands fa-facebook-f"></i>
</button>
<button type="button" className="social-btn" title="Apple" onClick={event => { event.preventDefault(); setNotice('Use your studio email and password.'); }}>
<i className="fa-brands fa-apple"></i>
</button>
</div>
<div className="btn-row">
<button type="button" className="btn btn-next" onClick={event => { event.preventDefault(); nextStep(1); }}>
<span>Next Step</span>
<i className="fa-solid fa-arrow-right"></i>
</button>
</div>
<div className="switch-form" style={{"marginTop": "20px"}}>
                        Already have an account? <a href="#login">Login Now</a>
</div>
</div>

<div id="step2" className={'form-step' + (step === 2 ? ' active' : '')}>
<h3 className="step-title">Fitness Profile</h3>
<p className="step-subtitle">Tell us about your fitness level and goals</p>
<div className="form-row">
<div className="input-group">
<label>Height (cm)</label>
<i className="fa-solid fa-ruler-vertical icon"></i>
<input type="number" id="height" placeholder="175" min="100" max="250" name="height" />
</div>
<div className="input-group">
<label>Weight (kg)</label>
<i className="fa-solid fa-weight-scale icon"></i>
<input type="number" id="weight" placeholder="70" min="30" max="300" name="weight" />
</div>
</div>
<div className="input-group">
<label>Fitness Level</label>
<i className="fa-solid fa-dumbbell icon"></i>
<select defaultValue="" id="fitnessLevel" name="fitnessLevel">
<option value="" disabled>Select your fitness level</option>
<option value="beginner">Beginner — Just getting started</option>
<option value="intermediate">Intermediate — Workout regularly</option>
<option value="advanced">Advanced — Experienced athlete</option>
<option value="pro">Pro — Competitive / Professional</option>
</select>
</div>
<label style={{"fontSize": "0.78rem", "fontWeight": "500", "color": "var(--text-secondary)", "textTransform": "uppercase", "letterSpacing": "0.5px", "marginBottom": "10px", "display": "block"}}>
                        Fitness Goals <span style={{"color": "var(--text-muted)", "textTransform": "none"}}>(select all that apply)</span>
</label>
<div className="goal-grid" id="goalGrid">
<div onClick={event => { event.preventDefault(); toggleGoal('muscle'); }} className={'goal-chip' + (goals.includes('muscle') ? ' selected' : '')}>
<input type="checkbox" name="goals" value="muscle" checked={goals.includes('muscle')} readOnly />
<i className="fa-solid fa-dumbbell"></i> Build Muscle
                        </div>
<div onClick={event => { event.preventDefault(); toggleGoal('weight-loss'); }} className={'goal-chip' + (goals.includes('weight-loss') ? ' selected' : '')}>
<input type="checkbox" name="goals" value="weight-loss" checked={goals.includes('weight-loss')} readOnly />
<i className="fa-solid fa-fire-flame-curved"></i> Lose Weight
                        </div>
<div onClick={event => { event.preventDefault(); toggleGoal('endurance'); }} className={'goal-chip' + (goals.includes('endurance') ? ' selected' : '')}>
<input type="checkbox" name="goals" value="endurance" checked={goals.includes('endurance')} readOnly />
<i className="fa-solid fa-heart-pulse"></i> Improve Endurance
                        </div>
<div onClick={event => { event.preventDefault(); toggleGoal('flexibility'); }} className={'goal-chip' + (goals.includes('flexibility') ? ' selected' : '')}>
<input type="checkbox" name="goals" value="flexibility" checked={goals.includes('flexibility')} readOnly />
<i className="fa-solid fa-person-walking"></i> Flexibility
                        </div>
<div onClick={event => { event.preventDefault(); toggleGoal('strength'); }} className={'goal-chip' + (goals.includes('strength') ? ' selected' : '')}>
<input type="checkbox" name="goals" value="strength" checked={goals.includes('strength')} readOnly />
<i className="fa-solid fa-bolt"></i> Strength Training
                        </div>
<div onClick={event => { event.preventDefault(); toggleGoal('wellness'); }} className={'goal-chip' + (goals.includes('wellness') ? ' selected' : '')}>
<input type="checkbox" name="goals" value="wellness" checked={goals.includes('wellness')} readOnly />
<i className="fa-solid fa-spa"></i> General Wellness
                        </div>
</div>
<div className="input-group no-icon">
<label>Any Medical Conditions or Injuries? <span style={{"color": "var(--text-muted)"}}>(Optional)</span></label>
<textarea id="medicalNotes" placeholder="Let us know if you have any conditions we should be aware of..." name="medicalNotes"></textarea>
</div>
<div className="btn-row">
<button type="button" className="btn btn-back" onClick={event => { event.preventDefault(); prevStep(2); }}>
<i className="fa-solid fa-arrow-left"></i>
<span>Back</span>
</button>
<button type="button" className="btn btn-next" onClick={event => { event.preventDefault(); nextStep(2); }}>
<span>Next Step</span>
<i className="fa-solid fa-arrow-right"></i>
</button>
</div>
</div>

<div id="step3" className={'form-step' + (step === 3 ? ' active' : '')}>
<h3 className="step-title">Choose Your Plan</h3>
<p className="step-subtitle">Pick a membership that fits your lifestyle</p>
<div className="plan-grid">

<div onClick={event => { event.preventDefault(); setPlan('basic'); }} className={'plan-card' + (plan === 'basic' ? ' selected' : '')}>
<input type="radio" name="plan" value="basic" checked={plan === 'basic'} readOnly />
<div className="plan-icon"><i className="fa-solid fa-dumbbell"></i></div>
<div className="plan-name">Basic</div>
<div className="plan-duration">1 Month</div>
<div className="plan-price">₹999<small>/mo</small></div>
<ul className="plan-features">
<li><i className="fa-solid fa-check"></i> Gym floor access</li>
<li><i className="fa-solid fa-check"></i> Locker room</li>
<li><i className="fa-solid fa-check"></i> Free WiFi</li>
</ul>
</div>

<div onClick={event => { event.preventDefault(); setPlan('pro'); }} className={'plan-card popular' + (plan === 'pro' ? ' selected' : '')}>
<input type="radio" name="plan" value="pro" checked={plan === 'pro'} readOnly />
<div className="plan-icon"><i className="fa-solid fa-fire"></i></div>
<div className="plan-name">Pro</div>
<div className="plan-duration">6 Months</div>
<div className="plan-price">₹749<small>/mo</small></div>
<ul className="plan-features">
<li><i className="fa-solid fa-check"></i> All Basic features</li>
<li><i className="fa-solid fa-check"></i> Group classes</li>
<li><i className="fa-solid fa-check"></i> Diet consultation</li>
<li><i className="fa-solid fa-check"></i> 1 PT session/month</li>
</ul>
</div>

<div onClick={event => { event.preventDefault(); setPlan('elite'); }} className={'plan-card' + (plan === 'elite' ? ' selected' : '')}>
<input type="radio" name="plan" value="elite" checked={plan === 'elite'} readOnly />
<div className="plan-icon"><i className="fa-solid fa-crown"></i></div>
<div className="plan-name">Elite</div>
<div className="plan-duration">12 Months</div>
<div className="plan-price">₹599<small>/mo</small></div>
<ul className="plan-features">
<li><i className="fa-solid fa-check"></i> All Pro features</li>
<li><i className="fa-solid fa-check"></i> Unlimited PT sessions</li>
<li><i className="fa-solid fa-check"></i> Sauna &amp; spa</li>
<li><i className="fa-solid fa-check"></i> Priority booking</li>
<li><i className="fa-solid fa-check"></i> Guest passes</li>
</ul>
</div>
</div>
<div className="input-group">
<label>Emergency Contact Name</label>
<i className="fa-solid fa-user-shield icon"></i>
<input type="text" id="emergencyName" placeholder="Contact person's name" name="emergencyName" />
</div>
<div className="input-group">
<label>Emergency Contact Phone</label>
<i className="fa-solid fa-phone-volume icon"></i>
<input type="tel" id="emergencyPhone" placeholder="+91 98765 43210" name="emergencyPhone" />
</div>
<label className="terms-check">
<input type="checkbox" id="termsCheck" required name="termsCheck" />
<div className="checkmark"></div>
<span>I agree to the <a href="#">Terms of Service</a>, <a href="#">Privacy Policy</a>, and <a href="#">Gym Rules</a></span>
</label>
<div className="btn-row">
<button type="button" className="btn btn-back" onClick={event => { event.preventDefault(); prevStep(3); }}>
<i className="fa-solid fa-arrow-left"></i>
<span>Back</span>
</button>
<button type="button" className="btn btn-submit" id="submitBtn" disabled={busy} onClick={event => { event.preventDefault(); handleSubmit(); }}>
<span>Create Account</span>
<i className="fa-solid fa-check"></i>
</button>
</div>
</div>

<div id="stepSuccess" className={'form-step' + (step === 4 ? ' active' : '')}>
<div className="success-panel">
<div className="success-icon">
<i className="fa-solid fa-check"></i>
</div>
<h2>Welcome to Dream Fitness Studio! 🎉</h2>
<p>Your account has been created successfully.<br />Get ready to crush your fitness goals!</p>
<a href="#login" className="btn-login-redirect">
<i className="fa-solid fa-right-to-bracket"></i>
                            Go to Login
                        </a>
</div>
</div>
</form>
</div>
</div>


</>;
}
