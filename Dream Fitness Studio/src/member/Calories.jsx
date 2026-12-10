import { dailyCalories } from './ActivityLog';
import { useState } from 'react';

export function CalorieCard({ record, day, dateLabel, targetCalories, onSaveTarget }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const burned = dailyCalories(record, day);
  const target = targetCalories ?? 500;
  const percent = Math.round((burned ?? 0) / target * 100);

  function saveManual(event) {
    event.preventDefault();
    const raw = Number(draft);
    if (!Number.isFinite(raw) || raw < 50 || raw > 1000) return;
    onSaveTarget?.(Math.round(raw));
    setEditing(false);
  }

  return <div className="stat-card">
    <div className="stat-header">
      <span className="stat-title">Calories Burned</span>
      {onSaveTarget && (
        <button
          type="button"
          className="stat-edit-btn"
          aria-label={editing ? 'Cancel target edit' : 'Set daily burn target'}
          title="Set daily burn target (50 – 1000 kcal)"
          onClick={() => {
            setDraft(String(target));
            setEditing(v => !v);
          }}
        >
          <i className={'fa-solid ' + (editing ? 'fa-xmark' : 'fa-pen')} aria-hidden="true" />
        </button>
      )}
    </div>
    <div className="stat-value" id="calBurned">{burned?.toLocaleString() ?? '—'}<small> / {target.toLocaleString()} kcal</small></div>
    {editing && (
      <form className="inline-stat-form" onSubmit={saveManual}>
        <input
          type="number"
          min="50"
          max="1000"
          step="10"
          required
          value={draft}
          onChange={e => setDraft(e.target.value)}
          aria-label="Daily burn target (50 to 1000 kcal)"
          placeholder="Target (50 – 1000 kcal)"
        />
        <button type="submit" className="inline-stat-save">Save</button>
      </form>
    )}
    <div className="stat-progress-bar"><div className="fill fill-red" style={{width: Math.min(percent, 100) + '%'}} /></div>
    <div className="stat-footer"><span>{dateLabel}</span><span>{burned == null ? 'No entry' : percent + '%'}</span></div>
  </div>;
}

export function WeeklyCalories({ day, records, dateKey }) {
  const monday = new Date(day + 'T12:00:00');
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const days = Array.from({length: 7}, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const key = dateKey(date);
    return {date, key, calories: dailyCalories(records[key], key)};
  });
  const logged = days.filter(entry => entry.calories != null);
  const total = logged.reduce((sum, entry) => sum + entry.calories, 0);
  const maximum = Math.max(1, ...logged.map(entry => entry.calories));
  const shortDate = date => date.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});

  return <section className="dash-card" aria-label="Weekly calories">
    <div className="card-title-row"><h3>Weekly calories</h3><span>{shortDate(monday)} – {shortDate(days[6].date)}</span></div>
    <p>{total.toLocaleString()} kcal total{logged.length > 0 && ' · ' + Math.round(total / logged.length).toLocaleString() + ' kcal average per logged day'}</p>
    <div className="bar-chart calorie-week">
      {days.map(({date, key, calories}) => <div className="bar-col" key={key}>
        <small>{calories ?? '—'}</small>
        <div className="bar-track"><div className={'bar-fill' + (day === key ? ' active' : '')} style={{height: (calories ?? 0) / maximum * 100 + '%'}} /></div>
        <span className="bar-label">{date.toLocaleDateString(undefined, {weekday: 'short'})}</span>
      </div>)}
    </div>
  </section>;
}
