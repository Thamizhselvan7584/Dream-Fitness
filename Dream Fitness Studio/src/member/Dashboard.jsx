import ActivityLog, { weeklySplit, workoutForDate } from './ActivityLog';
import SupportChat from '../SupportChat';
import NotificationBell from './NotificationBell';
import { MembershipIdCard } from './Profile';
import { CalorieCard, WeeklyCalories } from './Calories';
import css from './Dashboard.css?inline';
import { useCallback, useMemo, useState } from 'react';
import { useStoredState } from '../storage';
import { useMessage } from './hooks';
function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
function attended(record) {
  return Boolean(record?.checkIn || record?.finished || (record?.done?.length ?? 0) >= 4);
}

const macroFoods = {
  protein: {
    label: 'Protein',
    unit: 'protein',
    color: 'var(--primary)',
    icon: 'fa-drumstick-bite',
    veg: [
      { name: 'Soya Chunks (Dry)', amount: 52, kcal: 345, note: 'per 100g' },
      { name: 'Moong Dal / Lentils (Dry)', amount: 24, kcal: 347, note: 'per 100g' },
      { name: 'Peanuts (Roasted)', amount: 25, kcal: 567, note: 'per 100g' },
      { name: 'Paneer', amount: 18, kcal: 265, note: 'per 100g' },
      { name: 'Greek Yogurt / Hung Curd', amount: 10, kcal: 97, note: 'per 100g' },
    ],
    nonVeg: [
      { name: 'Chicken Breast (Cooked)', amount: 31, kcal: 165, note: 'per 100g' },
      { name: 'Prawns / Shrimp', amount: 24, kcal: 99, note: 'per 100g' },
      { name: 'Fish (Salmon / Rohu)', amount: 20, kcal: 140, note: 'per 100g' },
      { name: 'Whole Eggs (Boiled)', amount: 13, kcal: 155, note: 'per 100g (~2 eggs)' },
      { name: 'Egg Whites', amount: 11, kcal: 52, note: 'per 100g (~3 whites)' },
    ],
  },
  carbs: {
    label: 'Carbohydrates',
    unit: 'carbs',
    color: 'var(--warning)',
    icon: 'fa-wheat-awn',
    veg: [
      { name: 'White / Brown Rice (Dry)', amount: 78, kcal: 360, note: 'per 100g' },
      { name: 'Rolled Oats', amount: 66, kcal: 389, note: 'per 100g' },
      { name: 'Whole Wheat Chapati', amount: 45, kcal: 240, note: 'per 100g' },
      { name: 'Banana', amount: 23, kcal: 89, note: 'per 100g' },
      { name: 'Sweet Potato (Boiled)', amount: 20, kcal: 86, note: 'per 100g' },
    ],
    nonVeg: [
      { name: 'Chicken & Rice Meal Bowl', amount: 28, kcal: 160, note: 'per 100g' },
      { name: 'Salmon & Quinoa Bowl', amount: 21, kcal: 175, note: 'per 100g' },
      { name: 'Egg & Whole Wheat Toast', amount: 24, kcal: 190, note: 'per 100g' },
      { name: 'Milk (Whole)', amount: 5, kcal: 61, note: 'per 100g' },
    ],
  },
  fiber: {
    label: 'Dietary Fiber',
    unit: 'fiber',
    color: '#10b981',
    icon: 'fa-seedling',
    veg: [
      { name: 'Chia / Flax Seeds', amount: 34, kcal: 486, note: 'per 100g' },
      { name: 'Moong Dal / Lentils (Dry)', amount: 16, kcal: 347, note: 'per 100g' },
      { name: 'Soya Chunks (Dry)', amount: 13, kcal: 345, note: 'per 100g' },
      { name: 'Rolled Oats', amount: 10, kcal: 389, note: 'per 100g' },
      { name: 'Broccoli / Spinach / Guava', amount: 5, kcal: 45, note: 'per 100g' },
    ],
    nonVeg: [
      { name: 'Whole Wheat Toast & Eggs', amount: 5, kcal: 190, note: 'per 100g' },
      { name: 'Chicken & Brown Rice Veggie Bowl', amount: 4, kcal: 155, note: 'per 100g' },
      { name: 'Fish & Steamed Broccoli Bowl', amount: 3.5, kcal: 135, note: 'per 100g' },
      { name: 'Egg & Oats Savory Bowl', amount: 6, kcal: 185, note: 'per 100g' },
    ],
  },
  fats: {
    label: 'Healthy Fats',
    unit: 'fats',
    color: 'var(--success)',
    icon: 'fa-droplet',
    veg: [
      { name: 'Walnuts', amount: 65, kcal: 654, note: 'per 100g' },
      { name: 'Almonds', amount: 50, kcal: 579, note: 'per 100g' },
      { name: 'Peanut Butter (Natural)', amount: 50, kcal: 588, note: 'per 100g' },
      { name: 'Chia / Flax Seeds', amount: 31, kcal: 486, note: 'per 100g' },
      { name: 'Avocado', amount: 15, kcal: 160, note: 'per 100g' },
    ],
    nonVeg: [
      { name: 'Ghee / Clarified Butter', amount: 99, kcal: 900, note: 'per 100g' },
      { name: 'Salmon (Atlantic)', amount: 13, kcal: 208, note: 'per 100g' },
      { name: 'Mackerel / Sardines', amount: 12, kcal: 205, note: 'per 100g' },
      { name: 'Whole Eggs (Boiled)', amount: 11, kcal: 155, note: 'per 100g (~2 eggs)' },
    ],
  },
};

