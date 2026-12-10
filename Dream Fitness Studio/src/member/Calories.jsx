import { dailyCalories } from './ActivityLog';
import { useState } from 'react';

export function CalorieCard({ record, day, dateLabel, targetCalories }) {
  const burned = dailyCalories(record, day);
  const target = targetCalories ?? record?.calorieTarget ?? 3000;
  const percent = Math.round((burned ?? 0) / target * 100);

  return <div className="stat-card">
    <div className="stat-header">
      <span className="stat-title">Calories Burned</span>
    </div>
    <div className="stat-value" id="calBurned">{burned?.toLocaleString() ?? '—'}<small> / {target.toLocaleString()} kcal</small></div>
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
