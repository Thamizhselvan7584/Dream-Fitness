import { useState } from 'react';

const activities = [
  { id: 'walk', name: 'Treadmill walk', met: 3.8 },
  { id: 'cycle', name: 'Indoor interactive cycling', met: 8.8 },
  { id: 'elliptical', name: 'Elliptical (moderate)', met: 5 },
  { id: 'row', name: 'Stationary rowing (under 100 W)', met: 5 },
  { id: 'stairs', name: 'Stair treadmill', met: 9.3 },
  { id: 'weights', name: 'Weight training (8–15 reps)', met: 3.5 },
];

export const weeklySplit = [
  {
    day: 'Monday', title: 'Push Day', focus: 'Chest, Shoulders & Triceps', color: 'var(--primary)',
    exercises: [
      { name: 'Barbell Bench Press', meta: '4 sets × 8-10 reps • 85 kg • 65 kcal', rest: '90s rest', kcal: 65 },
      { name: 'Incline Dumbbell Press', meta: '3 sets × 10-12 reps • 30 kg • 55 kcal', rest: '75s rest', kcal: 55 },
      { name: 'Overhead Shoulder Press', meta: '4 sets × 8-10 reps • 50 kcal', rest: '90s rest', kcal: 50 },
      { name: 'Cable Chest Flyes', meta: '3 sets × 12-15 reps • 25 kg • 45 kcal', rest: '60s rest', kcal: 45 },
      { name: 'Lateral Raises', meta: '3 sets × 15 reps • 30 kcal', rest: '45s rest', kcal: 30 },
      { name: 'Tricep Rope Pushdown', meta: '3 sets × 15 reps • 35 kg • 40 kcal', rest: '60s rest', kcal: 40 },
    ],
  },
  {
    day: 'Tuesday', title: 'Pull Day', focus: 'Back, Rear Delts & Biceps', color: 'var(--success)',
    exercises: [
      { name: 'Pull-Ups / Lat Pulldown', meta: '4 sets × 8-12 reps • 60 kcal', rest: '90s rest', kcal: 60 },
      { name: 'Barbell Bent-Over Row', meta: '4 sets × 8-10 reps • 65 kcal', rest: '90s rest', kcal: 65 },
      { name: 'Seated Cable Row', meta: '3 sets × 12 reps • 45 kcal', rest: '60s rest', kcal: 45 },
      { name: 'Face Pulls', meta: '3 sets × 15 reps • 30 kcal', rest: '45s rest', kcal: 30 },
      { name: 'Barbell Bicep Curls', meta: '3 sets × 10-12 reps • 35 kcal', rest: '60s rest', kcal: 35 },
      { name: 'Hammer Curls', meta: '3 sets × 12 reps • 35 kcal', rest: '60s rest', kcal: 35 },
    ],
  },
  {
    day: 'Wednesday', title: 'Leg Day', focus: 'Quads, Hamstrings & Calves', color: 'var(--warning)',
    exercises: [
      { name: 'Barbell Back Squat', meta: '4 sets × 8-10 reps • 80 kcal', rest: '120s rest', kcal: 80 },
      { name: 'Romanian Deadlift', meta: '4 sets × 10 reps • 70 kcal', rest: '90s rest', kcal: 70 },
      { name: 'Leg Press', meta: '3 sets × 12 reps • 55 kcal', rest: '90s rest', kcal: 55 },
      { name: 'Walking Lunges', meta: '3 sets × 12 steps • 50 kcal', rest: '60s rest', kcal: 50 },
      { name: 'Standing Calf Raises', meta: '4 sets × 15-20 reps • 30 kcal', rest: '45s rest', kcal: 30 },
    ],
  },
  {
    day: 'Thursday', title: 'Upper Body', focus: 'Chest, Back & Arms', color: '#0ea5e9',
    exercises: [
      { name: 'Dumbbell Flat Press', meta: '3 sets × 10 reps • 55 kcal', rest: '75s rest', kcal: 55 },
      { name: 'Single-Arm Dumbbell Row', meta: '3 sets × 10 reps • 50 kcal', rest: '75s rest', kcal: 50 },
      { name: 'Arnold Press', meta: '3 sets × 12 reps • 45 kcal', rest: '60s rest', kcal: 45 },
      { name: 'Weighted Dips', meta: '3 sets × 10 reps • 50 kcal', rest: '90s rest', kcal: 50 },
      { name: 'Preacher Curls', meta: '3 sets × 12 reps • 35 kcal', rest: '60s rest', kcal: 35 },
      { name: 'Overhead Tricep Extension', meta: '3 sets × 12 reps • 35 kcal', rest: '60s rest', kcal: 35 },
    ],
  },
  {
    day: 'Friday', title: 'Lower & Core', focus: 'Posterior Chain, Glutes & Abs', color: '#8b5cf6',
    exercises: [
      { name: 'Conventional Deadlift', meta: '4 sets × 6-8 reps • 85 kcal', rest: '120s rest', kcal: 85 },
      { name: 'Bulgarian Split Squats', meta: '3 sets × 10 reps • 55 kcal', rest: '75s rest', kcal: 55 },
      { name: 'Lying Leg Curls', meta: '3 sets × 12 reps • 40 kcal', rest: '60s rest', kcal: 40 },
      { name: 'Hanging Leg Raises', meta: '3 sets × 15 reps • 35 kcal', rest: '45s rest', kcal: 35 },
      { name: 'Weighted Cable Crunches', meta: '3 sets × 15 reps • 30 kcal', rest: '45s rest', kcal: 30 },
    ],
  },
  {
    day: 'Saturday', title: 'Conditioning & Mobility', focus: 'HIIT, Kettlebells & Recovery', color: '#10b981',
    exercises: [
      { name: 'Kettlebell Swings', meta: '4 sets × 20 reps • 65 kcal', rest: '60s rest', kcal: 65 },
      { name: 'Battle Rope Slams', meta: '4 sets × 30s • 60 kcal', rest: '60s rest', kcal: 60 },
      { name: 'Box Jumps', meta: '3 sets × 12 reps • 50 kcal', rest: '60s rest', kcal: 50 },
      { name: 'Farmer’s Walk', meta: '3 sets × 40m • 45 kcal', rest: '60s rest', kcal: 45 },
      { name: 'Full-Body Mobility & Stretch', meta: '15 min • 25 kcal', rest: 'No rest', kcal: 25 },
    ],
  },
  {
    day: 'Sunday', title: 'Active Recovery', focus: 'Mobility, Core & Light Cardio', color: '#64748b',
    exercises: [
      { name: 'Foam Rolling & Myofascial Release', meta: '15 min • 20 kcal', rest: 'No rest', kcal: 20 },
      { name: 'Dynamic Hip & Shoulder Mobility', meta: '15 min • 25 kcal', rest: 'No rest', kcal: 25 },
      { name: 'Plank Hold & Dead Bugs', meta: '3 sets × 45s • 30 kcal', rest: '45s rest', kcal: 30 },
      { name: 'Brisk Recovery Walk', meta: '25 min • 95 kcal', rest: 'Steady', kcal: 95 },
    ],
  },
];