const muscleGroups = [
  {
    name: 'Chest', subtitle: 'Upper, Mid & Lower Pecs', color: 'var(--primary)',
    exercises: [
      { name: 'Barbell Bench Press', meta: '4 × 8-10 reps • 65 kcal', tip: 'Retract shoulder blades, lower bar to mid-chest, drive feet into floor.', videoUrl: 'https://www.youtube.com/results?search_query=barbell+bench+press+proper+form+tutorial' },
      { name: 'Incline Dumbbell Press', meta: '3 × 10-12 reps • 55 kcal', tip: 'Set bench to 30°–45°, keep elbows at ~45° to target upper chest.', videoUrl: 'https://www.youtube.com/results?search_query=incline+dumbbell+press+proper+form' },
      { name: 'Cable Chest Flyes', meta: '3 × 12-15 reps • 45 kcal', tip: 'Slight bend in elbows, squeeze pecs together at the center.', videoUrl: 'https://www.youtube.com/results?search_query=cable+chest+fly+form+tutorial' },
      { name: 'Pec Deck Machine Fly', meta: '3 × 12-15 reps • 40 kcal', tip: 'Control the stretch on the way back and pause 1 second at peak contraction.', videoUrl: 'https://www.youtube.com/results?search_query=pec+deck+machine+fly+form' },
    ],
  },
  {
    name: 'Lat', subtitle: 'Width & Mid-Back Thickness', color: 'var(--success)',
    exercises: [
      { name: 'Wide-Grip Lat Pulldown', meta: '4 × 10-12 reps • 60 kcal', tip: 'Pull elbows down toward your hips, keep chest tall.', videoUrl: 'https://www.youtube.com/results?search_query=wide+grip+lat+pulldown+form' },
      { name: 'Pull-Ups', meta: '3 × 8-10 reps • 55 kcal', tip: 'Full hang at bottom, pull chin above bar without swinging.', videoUrl: 'https://www.youtube.com/results?search_query=pull+ups+proper+form+tutorial' },
      { name: 'Barbell Bent-Over Row', meta: '4 × 8-10 reps • 65 kcal', tip: 'Brace core, hinge at hips, row bar to lower ribs.', videoUrl: 'https://www.youtube.com/results?search_query=barbell+bent+over+row+form' },
      { name: 'Single-Arm Dumbbell Row', meta: '3 × 10 reps • 50 kcal', tip: 'Keep back flat and drive elbow back toward your hip.', videoUrl: 'https://www.youtube.com/results?search_query=single+arm+dumbbell+row+form' },
    ],
  },
  {
    name: 'Triceps', subtitle: 'Long, Lateral & Medial Heads', color: '#0ea5e9',
    exercises: [
      { name: 'Tricep Rope Pushdown', meta: '3 × 15 reps • 40 kcal', tip: 'Lock elbows at your sides and spread the rope at the bottom.', videoUrl: 'https://www.youtube.com/results?search_query=tricep+rope+pushdown+form' },
      { name: 'Overhead Tricep Extension', meta: '3 × 12 reps • 35 kcal', tip: 'Keep upper arms close to ears for a deep long-head stretch.', videoUrl: 'https://www.youtube.com/results?search_query=overhead+tricep+extension+form' },
      { name: 'Weighted Dips', meta: '3 × 10 reps • 50 kcal', tip: 'Stay upright to emphasize triceps, lower to 90° elbow bend.', videoUrl: 'https://www.youtube.com/results?search_query=tricep+dips+proper+form' },
      { name: 'EZ-Bar Skull Crushers', meta: '3 × 10-12 reps • 40 kcal', tip: 'Lower bar behind forehead with controlled tempo.', videoUrl: 'https://www.youtube.com/results?search_query=ez+bar+skull+crushers+form' },
    ],
  },
  {
    name: 'Biceps', subtitle: 'Peak & Brachialis', color: '#8b5cf6',
    exercises: [
      { name: 'Barbell Bicep Curls', meta: '3 × 10-12 reps • 35 kcal', tip: 'Keep elbows pinned, avoid swinging torso.', videoUrl: 'https://www.youtube.com/results?search_query=barbell+bicep+curl+form' },
      { name: 'Hammer Curls', meta: '3 × 12 reps • 35 kcal', tip: 'Neutral grip targets brachialis and forearms.', videoUrl: 'https://www.youtube.com/results?search_query=hammer+curls+proper+form' },
      { name: 'Preacher Curls', meta: '3 × 12 reps • 35 kcal', tip: 'Control the eccentric all the way down without locking elbows.', videoUrl: 'https://www.youtube.com/results?search_query=preacher+curl+proper+form' },
      { name: 'Incline Dumbbell Curls', meta: '3 × 12 reps • 30 kcal', tip: 'Let arms hang behind torso for maximum bicep stretch.', videoUrl: 'https://www.youtube.com/results?search_query=incline+dumbbell+curl+form' },
    ],
  },
  {
    name: 'Shoulders', subtitle: 'Front, Side & Rear Delts', color: 'var(--warning)',
    exercises: [
      { name: 'Overhead Shoulder Press', meta: '4 × 8-10 reps • 50 kcal', tip: 'Brace glutes and core, press straight overhead.', videoUrl: 'https://www.youtube.com/results?search_query=overhead+shoulder+press+form' },
      { name: 'Dumbbell Lateral Raises', meta: '3 × 15 reps • 30 kcal', tip: 'Lead with elbows up to shoulder height, light controlled weight.', videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+lateral+raise+form' },
      { name: 'Arnold Press', meta: '3 × 12 reps • 45 kcal', tip: 'Rotate palms smoothly from facing you to facing forward.', videoUrl: 'https://www.youtube.com/results?search_query=arnold+press+proper+form' },
      { name: 'Cable Face Pulls', meta: '3 × 15 reps • 30 kcal', tip: 'Pull rope toward forehead and externally rotate shoulders.', videoUrl: 'https://www.youtube.com/results?search_query=cable+face+pulls+form' },
    ],
  },
  {
    name: 'Legs', subtitle: 'Quads, Hamstrings & Calves', color: '#10b981',
    exercises: [
      { name: 'Barbell Back Squat', meta: '4 × 8-10 reps • 80 kcal', tip: 'Knees track over toes, hit parallel depth with braced core.', videoUrl: 'https://www.youtube.com/results?search_query=barbell+back+squat+form' },
      { name: 'Romanian Deadlift', meta: '4 × 10 reps • 70 kcal', tip: 'Push hips back, keep bar close to shins until hamstring stretch.', videoUrl: 'https://www.youtube.com/results?search_query=romanian+deadlift+form' },
      { name: 'Leg Press', meta: '3 × 12 reps • 55 kcal', tip: 'Do not lock knees at the top, keep lower back flat on pad.', videoUrl: 'https://www.youtube.com/results?search_query=leg+press+proper+form' },
      { name: 'Standing Calf Raises', meta: '4 × 15-20 reps • 30 kcal', tip: 'Pause at the bottom stretch and squeeze at the top.', videoUrl: 'https://www.youtube.com/results?search_query=standing+calf+raises+form' },
    ],
  },
];

export default function Dashboard(props) {
  const { user, booking, signOut, theme, onToggleTheme } = props;
  const { notice, setNotice } = useMessage();
  const [tab, setTab] = useState(() => sessionStorage.getItem('dashboardTab') || 'overview');
  const [lastTab, setLastTab] = useState('overview');
  const [selectedWorkoutDay, setSelectedWorkoutDay] = useState('Monday');
  const [activeMusclePage, setActiveMusclePage] = useState(null);
  const [nutriPrefs, saveNutriPrefs] = useStoredState('nutrition:' + user.email, {
    weight: String(user.profile?.weight || 70),
    fat: '18',
    goal: 'maintain',
  });
  const nutriWeight = nutriPrefs.weight;
  const nutriFat = nutriPrefs.fat;
  const nutriGoal = nutriPrefs.goal;
  const setNutriWeight = weight => saveNutriPrefs({ ...nutriPrefs, weight });
  const setNutriFat = fat => saveNutriPrefs({ ...nutriPrefs, fat });
  const setNutriGoal = goal => saveNutriPrefs({ ...nutriPrefs, goal });
  const calcWeight = Math.max(25, Number(nutriWeight) || 70);
  const calcFat = Math.min(60, Math.max(3, Number(nutriFat) || 18));
  const calcLeanMass = calcWeight * (1 - calcFat / 100);
  const calcBmr = Math.round(370 + 21.6 * calcLeanMass);
  const calcOffset = nutriGoal === 'loss' ? -400 : nutriGoal === 'gain' ? 300 : 0;
  const calculatedCalories = Math.max(1200, Math.round(calcBmr * 1.55 + calcOffset));
  const [bfGender, setBfGender] = useState(user.profile?.gender?.toLowerCase() === 'female' ? 'female' : 'male');
  const [bfHeight, setBfHeight] = useState(String(user.profile?.height || 175));
  const [bfNeck, setBfNeck] = useState('38');
  const [bfWaist, setBfWaist] = useState('85');
  const [bfHip, setBfHip] = useState('95');
  const [activeMacro, setActiveMacro] = useState(null);
  const [foodFilter, setFoodFilter] = useState('all');
  const [expandedMeal, setExpandedMeal] = useState(null);
  const [menu, setMenu] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const today = dateKey(new Date());
  const [chosenDate, setChosenDate] = useState('');
  const day = chosenDate || today;
  const dayWorkout = useMemo(() => workoutForDate(day), [day]);
  const exerciseCount = dayWorkout.exercises.length;
  const month = day.slice(0, 7);
  const [year, monthNumber] = month.split('-').map(Number);
  const monthStart = new Date(year, monthNumber - 1, 1);
  const monthDays = new Date(year, monthNumber, 0).getDate();
  const [records, saveRecords] = useStoredState('routine:' + user.email, {});
  const [burnTarget, saveBurnTarget] = useStoredState('calorie-target:' + user.email, 500);
  const startWeight = Number(user.profile?.weight) || null;
  const done = records[day]?.done || [];
  const routineComplete = Boolean(records[day]?.finished || done.length === exerciseCount);
  const progress = Math.round(done.length / exerciseCount * 100);
  const daysAttended = useMemo(() => Object.entries(records).filter(([key, record]) => key.startsWith(month + '-') && attended(record)).length, [records, month]);
  const totalDaysAttended = useMemo(() => Object.values(records).filter(attended).length, [records]);
  const attendancePct = Math.round(daysAttended / 26 * 100);
  const dateLabel = new Date(day + 'T12:00:00').toLocaleDateString(undefined, {day:'numeric',month:'short',year:'numeric'});
  const streakDate = new Date();
  if (!attended(records[today])) streakDate.setDate(streakDate.getDate() - 1);
  let streak = 0;
  while (attended(records[dateKey(streakDate)])) {
    streak++;
    streakDate.setDate(streakDate.getDate() - 1);
  }
  const updateDay = useCallback((key, change) => {
    try { saveRecords({ ...records, [key]: { ...records[key], ...change } }); return true; }
    catch { setNotice('Could not save this entry. Check browser storage.'); return false; }
  }, [records, saveRecords, setNotice]);
  const [water, setWater] = useState(2.5);
  const waterPct = Math.min(100, Math.round(water / 3.5 * 100));
  const addWater = useCallback(amount => setWater(value => Math.min(4.5, value + amount)), []);
  const toggleExercise = useCallback(index => updateDay(day, { finished: false, done: done.includes(index) ? done.filter(item => item !== index) : [...done, index] }), [day, done, updateDay]);
  const switchTab = useCallback(next => {
    setTab(prev => {
      if (prev !== 'chat' && next === 'chat') setLastTab(prev);
      return next;
    });
    sessionStorage.setItem('dashboardTab', next);
    setMenu(false);
  }, []);
  return <>
<style>{css}</style>

<div className="ambient-glow"></div>
<div className="ambient-glow-2"></div>

<div id="toast" className={'toast ' + (notice ? 'show info' : '')} role="status">
<i className="fa-solid fa-circle-check"></i>
<span id="toastMsg">{notice}</span>
</div>

{menu && <button className="drawer-shade" aria-label="Close navigation" onClick={() => setMenu(false)} />}
<aside id="sidebar" className={'sidebar' + (menu ? ' open' : '')}>
<div className="sidebar-logo">
<button className="drawer-close" aria-label="Close navigation" onClick={() => setMenu(false)}>×</button>
<div className="logo-bars">
<div className="bar"></div>
<div className="circle"></div>
<div className="bar"></div>
</div>
<div className="logo-text">DREAM<span> FITNESS</span></div>
</div>
<ul className="sidebar-menu">
<li className="menu-label">Menu</li>
<li data-tab="overview" className={'menu-item' + (tab === 'overview' ? ' active' : '')}>
<a href="#" onClick={event => { event.preventDefault(); switchTab('overview'); }}>
<i className="fa-solid fa-chart-pie"></i>
<span>Overview</span>
</a>
</li>
<li data-tab="workouts" className={'menu-item' + (tab === 'workouts' ? ' active' : '')}>
<a href="#" onClick={event => { event.preventDefault(); switchTab('workouts'); }}>
<i className="fa-solid fa-dumbbell"></i>
<span>Workouts</span>
<span className="menu-badge">Today</span>
</a>
</li>
<li data-tab="nutrition" className={'menu-item' + (tab === 'nutrition' ? ' active' : '')}>
<a href="#" onClick={event => { event.preventDefault(); switchTab('nutrition'); }}>
<i className="fa-solid fa-bowl-food"></i>
<span>Nutrition</span>
</a>
</li>
<li data-tab="classes" className={'menu-item' + (tab === 'classes' ? ' active' : '')}>
<a href="#" onClick={event => { event.preventDefault(); switchTab('classes'); }}>
<i className="fa-solid fa-calendar-check"></i>
<span>Classes &amp; PT</span>
</a>
</li>
<li data-tab="membership" className={'menu-item' + (tab === 'membership' ? ' active' : '')}>
<a href="#" onClick={event => { event.preventDefault(); switchTab('membership'); }}>
<i className="fa-solid fa-id-card"></i>
<span>Membership</span>
</a>
</li>
<li data-tab="chat" className={'menu-item' + (tab === 'chat' ? ' active' : '')}>
<a href="#" onClick={event => { event.preventDefault(); switchTab('chat'); }}>
<i className="fa-solid fa-comments"></i>
<span>Chat with Admin</span>
</a>
</li>
</ul>

<div className="sidebar-footer">
<a className="profile-link" href="#profile" aria-label="Open my profile">
<div className="user-avatar">{user.profile?.photo ? <img src={user.profile.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'inherit'}} /> : user.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('')}<div className="online-dot"></div>
</div>
<div className="user-info">
<div className="user-name">{user.name}</div>
<div className="user-tier"><i className="fa-solid fa-crown"></i>{booking?.plan || ' Member'}</div>
</div>
</a>
<button className="logout-btn" title="Logout" onClick={event => { event.preventDefault(); signOut(); }}>
<i className="fa-solid fa-power-off"></i>
</button>
</div>
</aside>

<div className="main-wrapper">

<header className="top-navbar">
<div className="nav-left">
<button className="menu-toggle" id="menuToggle" aria-label="Open navigation" aria-controls="sidebar" aria-expanded={menu} onClick={event => { event.preventDefault(); setMenu(!menu); }}>
<i className="fa-solid fa-bars"></i>
</button>
<a className="mobile-brand" href="#dashboard" onClick={event => { event.preventDefault(); switchTab('overview'); }}>
<span className="mobile-brand-mark" aria-hidden="true">DF</span>
<span className="mobile-brand-name">{'Hello, ' + user.name + '!'}</span>
</a>
<div className="greeting">
<h2>{'Hello, ' + user.name + '!'}</h2>
<p>Ready to crush today's workout? Let's go!</p>
</div>
</div>
<div className="nav-right">
<button type="button" className="theme-toggle-btn" onClick={onToggleTheme}
  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
  <i className={'fa-solid ' + (theme === 'dark' ? 'fa-sun' : 'fa-moon')} aria-hidden="true"></i>
  <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
</button>
<NotificationBell user={user} booking={booking} onOpenChat={() => switchTab('chat')} />
<div className="streak-pill">
<i className="fa-solid fa-fire"></i>
<span>{totalDaysAttended} Day Streak</span>
</div>

</div>
</header>

<main className="dashboard-content">

{tab === 'overview' && (
<div id="tab-overview" className="tab-panel active">

<div className="hero-banner">
<div className="banner-text">
<h3><span>{dateLabel}</span> WORKOUT</h3>
<p>{done.length} of {exerciseCount} exercises completed. {routineComplete && 'Session finished.'}</p>
</div>
<div className="banner-stats">
<div className="banner-stat-box">
<div className="num">{daysAttended}</div>
<div className="lbl">Days attended this month</div>
</div>
<div className="banner-stat-box">
<div className="num">{startWeight != null ? startWeight + ' kg' : '—'}</div>
<div className="lbl">Current Weight</div>
</div>
<div className="banner-stat-box">
<div className="num">{startWeight != null ? '0 kg' : '—'}</div>
<div className="lbl" style={{"color": "var(--success)"}}>Total Lost</div>
</div>
</div>
</div>

<div className="stats-grid">

<CalorieCard key={day} day={day} record={records[day]} dateLabel={dateLabel} targetCalories={Number(burnTarget) || 500} onSaveTarget={target => saveBurnTarget(target)} />
<div className="stat-card">
<div className="stat-header">
<span className="stat-title">Routine progress</span>
<div className="stat-icon icon-teal">
<i className="fa-solid fa-stopwatch"></i>
</div>
</div>
<div className="stat-value">{progress}%<small>{routineComplete ? ' · Finished' : ' · In progress'}</small></div>
<div className="stat-progress-bar">
<div className="fill fill-teal" style={{width: progress + '%'}}></div>
</div>
<div className="stat-footer">
<span>{dateLabel}</span>
<span style={{"color": "var(--success)"}}>{progress}%</span>
</div>
</div>

<div className="stat-card">
<div className="stat-header">
<span className="stat-title">Monthly Attendance</span>
<div className="stat-icon icon-orange">
<i className="fa-solid fa-calendar-days"></i>
</div>
</div>
<div className="stat-value">{daysAttended}<small>/ 26 Days</small></div>
<div className="stat-progress-bar">
<div className="fill fill-orange" style={{width: Math.min(100, attendancePct) + '%'}}></div>
</div>
<div className="stat-footer">
<span>Target: 26 Days</span>
<span style={{"color": "var(--warning)"}}>{attendancePct}%</span>
</div>
</div>

<div className="stat-card">
<div className="stat-header">
<span className="stat-title">Water Intake</span>
<div className="stat-icon icon-blue">
<i className="fa-solid fa-glass-water"></i>
</div>
</div>
<div className="stat-value" id="waterStatText">{water.toFixed(2)}<small>/ 3.5 L</small></div>
<div className="stat-progress-bar">
<div className="fill fill-blue" id="waterFillBar" style={{width: waterPct + '%'}}></div>
</div>
<div className="stat-footer">
<span>Target: 3.5 Litres</span>
<span id="waterPercent" style={{"color": "#48cae4"}}>{waterPct + '%'}</span>
</div>
</div>
</div>

<section className="dash-card attendance-calendar" aria-label="Monthly attendance calendar">
  <div className="card-title-row">
    <h3>Monthly attendance</h3>
    <input type="month" aria-label="Calendar month" value={month} max={today.slice(0,7)}
      onChange={event => {
        const value = event.target.value;
        if (value && value <= today.slice(0,7)) setChosenDate(value === today.slice(0,7) ? '' : value + '-01');
      }} />
  </div>
  <p>Select a day to view or update its routine. A check mark means the studio recorded your arrival or you finished the routine.</p>
  <div className="attendance-days">
    {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(label => <small key={label}>{label}</small>)}
    {Array.from({length: monthStart.getDay()}, (_, i) => <span key={'blank-' + i} />)}
    {Array.from({length: monthDays}, (_, i) => {
      const key = month + '-' + String(i + 1).padStart(2, '0');
      const present = attended(records[key]);
      return <button type="button" key={key} aria-label={key + (present ? ', attended' : '')}
        aria-pressed={key === day} disabled={key > today}
        onClick={() => setChosenDate(key === today ? '' : key)}>
        {i + 1} {present && <i className="fa-solid fa-check" aria-hidden="true" />}
      </button>;
    })}
  </div>
</section>
<div className="dashboard-grid">

<div className="grid-col">

<div className="dash-card">
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-dumbbell"></i>
<span>{day === today ? "Today's Routine" : 'Routine · ' + dateLabel}</span>
</div>
<span style={{"fontSize": "0.8rem", "color": "var(--text-muted)"}} id="completedCount">{done.length + ' of ' + exerciseCount + ' Completed'}</span>
</div>
<div className="workout-progress-header">
<div className="workout-info">
<h4>{dayWorkout.day} • {dayWorkout.title}</h4>
<p>{dayWorkout.focus}</p>
</div>
<div className="workout-badge" id="workoutPct">{progress + '% DONE'}</div>
</div>
<ul className="exercise-list">
{dayWorkout.exercises.map((ex, index) => (
  <li key={ex.name} onClick={event => { event.preventDefault(); toggleExercise(index); }} className={'exercise-item' + (done.includes(index) ? ' done' : '')}>
    <div className="ex-left">
      <div className="ex-check"><i className="fa-solid fa-check"></i></div>
      <div className="ex-details">
        <span className="ex-name">{ex.name}</span>
        <span className="ex-meta">{ex.meta}</span>
      </div>
    </div>
    <div className="ex-right">
      <span className="ex-rest">{ex.rest}</span>
      <a
        className="ex-video-btn"
        href={'https://www.youtube.com/results?search_query=' + encodeURIComponent(ex.name + ' proper form tutorial')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={'Watch video for ' + ex.name}
        onClick={event => event.stopPropagation()}
      >
        <i className="fa-solid fa-circle-play" aria-hidden="true" />
        <span>Video</span>
      </a>
    </div>
  </li>
))}
</ul>
<button type="button" className="checkin-btn" style={{marginTop: '1rem'}}
  disabled={!done.length || routineComplete}
  onClick={() => updateDay(day, { finished: true })}>
  {routineComplete ? 'Session finished' : 'Finish routine for this day'}
</button>

</div>

<ActivityLog key={day} entries={records[day]?.activities || {}} profileWeight={user.profile?.weight}
  dateLabel={dateLabel} onSave={activities => updateDay(day, { activities })} />
<WeeklyCalories day={day} records={records} dateKey={dateKey} />
</div>
<div className="grid-col">

<div className="dash-card">
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-droplet" style={{"color": "#48cae4"}}></i>
<span>Hydration</span>
</div>
<span style={{"fontSize": "0.78rem", "color": "#48cae4"}}>Goal: 3.5L</span>
</div>
<div className="water-card-body">
<div className="water-meter">
<svg viewBox="0 0 100 100">
<circle className="water-bg-circle" cx="50" cy="50" r="40"></circle>
<circle className="water-fill-circle" id="waterCircle" cx="50" cy="50" r="40" style={{strokeDashoffset: 251.2 * (1 - waterPct / 100)}}></circle>
</svg>
<div className="water-text">
<span className="val" id="waterValDisplay">{water.toFixed(2)}</span>
<span className="unit">LITRES</span>
</div>
</div>
<div className="water-controls">
<p className="water-target-info">Stay hydrated to maximize muscle recovery!</p>
<div className="water-btn-group">
<button className="water-btn" onClick={event => { event.preventDefault(); addWater(0.25); }}>+250ml</button>
<button className="water-btn" onClick={event => { event.preventDefault(); addWater(0.50); }}>+500ml</button>
<button className="water-btn" style={{"color": "var(--text-muted)", "borderColor": "var(--input-border)"}} onClick={event => { event.preventDefault(); setWater(0); }}>Reset</button>
</div>
</div>
</div>
</div>

<div className="membership-badge-card">
<div className="plan-header-row">
<div>
<div className="plan-name-lg">Pro Membership</div>
<div className="plan-expiry">Valid till Nov 28, 2026 (26 days left)</div>
</div>
<span className="plan-tag">Active</span>
</div>
<ul className="plan-perks">
<li><i className="fa-solid fa-check"></i> Unlimited Gym Access</li>
<li><i className="fa-solid fa-check"></i> Group Fitness Classes</li>
<li><i className="fa-solid fa-check"></i> Locker &amp; Shower Facilities</li>
<li><i className="fa-solid fa-check"></i> Free Diet Consultation</li>
</ul>
<button type="button" className="upgrade-btn" onClick={() => switchTab('membership')}>View membership pass</button>
</div>
</div>
</div>
</div>

)}

{tab === 'workouts' && (
<div id="tab-workouts" className="tab-panel active">
{activeMusclePage ? (() => {
  const activeGroup = muscleGroups.find(group => group.name === activeMusclePage) || muscleGroups[0];
  return (
    <div className="dash-card">
      <div className="muscle-page-header">
        <button type="button" className="calorie-edit" onClick={() => setActiveMusclePage(null)}>
          <i className="fa-solid fa-arrow-left" aria-hidden="true" style={{marginRight: '8px'}} />
          Back to Workouts
        </button>
        <div>
          <h3 style={{color: activeGroup.color, margin: 0}}>{activeGroup.name} Workouts &amp; Training Videos</h3>
          <p style={{color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0'}}>{activeGroup.subtitle} • {activeGroup.exercises.length} Exercises</p>
        </div>
      </div>
      <div className="workout-video-grid">
        {activeGroup.exercises.map((ex, idx) => (
          <article className="workout-video-card" key={ex.name}>
            <div className="video-thumb">
              <i className="fa-solid fa-play-circle" aria-hidden="true" />
              <span>Training Video #{idx + 1}</span>
            </div>
            <div className="workout-video-body">
              <h4>{ex.name}</h4>
              <p className="ex-meta">{ex.meta}</p>
              <p className="workout-tip">{ex.tip}</p>
              <a className="checkin-btn workout-video-btn" href={ex.videoUrl} target="_blank" rel="noopener noreferrer">
                <i className="fa-brands fa-youtube" aria-hidden="true" />
                <span>Watch Training Video</span>
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
})() : (
<>
<div className="dash-card">
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-dumbbell"></i>
<span>Weekly Workout Split</span>
</div>
</div>
<p style={{color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px'}}>
  Custom tailored 6-day strength &amp; conditioning routine (Monday to Saturday). Click any day to view its exercises.
</p>
<div className="workout-split-grid">
{weeklySplit.slice(0, 6).map(item => (
  <button type="button" key={item.day}
    className={'workout-day-card' + (selectedWorkoutDay === item.day ? ' active' : '')}
    onClick={() => setSelectedWorkoutDay(item.day)}>
    <h4 style={{color: item.color}}>{item.day} • {item.title}</h4>
    <p>{item.focus} • {item.exercises.length} Exercises</p>
  </button>
))}
</div>
{(() => {
  const activeDay = weeklySplit.find(item => item.day === selectedWorkoutDay) || weeklySplit[0];
  return (
    <div className="workout-day-detail">
      <div className="card-title-row" style={{marginBottom: '12px'}}>
        <h4 style={{color: activeDay.color, margin: 0}}>{activeDay.day} — {activeDay.title}</h4>
        <span style={{fontSize: '0.82rem', color: 'var(--text-muted)'}}>{activeDay.focus}</span>
      </div>
      <ul className="exercise-list">
        {activeDay.exercises.map(ex => (
          <li className="exercise-item" key={ex.name} style={{cursor: 'default'}}>
            <div className="ex-left">
              <div className="ex-details">
                <span className="ex-name">{ex.name}</span>
                <span className="ex-meta">{ex.meta}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
})()}
</div>

<div className="dash-card" style={{marginTop: '20px'}}>
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-child-reaching"></i>
<span>Target Body Parts</span>
</div>
</div>
<p style={{color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '20px'}}>
  Click a body part (Chest, Lat, Triceps, and more) to open its dedicated workouts and training videos page.
</p>
<div className="workout-split-grid">
{muscleGroups.map(group => (
  <button type="button" key={group.name}
    className="workout-day-card"
    onClick={() => setActiveMusclePage(group.name)}>
    <h4 style={{color: group.color}}>{group.name} <i className="fa-solid fa-arrow-right" style={{fontSize: '0.8rem', marginLeft: '6px'}} aria-hidden="true" /></h4>
    <p>{group.subtitle} • {group.exercises.length} Exercises</p>
  </button>
))}
</div>
</div>
</>
)}
</div>
)}

{tab === 'nutrition' && (
<div id="tab-nutrition" className="tab-panel active">
<div className="dash-card">
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-bowl-food"></i>
<span>Daily Nutrition Breakdown</span>
</div>
</div>
<p style={{color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '18px'}}>
  Enter your body weight and body fat percentage to calculate your daily calories and macro targets.
</p>
<div className="nutrition-inputs">
  <label>
    <span>Body Weight (kg)</span>
    <input type="number" min="25" max="300" step="0.5" value={nutriWeight} onChange={e => setNutriWeight(e.target.value)} />
  </label>
  <label>
    <span>Body Fat (%)</span>
    <input type="number" min="3" max="60" step="0.5" value={nutriFat} onChange={e => setNutriFat(e.target.value)} />
  </label>
  <label>
    <span>Fitness Goal</span>
    <select value={nutriGoal} onChange={e => setNutriGoal(e.target.value)}>
      <option value="loss">Fat Loss (-400 kcal)</option>
      <option value="maintain">Maintain Weight</option>
      <option value="gain">Muscle Gain (+300 kcal)</option>
    </select>
  </label>
</div>
{(() => {
  const w = Math.max(25, Number(nutriWeight) || 70);
  const bf = Math.min(60, Math.max(3, Number(nutriFat) || 18));
  const leanMass = w * (1 - bf / 100);
  const bmr = Math.round(370 + 21.6 * leanMass);
  const offset = nutriGoal === 'loss' ? -400 : nutriGoal === 'gain' ? 300 : 0;
  const calories = Math.max(1200, Math.round(bmr * 1.55 + offset));
  const protein = Math.round(leanMass * 2.2);
  const fats = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fats * 9) / 4));
  const fiber = Math.round((calories / 1000) * 14);
  return (
    <>
      <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', margin: '14px 0 16px'}}>
        Lean Body Mass: <strong style={{color: 'var(--text-primary)'}}>{leanMass.toFixed(1)} kg</strong> • Estimated BMR: <strong style={{color: 'var(--text-primary)'}}>{bmr} kcal</strong>
      </p>
      <div className="nutrition-macro-grid">
        <button type="button" className={'macro-card macro-clickable' + (activeMacro === 'calories' ? ' active-macro' : '')} onClick={() => setActiveMacro(v => v === 'calories' ? null : 'calories')}>
          <div className="macro-val" style={{color: '#0ea5e9'}}>{calories.toLocaleString()}</div>
          <div className="macro-lbl">Daily Calories • Click for diet chart</div>
        </button>
        <button type="button" className={'macro-card macro-clickable' + (activeMacro === 'protein' ? ' active-macro' : '')} onClick={() => setActiveMacro(v => v === 'protein' ? null : 'protein')}>
          <div className="macro-val" style={{color: 'var(--primary)'}}>{protein}g</div>
          <div className="macro-lbl">Protein • Click for food list</div>
        </button>
        <button type="button" className={'macro-card macro-clickable' + (activeMacro === 'carbs' ? ' active-macro' : '')} onClick={() => setActiveMacro(v => v === 'carbs' ? null : 'carbs')}>
          <div className="macro-val" style={{color: 'var(--warning)'}}>{carbs}g</div>
          <div className="macro-lbl">Carbohydrates • Click for food list</div>
        </button>
        <button type="button" className={'macro-card macro-clickable' + (activeMacro === 'fats' ? ' active-macro' : '')} onClick={() => setActiveMacro(v => v === 'fats' ? null : 'fats')}>
          <div className="macro-val" style={{color: 'var(--success)'}}>{fats}g</div>
          <div className="macro-lbl">Healthy Fats • Click for food list</div>
        </button>
        <button type="button" className={'macro-card macro-clickable' + (activeMacro === 'fiber' ? ' active-macro' : '')} onClick={() => setActiveMacro(v => v === 'fiber' ? null : 'fiber')}>
          <div className="macro-val" style={{color: '#10b981'}}>{fiber}g</div>
          <div className="macro-lbl">Daily Fiber • Click for food list</div>
        </button>
      </div>
      {activeMacro === 'calories' && (() => {
        const meals = [
          {
            slot: 'Breakfast', time: '8:00 AM', pct: 0.25, icon: 'fa-sun',
            veg: 'Oats (60g) + Skim Milk (250ml) + Soya / Sprouts Bowl (40g) + 5 Almonds',
            nonVeg: '3 Boiled Eggs + 2 Whole Wheat Toast (70g) + 1 Banana (120g)',
            vegItems: [
              { item: 'Rolled Oats', weight: '60g', kcal: 233, protein: 8, carbs: 40, fats: 4, fiber: 6 },
              { item: 'Skim Milk', weight: '250ml', kcal: 88, protein: 9, carbs: 12, fats: 0.5, fiber: 0 },
              { item: 'Soya / Moong Sprouts', weight: '40g', kcal: 138, protein: 16, carbs: 14, fats: 1, fiber: 5 },
              { item: 'Almonds (5 pcs)', weight: '7g', kcal: 41, protein: 1.5, carbs: 1.5, fats: 3.5, fiber: 0.9 },
            ],
            nonVegItems: [
              { item: 'Whole Boiled Eggs (3 pcs)', weight: '150g', kcal: 232, protein: 19.5, carbs: 1.5, fats: 16, fiber: 0 },
              { item: 'Whole Wheat Toast (2 slices)', weight: '70g', kcal: 175, protein: 6, carbs: 32, fats: 2.5, fiber: 4.5 },
              { item: 'Banana (1 medium)', weight: '120g', kcal: 107, protein: 1.3, carbs: 27, fats: 0.4, fiber: 3.1 },
            ],
          },
          {
            slot: 'Lunch', time: '1:00 PM', pct: 0.35, icon: 'fa-utensils',
            veg: 'Cooked Rice (180g) + Moong Dal (150g) + Paneer (100g) + Mixed Salad',
            nonVeg: 'Chicken Breast (150g) + Cooked Rice (180g) + Curd (100g) + Salad',
            vegItems: [
              { item: 'Cooked Rice', weight: '180g', kcal: 234, protein: 4.5, carbs: 51, fats: 0.5, fiber: 1.8 },
              { item: 'Cooked Moong Dal', weight: '150g', kcal: 158, protein: 11, carbs: 27, fats: 0.6, fiber: 7.5 },
              { item: 'Paneer', weight: '100g', kcal: 265, protein: 18, carbs: 3, fats: 20, fiber: 0 },
              { item: 'Mixed Cucumber & Tomato Salad', weight: '100g', kcal: 20, protein: 1, carbs: 4, fats: 0.2, fiber: 2 },
            ],
            nonVegItems: [
              { item: 'Grilled Chicken Breast', weight: '150g', kcal: 248, protein: 46.5, carbs: 0, fats: 5.4, fiber: 0 },
              { item: 'Cooked Rice', weight: '180g', kcal: 234, protein: 4.5, carbs: 51, fats: 0.5, fiber: 1.8 },
              { item: 'Plain Curd / Yogurt', weight: '100g', kcal: 61, protein: 3.5, carbs: 4.7, fats: 3.3, fiber: 0 },
              { item: 'Mixed Vegetable Salad', weight: '100g', kcal: 20, protein: 1, carbs: 4, fats: 0.2, fiber: 2.5 },
            ],
          },
          {
            slot: 'Post-Workout', time: '5:30 PM', pct: 0.15, icon: 'fa-bolt',
            veg: 'Hung Curd / Greek Yogurt (150g) + Roasted Peanuts (25g) + Apple (120g)',
            nonVeg: '4 Egg Whites (130g) + Boiled Sweet Potato (120g) + Black Coffee',
            vegItems: [
              { item: 'Greek Yogurt / Hung Curd', weight: '150g', kcal: 145, protein: 15, carbs: 6, fats: 6, fiber: 0 },
              { item: 'Roasted Peanuts', weight: '25g', kcal: 142, protein: 6.3, carbs: 4, fats: 12, fiber: 2.1 },
              { item: 'Apple / Seasonal Fruit', weight: '120g', kcal: 62, protein: 0.3, carbs: 16, fats: 0.2, fiber: 2.9 },
            ],
            nonVegItems: [
              { item: 'Boiled Egg Whites (4 pcs)', weight: '130g', kcal: 68, protein: 14.3, carbs: 1, fats: 0.2, fiber: 0 },
              { item: 'Boiled Sweet Potato', weight: '120g', kcal: 103, protein: 2, carbs: 24, fats: 0.1, fiber: 3.6 },
              { item: 'Banana / Fruit', weight: '100g', kcal: 89, protein: 1.1, carbs: 23, fats: 0.3, fiber: 2.6 },
            ],
          },
          {
            slot: 'Dinner', time: '8:30 PM', pct: 0.25, icon: 'fa-moon',
            veg: '2 Whole Wheat Phulkas (80g) + Soya Chunks Curry (50g dry) + Sautéed Greens',
            nonVeg: 'Grilled Fish / Chicken (140g) + 2 Phulkas (80g) + Steamed Veggies',
            vegItems: [
              { item: '2 Whole Wheat Phulkas', weight: '80g', kcal: 192, protein: 6.4, carbs: 40, fats: 1.2, fiber: 5.5 },
              { item: 'Soya Chunks (Dry weight)', weight: '50g', kcal: 173, protein: 26, carbs: 16, fats: 0.3, fiber: 6.5 },
              { item: 'Sautéed Spinach & Veggies', weight: '120g', kcal: 45, protein: 2.5, carbs: 6, fats: 1.5, fiber: 3.5 },
            ],
            nonVegItems: [
              { item: 'Grilled Fish / Chicken', weight: '140g', kcal: 210, protein: 32, carbs: 0, fats: 8, fiber: 0 },
              { item: '2 Whole Wheat Phulkas', weight: '80g', kcal: 192, protein: 6.4, carbs: 40, fats: 1.2, fiber: 5.5 },
              { item: 'Steamed Broccoli & Beans', weight: '120g', kcal: 42, protein: 3, carbs: 7, fats: 0.4, fiber: 3.8 },
            ],
          },
        ];
        const mode = foodFilter === 'nonVeg' ? 'nonVeg' : 'veg';
        const baseTotals = meals.reduce((acc, m) => {
          (mode === 'veg' ? m.vegItems : m.nonVegItems).forEach(r => {
            acc.kcal += r.kcal;
            acc.protein += r.protein;
            acc.carbs += r.carbs;
            acc.fats += r.fats;
            acc.fiber += r.fiber;
          });
          return acc;
        }, { kcal: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 });
        const scale = baseTotals.kcal > 0 ? calories / baseTotals.kcal : 1;
        const pScale = baseTotals.protein > 0 ? protein / baseTotals.protein : 1;
        const cScale = baseTotals.carbs > 0 ? carbs / baseTotals.carbs : 1;
        const fScale = baseTotals.fats > 0 ? fats / baseTotals.fats : 1;
        const fibScale = baseTotals.fiber > 0 ? fiber / baseTotals.fiber : 1;
        const scaleWeight = (text) => text.replace(/^(\d+(?:\.\d+)?)/, n => String(Math.round(Number(n) * scale)));
        return (
          <div className="workout-day-detail" style={{marginTop: '20px'}}>
            <div className="card-title-row" style={{marginBottom: '12px'}}>
              <div className="card-title">
                <i className="fa-solid fa-calendar-week"></i>
                <span>Daily Diet Chart ({calories.toLocaleString()} kcal • {protein}g Protein)</span>
              </div>
              <div className="food-filter-pills">
                <button type="button" className={'calorie-edit' + (mode === 'veg' ? ' active-pill' : '')} onClick={() => setFoodFilter('veg')}>Veg Plan</button>
                <button type="button" className={'calorie-edit' + (mode === 'nonVeg' ? ' active-pill' : '')} onClick={() => setFoodFilter('nonVeg')}>Non-Veg Plan</button>
                <button type="button" className="calorie-edit" onClick={() => setActiveMacro(null)} aria-label="Close diet chart">Close</button>
              </div>
            </div>
            <p style={{color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '14px'}}>
              Click any meal (like Breakfast) to view exact food weights, carbs, protein, and healthy fats:
            </p>
            <ul className="exercise-list">
              {meals.map(meal => {
                const isOpen = expandedMeal === meal.slot;
                const rawItems = mode === 'veg' ? meal.vegItems : meal.nonVegItems;
                const items = rawItems.map(row => ({
                  ...row,
                  weight: scaleWeight(row.weight),
                  kcal: Math.round(row.kcal * scale),
                  protein: Number((row.protein * pScale).toFixed(1)),
                  carbs: Number((row.carbs * cScale).toFixed(1)),
                  fats: Number((row.fats * fScale).toFixed(1)),
                  fiber: Number((row.fiber * fibScale).toFixed(1)),
                }));
                const totals = items.reduce((acc, row) => ({
                  kcal: acc.kcal + row.kcal,
                  protein: acc.protein + row.protein,
                  carbs: acc.carbs + row.carbs,
                  fats: acc.fats + row.fats,
                  fiber: acc.fiber + row.fiber,
                }), { kcal: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 });
                const mealKcal = Math.round(totals.kcal);
                const mealProtein = Math.round(totals.protein);
                return (
                  <li className="meal-accordion-item" key={meal.slot}>
                    <button type="button" className={'exercise-item meal-trigger' + (isOpen ? ' active-meal' : '')}
                      aria-expanded={isOpen}
                      onClick={() => setExpandedMeal(isOpen ? null : meal.slot)}>
                      <div className="ex-left">
                        <div className="ex-details">
                          <span className="ex-name"><i className={'fa-solid ' + meal.icon} aria-hidden="true" style={{marginRight: '8px', color: '#0ea5e9'}} />{meal.slot} <small style={{color: 'var(--text-muted)', fontWeight: 500}}>({meal.time})</small></span>
                          <span className="ex-meta">{meal[mode]}</span>
                        </div>
                      </div>
                      <span className="ex-rest" style={{fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap'}}>
                        {mealKcal} kcal • {mealProtein}g protein <i className={'fa-solid ' + (isOpen ? 'fa-chevron-up' : 'fa-chevron-down')} aria-hidden="true" style={{marginLeft: '8px'}} />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="meal-detail-box">
                        <div className="meal-detail-grid">
                          {items.map(row => (
                            <div className="meal-ingredient-row" key={row.item}>
                              <div>
                                <strong>{row.item}</strong>
                                <span>{row.weight}</span>
                              </div>
                              <div className="meal-ingredient-macros">
                                <span>{row.kcal} kcal</span>
                                <span style={{color: 'var(--primary)'}}>P: {row.protein}g</span>
                                <span style={{color: 'var(--warning)'}}>C: {row.carbs}g</span>
                                <span style={{color: 'var(--success)'}}>F: {row.fats}g</span>
                                <span style={{color: '#10b981'}}>Fiber: {row.fiber}g</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="meal-total-bar">
                          <strong>{meal.slot} Total:</strong>
                          <span>{Math.round(totals.kcal)} kcal</span>
                          <span style={{color: 'var(--primary)'}}>Protein: {totals.protein.toFixed(1)}g</span>
                          <span style={{color: 'var(--warning)'}}>Carbs: {totals.carbs.toFixed(1)}g</span>
                          <span style={{color: 'var(--success)'}}>Fats: {totals.fats.toFixed(1)}g</span>
                          <span style={{color: '#10b981'}}>Fiber: {totals.fiber.toFixed(1)}g</span>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {(() => {
              const allTotals = meals.reduce((acc, meal) => {
                const list = mode === 'veg' ? meal.vegItems : meal.nonVegItems;
                list.forEach(row => {
                  acc.kcal += row.kcal * scale;
                  acc.protein += row.protein * pScale;
                  acc.carbs += row.carbs * cScale;
                  acc.fats += row.fats * fScale;
                  acc.fiber += row.fiber * fibScale;
                });
                return acc;
              }, { kcal: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 });
              return (
                <div className="meal-detail-box" style={{marginTop: '14px'}}>
                  <div className="meal-total-bar">
                    <strong>Full Day Diet Total ({mode === 'veg' ? 'Veg' : 'Non-Veg'}):</strong>
                    <span>{Math.round(allTotals.kcal).toLocaleString()} kcal</span>
                    <span style={{color: 'var(--primary)'}}>Protein: {allTotals.protein.toFixed(1)}g</span>
                    <span style={{color: 'var(--warning)'}}>Carbs: {allTotals.carbs.toFixed(1)}g</span>
                    <span style={{color: 'var(--success)'}}>Fats: {allTotals.fats.toFixed(1)}g</span>
                    <span style={{color: '#10b981'}}>Fiber: {allTotals.fiber.toFixed(1)}g</span>
                  </div>
                </div>
              );
            })()}
          </div>
        );
      })()}
      {activeMacro && activeMacro !== 'calories' && (() => {
        const guide = macroFoods[activeMacro];
        const targetGrams = activeMacro === 'protein' ? protein : activeMacro === 'carbs' ? carbs : activeMacro === 'fiber' ? fiber : fats;
        return (
          <div className="workout-day-detail" style={{marginTop: '20px'}}>
            <div className="card-title-row" style={{marginBottom: '12px'}}>
              <div className="card-title">
                <i className={'fa-solid ' + guide.icon}></i>
                <span>{guide.label} Food Sources for {targetGrams}g/day</span>
              </div>
              <div className="food-filter-pills">
                <button type="button" className={'calorie-edit' + (foodFilter === 'all' ? ' active-pill' : '')} onClick={() => setFoodFilter('all')}>All</button>
                <button type="button" className={'calorie-edit' + (foodFilter === 'veg' ? ' active-pill' : '')} onClick={() => setFoodFilter('veg')}>Veg</button>
                <button type="button" className={'calorie-edit' + (foodFilter === 'nonVeg' ? ' active-pill' : '')} onClick={() => setFoodFilter('nonVeg')}>Non-Veg</button>
                <button type="button" className="calorie-edit" onClick={() => setActiveMacro(null)} aria-label="Close food guide">Close</button>
              </div>
            </div>
            <p style={{color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '14px'}}>
              {guide.label} content per 100g serving and approximate portion for your {targetGrams}g daily target:
            </p>
            <div className="protein-food-columns">
              {(foodFilter === 'all' || foodFilter === 'veg') && (
                <div className="food-group-box">
                  <h4 style={{color: 'var(--success)', marginBottom: '10px'}}><i className="fa-solid fa-leaf" aria-hidden="true" style={{marginRight: '6px'}} />Vegetarian</h4>
                  <ul className="exercise-list">
                    {guide.veg.map(item => (
                      <li className="exercise-item" key={item.name} style={{cursor: 'default'}}>
                        <div className="ex-left">
                          <div className="ex-details">
                            <span className="ex-name">{item.name}</span>
                            <span className="ex-meta">{item.note} • {item.kcal} kcal • ~{Math.round((targetGrams / item.amount) * 100)}g for {targetGrams}g</span>
                          </div>
                        </div>
                        <span className="ex-rest" style={{color: 'var(--success)', fontWeight: 700}}>{item.amount}g / 100g</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(foodFilter === 'all' || foodFilter === 'nonVeg') && (
                <div className="food-group-box">
                  <h4 style={{color: 'var(--primary)', marginBottom: '10px'}}><i className="fa-solid fa-drumstick-bite" aria-hidden="true" style={{marginRight: '6px'}} />Non-Vegetarian</h4>
                  <ul className="exercise-list">
                    {guide.nonVeg.map(item => (
                      <li className="exercise-item" key={item.name} style={{cursor: 'default'}}>
                        <div className="ex-left">
                          <div className="ex-details">
                            <span className="ex-name">{item.name}</span>
                            <span className="ex-meta">{item.note} • {item.kcal} kcal • ~{Math.round((targetGrams / item.amount) * 100)}g for {targetGrams}g</span>
                          </div>
                        </div>
                        <span className="ex-rest" style={{color: 'var(--primary)', fontWeight: 700}}>{item.amount}g / 100g</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </>
  );
})()}
</div>

<div className="dash-card" style={{marginTop: '20px'}}>
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-percent"></i>
<span>Body Fat Calculator (U.S. Navy Method)</span>
</div>
</div>
<p style={{color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '18px'}}>
  Measure your neck, waist{bfGender === 'female' ? ', and hip' : ''} in cm to estimate your body fat percentage.
</p>
<div className="nutrition-inputs">
  <label>
    <span>Gender</span>
    <select value={bfGender} onChange={e => setBfGender(e.target.value)}>
      <option value="male">Male</option>
      <option value="female">Female</option>
    </select>
  </label>
  <label>
    <span>Height (cm)</span>
    <input type="number" min="100" max="250" step="0.5" value={bfHeight} onChange={e => setBfHeight(e.target.value)} />
  </label>
  <label>
    <span>Neck (cm)</span>
    <input type="number" min="20" max="70" step="0.5" value={bfNeck} onChange={e => setBfNeck(e.target.value)} />
  </label>
  <label>
    <span>Waist (cm)</span>
    <input type="number" min="40" max="200" step="0.5" value={bfWaist} onChange={e => setBfWaist(e.target.value)} />
  </label>
  {bfGender === 'female' && (
    <label>
      <span>Hip (cm)</span>
      <input type="number" min="50" max="200" step="0.5" value={bfHip} onChange={e => setBfHip(e.target.value)} />
    </label>
  )}
</div>
{(() => {
  const h = Math.max(100, Number(bfHeight) || 175);
  const n = Math.max(20, Number(bfNeck) || 38);
  const w = Math.max(40, Number(bfWaist) || 85);
  const hip = Math.max(50, Number(bfHip) || 95);
  let bf = 0;
  let valid = false;
  if (bfGender === 'male' && w > n) {
    bf = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450;
    valid = Number.isFinite(bf) && bf > 0;
  } else if (bfGender === 'female' && (w + hip) > n) {
    bf = 495 / (1.29579 - 0.35004 * Math.log10(w + hip - n) + 0.22100 * Math.log10(h)) - 450;
    valid = Number.isFinite(bf) && bf > 0;
  }
  const roundedBf = valid ? Math.min(60, Math.max(3, bf)).toFixed(1) : null;
  const category = !roundedBf ? 'Check measurements' :
    bfGender === 'male'
      ? (bf < 6 ? 'Essential Fat' : bf < 14 ? 'Athletes' : bf < 18 ? 'Fitness' : bf < 25 ? 'Average' : 'Above Average')
      : (bf < 14 ? 'Essential Fat' : bf < 21 ? 'Athletes' : bf < 25 ? 'Fitness' : bf < 32 ? 'Average' : 'Above Average');
  return (
    <div style={{marginTop: '18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px'}}>
      <div>
        <div style={{fontSize: '1.75rem', fontWeight: '750', color: 'var(--primary)'}}>
          {roundedBf ? roundedBf + '%' : '—'}
        </div>
        <div style={{fontSize: '0.85rem', color: 'var(--text-secondary)'}}>
          Estimated Body Fat • <strong>{category}</strong>
        </div>
      </div>
      {roundedBf && (
        <button type="button" className="checkin-btn" onClick={() => { setNutriFat(roundedBf); setNotice('Body fat ' + roundedBf + '% applied to nutrition calculator.'); }}>
          <i className="fa-solid fa-check" aria-hidden="true" />
          <span>Use in Nutrition Calculator</span>
        </button>
      )}
    </div>
  );
})()}
</div>

</div>
)}

{tab === 'classes' && (
<div id="tab-classes" className="tab-panel active">
<div className="dash-card">
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-calendar-day"></i>
<span>Upcoming Session</span>
</div>
</div>
<ul className="class-list">
<li className="class-item">
<div className="class-time-box">
<div className="time">06:00</div>
<div className="ampm">PM</div>
</div>
<div className="class-info">
<div className="class-name">HIIT &amp; Strength Bootcamp</div>
<div className="class-trainer">Coach Marcus • Studio 2</div>
</div>
<span className="class-status-badge">Booked</span>
</li>
<li className="class-item">
<div className="class-time-box" style={{"background": "rgba(244,162,97,0.12)", "color": "var(--warning)"}}>
<div className="time">07:30</div>
<div className="ampm">AM</div>
</div>
<div className="class-info">
<div className="class-name">Mobility &amp; Core Yoga</div>
<div className="class-trainer">Tomorrow • Coach Priya</div>
</div>
<span className="class-status-badge" style={{"background": "rgba(255,255,255,0.06)", "color": "var(--text-muted)"}}>Optional</span>
</li>
</ul>
</div>

<div className="dash-card">
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-calendar-check"></i>
<span>Fitness classes</span>
</div>
</div>
<p style={{"color": "var(--text-secondary)", "fontSize": "0.9rem", "marginBottom": "18px"}}>
                        Contact the studio for class times and availability.
                    </p>
<a className="checkin-btn" href="#contact">Contact the studio</a>
</div>
</div>

)}

{tab === 'membership' && (
<div id="tab-membership" className="tab-panel active">
<div className="dash-card">
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-id-card"></i>
<span>Membership ID Card</span>
</div>
</div>
<MembershipIdCard user={user} booking={booking} />
</div>

<div className="dash-card" style={{marginTop: '20px'}}>
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-file-invoice"></i>
<span>Billing &amp; Plan</span>
</div>
</div>
<p style={{color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '10px'}}>{user.email}</p>
<p style={{color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '18px'}}>
  {booking ? booking.plan + ' • ' + booking.status : 'No active membership booking.'}
</p>
<div style={{display: 'flex', gap: '12px', flexWrap: 'wrap'}}>
<button className="checkin-btn" onClick={() => switchTab('chat')}>
<i className="fa-solid fa-download"></i>
<span>Request invoice</span>
</button>
<button className="upgrade-btn" style={{maxWidth: '200px'}} onClick={() => switchTab('chat')}>
<span>Change Plan</span>
</button>
</div>
</div>
</div>
)}

{tab === 'chat' && (
<div id="tab-chat" className="tab-panel active">
<div className="dash-card">
<div className="card-title-row">
<div className="card-title">
<i className="fa-solid fa-comments"></i>
<span>Chat with Studio Admin</span>
</div>
<button
  type="button"
  className="chat-tab-close"
  aria-label="Close chat"
  title="Close chat"
  onClick={() => switchTab(lastTab === 'chat' ? 'overview' : lastTab)}
>
  ×
</button>
</div>
<SupportChat memberEmail={user.email} memberName={user.name} role="member" />
</div>
</div>
)}

</main>
</div>
{chatOpen && (
  <div className="floating-chat-box" role="dialog" aria-label="Chat with Studio Admin">
    <div className="floating-chat-header">
      <span><i className="fa-solid fa-comments" aria-hidden="true" style={{marginRight: '8px'}} />Chat with Studio Admin</span>
      <button type="button" className="floating-chat-close" onClick={() => setChatOpen(false)} aria-label="Close chat">×</button>
    </div>
    <div className="floating-chat-body">
      <SupportChat memberEmail={user.email} memberName={user.name} role="member" />
    </div>
  </div>
)}
{tab !== 'chat' && (
<button
  type="button"
  className="floating-chat-fab"
  onClick={() => {
    switchTab('chat');
    setChatOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }}
  aria-label="Open chat with Studio Admin"
  title="Chat with Studio Admin"
>
  <i className="fa-solid fa-comments" aria-hidden="true" />
</button>
)}
<nav className="mobile-bottom-nav" aria-label="Mobile dashboard navigation">
  {[
    { id: 'overview', label: 'Home', icon: 'fa-house' },
    { id: 'workouts', label: 'Workouts', icon: 'fa-dumbbell' },
    { id: 'nutrition', label: 'Nutrition', icon: 'fa-bowl-food' },
    { id: 'classes', label: 'Classes', icon: 'fa-calendar-check' },
    { id: 'profile', label: 'Profile', icon: 'fa-user', href: '#profile' },
  ].map(item => (
    <button
      key={item.id}
      type="button"
      className={'mobile-bottom-nav-item' + (tab === item.id ? ' active' : '')}
      aria-current={tab === item.id ? 'page' : undefined}
      onClick={() => {
        if (item.href) {
          setMenu(false);
          location.hash = item.href;
        } else {
          switchTab(item.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }}
    >
      <i className={'fa-solid ' + item.icon} aria-hidden="true" />
      <span>{item.label}</span>
    </button>
  ))}
</nav>
</>;
}
