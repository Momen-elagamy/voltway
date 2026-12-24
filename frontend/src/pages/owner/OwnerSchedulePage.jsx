import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerSchedule, bulkUpdateSchedule, getOwnerStations } from '../../api/owner';
import { LoadingState } from '../../components/ui';
import SelectMenu from '../../components/SelectMenu';
import { IconSchedule, IconCheck } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const defaultSchedule = DAYS.reduce((acc, day) => {
  acc[day] = { open_time: '08:00', close_time: '22:00', is_closed: false, peak_start: '', peak_end: '' };
  return acc;
}, {});

export default function OwnerSchedulePage() {
  const { t, tf, dir, lang } = useUi();
  const queryClient = useQueryClient();
  const [stationId, setStationId] = useState('');
  const [schedule, setSchedule] = useState(defaultSchedule);
  const [savedFlash, setSavedFlash] = useState(false);

  const { data: stationsData } = useQuery({
    queryKey: ['owner', 'stations'],
    queryFn: () => getOwnerStations().then((r) => r.data),
  });

  const stations = useMemo(() => stationsData?.results || [], [stationsData]);
  const selectedId = stationId || String(stations[0]?.id || '');

  const stationOptions = useMemo(() => (
    stations.map((s) => ({ value: String(s.id), label: s.name, hint: s.city }))
  ), [stations]);

  const { isLoading } = useQuery({
    queryKey: ['owner', 'schedule', selectedId],
    queryFn: () => getOwnerSchedule({ station: selectedId }).then((r) => {
      const items = r.data?.results || r.data || [];
      if (items.length > 0) {
        setSchedule(() => {
          const merged = { ...defaultSchedule };
          items.forEach((item) => {
            if (item.day_of_week && merged[item.day_of_week]) {
              merged[item.day_of_week] = {
                open_time: item.open_time || '08:00',
                close_time: item.close_time || '22:00',
                is_closed: Boolean(item.is_closed),
                peak_start: (item.peak_start || '').slice(0, 5),
                peak_end: (item.peak_end || '').slice(0, 5),
              };
            }
          });
          return merged;
        });
      } else {
        setSchedule({ ...defaultSchedule });
      }
      return r.data;
    }),
    enabled: !!selectedId,
  });

  const bulkMutation = useMutation({
    mutationFn: () => bulkUpdateSchedule({
      station_id: parseInt(selectedId),
      schedule: DAYS.map((day) => ({
        day_of_week: day,
        ...schedule[day],
        peak_start: schedule[day].peak_start || null,
        peak_end: schedule[day].peak_end || null,
      })),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'schedule'] });
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2500);
    },
  });

  const updateDay = (day, field, value) => {
    setSchedule((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const applyWeekdaysToAll = () => {
    const monday = schedule.monday;
    setSchedule((prev) => {
      const next = { ...prev };
      DAYS.filter((d) => d !== 'monday').forEach((day) => {
        next[day] = { ...monday };
      });
      return next;
    });
  };

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            <IconSchedule size={20} /> {t('Schedule')}
            <span className="vw-map-count">{tf('{n} stations', { n: stations.length })}</span>
          </h1>
          <div style={{ minWidth: 260 }}>
            <SelectMenu
              value={selectedId}
              onChange={setStationId}
              options={stationOptions}
              placeholder={t('Select a station')}
              searchable
            />
          </div>
        </div>
      </div>

      {!selectedId || isLoading ? (
        <div className="vw-card">
          <LoadingState />
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
            <small className="vw-text-muted">{t('Edit the weekly opening hours and peak window for this station.')}</small>
            <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={applyWeekdaysToAll}>
              Copy Monday to all days
            </button>
          </div>

          <div className="vw-card">
            <div className="vw-card-body" style={{ paddingTop: 14 }}>
              <div className="vw-table-wrap">
                <table className="vw-table">
                  <thead>
                    <tr>
                      <th>{t('Day')}</th>
                      <th>{t('Open')}</th>
                      <th>{t('Close')}</th>
                      <th>{t('Closed')}</th>
                      <th>{t('Peak Start')}</th>
                      <th>{t('Peak End')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS.map((day) => (
                      <tr key={day} style={schedule[day].is_closed ? { opacity: 0.55 } : undefined}>
                        <td data-label={t('Day')} style={{ fontWeight: 700, textTransform: 'capitalize' }}>{day}</td>
                        <td data-label={t('Open')}><input type="time" className="vw-input vw-input-sm" value={schedule[day].open_time} onChange={(e) => updateDay(day, 'open_time', e.target.value)} disabled={schedule[day].is_closed} /></td>
                        <td data-label={t('Close')}><input type="time" className="vw-input vw-input-sm" value={schedule[day].close_time} onChange={(e) => updateDay(day, 'close_time', e.target.value)} disabled={schedule[day].is_closed} /></td>
                        <td data-label={t('Closed')}><input type="checkbox" checked={schedule[day].is_closed} onChange={(e) => updateDay(day, 'is_closed', e.target.checked)} /></td>
                        <td data-label={t('Peak Start')}><input type="time" className="vw-input vw-input-sm" value={schedule[day].peak_start} onChange={(e) => updateDay(day, 'peak_start', e.target.value)} disabled={schedule[day].is_closed} /></td>
                        <td data-label={t('Peak End')}><input type="time" className="vw-input vw-input-sm" value={schedule[day].peak_end} onChange={(e) => updateDay(day, 'peak_end', e.target.value)} disabled={schedule[day].is_closed} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, flexWrap: 'wrap', gap: 10 }}>
                {savedFlash ? (
                  <span className="vw-st-pill ss-in_progress"><i />{t('Saved successfully ✓')}</span>
                ) : (
                  <span className="vw-form-hint">{t('Changes apply after saving.')}</span>
                )}
                <button
                  className="vw-btn vw-btn-primary"
                  onClick={() => bulkMutation.mutate()}
                  disabled={bulkMutation.isPending}
                >
                  {bulkMutation.isPending ? 'Saving...' : <><IconCheck size={14} /> {t('Save Schedule')}</>}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