export function workoutForDate(dayKey) {
  const weekday = new Date(dayKey + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' });
  return weeklySplit.find(item => item.day === weekday) || weeklySplit[0];
}

export function dailyCalories(record, dayKey) {
  const sessions = Object.values(record?.activities || {});
  const done = record?.done || [];
  const exercises = dayKey ? workoutForDate(dayKey).exercises : weeklySplit[0].exercises;
  const routineKcal = done.reduce((sum, idx) => sum + (exercises[idx]?.kcal || 0), 0);
  if (record?.calories == null && !sessions.length && !done.length) return undefined;
  return sessions.reduce((sum, entry) => sum + entry.kcal, (record?.calories ?? 0) + routineKcal);
}

export default function ActivityLog({ entries, profileWeight, dateLabel, onSave }) {
  const [selected, setSelected] = useState('walk');
  const [expanded, setExpanded] = useState(false);
  const activity = activities.find(item => item.id === selected);
  const sessions = Object.values(entries);
  const cardioMinutes = Object.entries(entries).reduce((sum, [id, entry]) => sum + (id === 'weights' ? 0 : entry.minutes), 0);
  const maxCalories = Math.max(1, ...sessions.map(entry => entry.kcal));

  function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const minutes = Number(data.get('minutes'));
    const weight = Number(data.get('weight'));
    const kcal = Math.round(activity.met * 3.5 * weight / 200 * minutes);
    if (onSave({ ...entries, [selected]: { minutes, weight, kcal } })) setExpanded(false);
  }

  function remove(id) {
    const next = { ...entries };
    delete next[id];
    onSave(next);
  }

  return <section className="dash-card activity-log">
    <div className="activity-heading"><h3>Daily cardio</h3>
      <button type="button" className="calorie-edit" aria-expanded={expanded} aria-controls="daily-activity-editor" onClick={() => setExpanded(!expanded)}>{expanded ? 'Close' : 'Log activity'}</button>
    </div>
    <p>{dateLabel} · {cardioMinutes}/30 min cardio · {sessions.reduce((sum, entry) => sum + entry.kcal, 0)} kcal estimated</p>
    <progress aria-label="Daily cardio goal" value={Math.min(30, cardioMinutes)} max="30" />
    <div id="daily-activity-editor" hidden={!expanded}><form className="calorie-form" onSubmit={save}>
      <label>Activity<select value={selected} onChange={event => setSelected(event.target.value)}>
        {activities.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      {selected === 'walk' && <small>Flat treadmill · 4.8–5.5 km/h</small>}
      <label>Total minutes today<input key={selected + '-minutes'} type="number" name="minutes" min="1" max="1440" step="1" required defaultValue={entries[selected]?.minutes ?? 30} /></label>
      <label>Body weight (kg)<input key={selected + '-weight'} type="number" name="weight" step="any" min="0.1" required defaultValue={entries[selected]?.weight ?? profileWeight ?? ''} /></label>
      <button className="checkin-btn">{entries[selected] ? 'Update activity' : 'Save activity'}</button>
    </form>
    
    <p>Estimates use body weight, duration and the activity’s standard intensity.</p>
    
    {activities.filter(item => entries[item.id]).map(item => {
      const entry = entries[item.id];
      return <div className="activity-entry" key={item.id}>
        <strong>{item.name}</strong><span>{entry.minutes} min · {entry.kcal} kcal</span>
        <progress aria-label={item.name + ' estimated calories'} value={entry.kcal} max={maxCalories} />
        <button className="calorie-edit" type="button" aria-label={'Remove ' + item.name} onClick={() => remove(item.id)}>Remove</button>
      </div>;
    })}
    </div>
  </section>;
}
