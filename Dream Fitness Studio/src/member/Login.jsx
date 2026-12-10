import css from './Login.css?inline';
import background from './bg.jpg';
import { useMessage, usePasswords } from './hooks';
import { passwordHash } from '../storage';
export default function Login(props) {
  const { users, admin, onLogin } = props;
  const { visible, togglePass } = usePasswords();
  const { notice, setNotice } = useMessage();
  const remembered = localStorage.getItem('dream-fitness:rememberedEmail') || '';
  async function submitLogin(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = data.get('email').trim().toLowerCase();
    const password = data.get('loginPassword');
    try {
      const member = users.find(item => item.email === email);
      const isAdmin = email === admin.email && password === 'DreamAdmin123!';
      if (!isAdmin && (!member || await passwordHash(password, member.salt) !== member.hash)) {
        return setNotice('Email or password is incorrect.');
      }
      if (data.has('remember')) localStorage.setItem('dream-fitness:rememberedEmail', email);
      else localStorage.removeItem('dream-fitness:rememberedEmail');
      onLogin(email);
    } catch { setNotice('Could not sign in. Check your browser storage.'); }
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

<div className="main-container">

<div className="hero-section">
<div className="brand-icon">
<div className="bar"></div>
<div className="circle"></div>
<div className="bar"></div>
</div>
<h1 className="hero-title">
                STRONGER<br />THAN<br /><span className="highlight">YESTERDAY</span>
</h1>
<div className="hero-subtitle">
<p>Build Your Body</p>
<p>Build Your Mind</p>
<p>Be a Better You</p>
</div>
</div>

<div className="auth-wrapper">
<div className="auth-card" id="authCard">

<div className="form-panel active" id="loginPanel">
<div className="logo-section">
<div className="logo-icon">
<div className="l-bar"></div>
<div className="l-circle"></div>
<div className="l-bar"></div>
</div>
<div className="logo-text">DREAM<span> FITNESS</span></div>
<div className="logo-tagline">Gym &amp; Fitness</div>
</div>
<div className="form-heading">
<h2>Welcome Back!</h2>
<p>Login to continue your fitness journey</p>
</div>
<form id="loginForm" onSubmit={submitLogin} autoComplete="off">
<div className="input-group">
<i className="fa-regular fa-envelope icon"></i>
<input type="email" autoComplete="username" placeholder="Email address" required name="email" defaultValue={remembered} />
</div>
<div className="input-group">
<i className="fa-solid fa-lock icon"></i>
<input type={visible['loginPassword'] ? 'text' : 'password'} id="loginPassword" placeholder="Password" required name="loginPassword" />
<button type="button" className="toggle-password" onClick={event => { event.preventDefault(); togglePass('loginPassword'); }}>
<i className="fa-regular fa-eye-slash"></i>
</button>
</div>
<div className="options-row">
<label className="remember-me">
<input type="checkbox" name="remember" defaultChecked={Boolean(remembered)} />
<div className="checkmark"></div>
                                Remember me
                            </label>
<a href="#forgot-password" className="forgot-link">Forgot Password?</a>
</div>
<button type="submit" className="btn-submit" id="loginBtn">
<span>Login</span>
<div className="arrow-icon">
<i className="fa-solid fa-arrow-right"></i>
</div>
</button>
</form>
<div className="divider">
<span>or continue with</span>
</div>
<div className="social-buttons">
<button className="social-btn" title="Google" onClick={event => { event.preventDefault(); setNotice('Use your studio email and password.'); }} type="button">
<i className="fa-brands fa-google"></i>
</button>
<button className="social-btn" title="Facebook" onClick={event => { event.preventDefault(); setNotice('Use your studio email and password.'); }} type="button">
<i className="fa-brands fa-facebook-f"></i>
</button>
<button className="social-btn" title="Apple" onClick={event => { event.preventDefault(); setNotice('Use your studio email and password.'); }} type="button">
<i className="fa-brands fa-apple"></i>
</button>
</div>
<div className="switch-form">
                        Don't have an account? <a href="#register">Register Now</a>
</div>
</div>


</div>
</div>
</div>


</>;
}
