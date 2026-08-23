import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerStaff, addStaff, removeStaff } from '../../api/owner';
import { LoadingState, EmptyState } from '../../components/ui';
import { IconStaff, IconPlus, IconTrash } from '../../components/icons';
import { useState } from 'react';

export default function OwnerStaffPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ station: '', user: '', role: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'staff'],
    queryFn: () => getOwnerStaff().then((r) => r.data),
  });

  const addMutation = useMutation({
    mutationFn: addStaff,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['owner', 'staff'] }); setShowForm(false); setForm({ station: '', user: '', role: '' }); },
  });

  const removeMutation = useMutation({
    mutationFn: removeStaff,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'staff'] }),
  });

  const staff = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title"><IconStaff size={20} /> Staff</h1>
          <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : <><IconPlus size={14} /> Add Staff</>}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="vw-card" style={{ marginBottom: 24 }}>
          <div className="vw-card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16, alignItems: 'end' }}>
              <div>
                <label className="vw-label">Station ID</label>
                <input type="number" className="vw-input" value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value })} />
              </div>
              <div>
                <label className="vw-label">User ID</label>
                <input type="number" className="vw-input" value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} />
              </div>
              <div>
                <label className="vw-label">Role</label>
                <input className="vw-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="e.g. Operator" />
              </div>
              <div>
                <button className="vw-btn vw-btn-primary" style={{ width: '100%' }} onClick={() => addMutation.mutate({ ...form, station: parseInt(form.station), user: parseInt(form.user) })} disabled={addMutation.isPending}>Add</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isLoading ? <LoadingState /> : staff.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No staff members yet" />
        </div>
      ) : (
        <div className="vw-stations-grid">
          {staff.map((s) => (
            <div key={s.id} className="vw-card">
              <div className="vw-card-body">
                <h6 className="vw-card-title" style={{ marginBottom: 4 }}>{s.user_name}</h6>
                <div style={{ color: 'var(--vw-primary)', fontSize: '0.85rem', marginBottom: 8 }}>{s.role}</div>
                <div style={{ color: 'var(--vw-text-muted)', fontSize: '0.85rem', marginBottom: 4 }}>{s.user_email}</div>
                <div style={{ color: 'var(--vw-text-muted)', fontSize: '0.85rem', marginBottom: 12 }}>Station: {s.station_name}</div>
                <button className="vw-btn vw-btn-outline vw-btn-sm vw-btn-danger" onClick={() => removeMutation.mutate(s.id)}>
                  <IconTrash size={14} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
