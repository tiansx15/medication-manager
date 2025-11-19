
import React, { useEffect, useState } from 'react';

export default function App() {
  const [medications, setMedications] = useState([]);
  const [name, setName] = useState("");
  const [scheduleType, setScheduleType] = useState("daily");
  const [times, setTimes] = useState(["09:00"]);
  const [daysOfWeek, setDaysOfWeek] = useState([1, 2, 3, 4, 5]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await fetch(`/api/medications`);
      if (!res.ok) throw new Error("Failed to load medications");
      setMedications(await res.json());
    } catch (err) {
      setError(err.message);
    }
  }

  async function addMedication() {
    try {
      setError("");
      const schedule = { type: scheduleType, times };
      if (scheduleType === "weekly") schedule.daysOfWeek = daysOfWeek;
      
      const res = await fetch(`/api/medications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, schedule })
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to add medication");
      }
      
      setName("");
      setTimes(["09:00"]);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function takeDose(medId, doseId) {
    try {
      const res = await fetch(`/api/medications/${medId}/doses/${doseId}/take`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to mark dose as taken");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function markInactive(medId) {
    try {
      const res = await fetch(`/api/medications/${medId}/inactive`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to mark medication as inactive");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h1>Medication Manager</h1>

      {error && <div style={{ color: 'red', marginBottom: 10 }}>{error}</div>}

      <div style={{ marginBottom: 20, padding: 15, border: '1px solid #ccc', borderRadius: 5 }}>
        <h3>Add Medication</h3>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Medication name" style={{ marginRight: 10 }} />
        
        <select value={scheduleType} onChange={e => setScheduleType(e.target.value)} style={{ marginRight: 10 }}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
        </select>

        {scheduleType === "weekly" && (
          <div style={{ margin: '10px 0' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
              <label key={i} style={{ marginRight: 10 }}>
                <input type="checkbox" checked={daysOfWeek.includes(i)} 
                  onChange={e => setDaysOfWeek(e.target.checked ? [...daysOfWeek, i] : daysOfWeek.filter(d => d !== i))} />
                {day}
              </label>
            ))}
          </div>
        )}

        <div style={{ margin: '10px 0' }}>
          {times.map((time, i) => (
            <input key={i} type="time" value={time} onChange={e => setTimes(times.map((t, j) => j === i ? e.target.value : t))} style={{ marginRight: 5 }} />
          ))}
          <button onClick={() => setTimes([...times, "12:00"])}>+ Time</button>
        </div>

        <button onClick={addMedication}>Add Medication</button>
      </div>

      <h2>Medications & Upcoming Doses</h2>
      {medications.map(m => (
        <div key={m.PK} style={{ marginBottom: 20, padding: 10, border: '1px solid #ddd', borderRadius: 5, opacity: m.active ? 1 : 0.6 }}>
          <h3>{m.name} {!m.active && '(Inactive)'}</h3>
          <p>Schedule: {m.schedule.type} at {m.schedule.times.join(', ')}</p>
          {m.active && <button onClick={() => markInactive(m.id)} style={{ fontSize: 12 }}>Mark Inactive</button>}
          
          <h4>Upcoming Doses:</h4>
          <ul>
            {m.upcomingDoses?.map(dose => (
              <li key={dose.doseId} style={{ marginBottom: 5 }}>
                {new Date(dose.scheduledTime).toLocaleString()}
                {dose.taken ? (
                  <span style={{ color: 'green', marginLeft: 10 }}>✓ Taken</span>
                ) : (
                  <button onClick={() => takeDose(m.id, dose.doseId)} style={{ marginLeft: 10 }}>Mark as Taken</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
