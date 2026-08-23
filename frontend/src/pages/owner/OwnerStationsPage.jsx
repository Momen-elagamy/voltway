import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerStations, deleteOwnerStation } from '../../api/owner';
import { LoadingState, EmptyState, StatusBadge } from '../../components/ui';
import { IconPlus, IconTrash, IconChevronRight } from '../../components/icons';

export default function OwnerStationsPage() {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'stations'],
    queryFn: () => getOwnerStations().then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOwnerStation,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['owner', 'stations'] }); setConfirmDelete(null); },
  });

  const stations = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">My Stations</h1>
          <Link to="/owner/stations/new" className="vw-btn vw-btn-primary vw-btn-sm">
            <IconPlus size={16} /> Add Station
          </Link>
        </div>
      </div>

      {isLoading ? <LoadingState /> : stations.length === 0 ? (
        <div className="vw-card">
          <EmptyState
            title="No stations yet"
            description="You haven't added any stations yet."
            action={<Link to="/owner/stations/new" className="vw-btn vw-btn-primary vw-btn-sm">Add Your First Station</Link>}
          />
        </div>
      ) : (
        <div className="vw-stations-grid">
          {stations.map((s) => (
            <div key={s.id} className="vw-card">
              <div className="vw-card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <h5 className="vw-card-title" style={{ margin: 0 }}>{s.name}</h5>
                  <StatusBadge status={s.status} />
                </div>
                <p style={{ color: 'var(--vw-text-muted)', fontSize: '0.85rem', margin: '0 0 4px' }}>{s.address}, {s.city}</p>
                <p style={{ color: 'var(--vw-text-muted)', fontSize: '0.85rem', margin: '0 0 12px' }}>{s.connector_count || 0} chargers</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/owner/stations/${s.id}`} className="vw-btn vw-btn-outline vw-btn-sm" style={{ flex: 1 }}>
                    Details <IconChevronRight size={14} />
                  </Link>
                  <Link to={`/owner/stations/${s.id}/chargers`} className="vw-btn vw-btn-outline vw-btn-sm" style={{ flex: 1 }}>
                    Chargers
                  </Link>
                  {confirmDelete === s.id ? (
                    <div style={{ display: 'flex', gap: 4, flex: 1 }}>
                      <button className="vw-btn vw-btn-danger vw-btn-sm" style={{ flex: 1 }} onClick={() => deleteMutation.mutate(s.id)} disabled={deleteMutation.isPending}>Confirm</button>
                      <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setConfirmDelete(null)}>Cancel</button>
                    </div>
                  ) : (
                    <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setConfirmDelete(s.id)}>
                      <IconTrash size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
