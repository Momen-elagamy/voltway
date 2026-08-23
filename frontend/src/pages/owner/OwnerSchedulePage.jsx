import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerSchedule, bulkUpdateSchedule } from '../../api/owner';
import { LoadingState } from '../../components/ui';
import { IconSchedule, IconCheck } from '../../components/icons';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const defaultSchedule = DAYS.reduce((acc, day) => {
  acc[day] = { open_time: '08:00', close_time: '22:00', is_closed: false, peak_start: '', peak_end: '' };
  return acc;
}, {});

export default function OwnerSchedulePage() {
  const queryClient = useQueryClient();
  const [stationId, setStationId] = useState('');
  const [schedule, setSchedule] = useState(defaultSchedule);

  const { isLoading } = useQuery({
    queryKey: ['owner', 'schedule', stationId],
    queryFn: () => getOwnerSchedule({ station: stationId }).then((r) => {
      const items = r.data?.results || r.data || [];
      if (items.length > 0) {
        const merged = { ...defaultSchedule };
        items.forEach((item) => {
          if (item.day_of_week && merged[item.day_of_week]) {
            merged[item.day_of_week] = {
              open_time: item.open_time || '08:00',
              close_time: item.close_time || '22:00',
              is_closed: item.is_closed || false,
              peak_start: item.peak_start || '',
              peak_end: item.peak_end || '',
            };
          }
        });
        setSchedule(merged);
      }
      return r.data;
    }),
    enabled: !!stationId,
  });

  const bulkMutation = useMutation({
    mutationFn: bulkUpdateSchedule,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'schedule'] }),
  });

  const handleSave = () => {
    if (!stationId) return;
    const payload = DAYS.map((day) => ({
      day_of_week: day,
      ...schedule[day],
      peak_start: schedule[day].peak_start || null,
      peak_end: schedule[day].peak_end || null,
    }));
    bulkMutation.mutate({ station_id: parseInt(stationId), schedule: payload });
  };

  const updateDay = (day, field, value) => {
    setSchedule((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title"><IconSchedule size={20} /> Schedule</h1>
      </div>

      <div className="vw-card" style={{ marginBottom: 16 }}>
        <div className="vw-card-body">
          <label className="vw-label">Station ID</label>
          <input
            type="number"
            className="vw-input"
            value={stationId}
            onChange={(e) => setStationId(e.target.value)}
            placeholder="Enter station ID"
            style={{ maxWidth: 200 }}
          />
        </div>
      </div>

      {stationId && isLoading && <LoadingState />}

      {stationId && !isLoading && (
        <div className="vw-card">
          <div className="vw-card-body">
            <div className="vw-table-wrap">
              <table className="vw-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Open</th>
                    <th>Close</th>
                    <th>Closed</th>
                    <th>Peak Start</th>
                    <th>Peak End</th>
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((day) => (
                    <tr key={day}>
                      <td style={{ fontWeight: 600, textTransform: 'capitalize' }}>{day}</td>
                      <td><input type="time" className="vw-input vw-input-sm" value={schedule[day].open_time} onChange={(e) => updateDay(day, 'open_time', e.target.value)} disabled={schedule[day].is_closed} /></td>
                      <td><input type="time" className="vw-input vw-input-sm" value={schedule[day].close_time} onChange={(e) => updateDay(day, 'close_time', e.target.value)} disabled={schedule[day].is_closed} /></td>
                      <td><input type="checkbox" className="vw-checkbox" checked={schedule[day].is_closed} onChange={(e) => updateDay(day, 'is_closed', e.target.checked)} /></td>
                      <td><input type="time" className="vw-input vw-input-sm" value={schedule[day].peak_start} onChange={(e) => updateDay(day, 'peak_start', e.target.value)} disabled={schedule[day].is_closed} /></td>
                      <td><input type="time" className="vw-input vw-input-sm" value={schedule[day].peak_end} onChange={(e) => updateDay(day, 'peak_end', e.target.value)} disabled={schedule[day].is_closed} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="vw-btn vw-btn-primary" style={{ marginTop: 16 }} onClick={handleSave} disabled={bulkMutation.isPending}>
              {bulkMutation.isPending ? 'Saving...' : <><IconCheck size={14} /> Save Schedule</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
