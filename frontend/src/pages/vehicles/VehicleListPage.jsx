import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getVehicles, deleteVehicle } from '../../api/vehicles';
import { LoadingState, EmptyState, Badge, ConfirmDialog, PageHeader } from '../../components/ui';
import { IconPlus, IconEdit, IconTrash } from '../../components/icons';

const CONNECTOR_LABELS = {
  ccs: 'CCS',
  chademo: 'CHAdeMO',
  type2: 'Type 2 (Mennekes)',
  tesla: 'Tesla (NACS)',
  type1: 'Type 1 (J1772)',
};

export default function VehicleListPage() {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => getVehicles().then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteVehicle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setConfirmDelete(null);
    },
  });

  const vehicles = data?.results || [];

  return (
    <div className="vw-page-container">
      <PageHeader
        title="My Vehicles"
        subtitle="Keep your EV profiles ready for bookings and charger compatibility checks."
        actions={
          <Link to="/vehicles/new" className="vw-btn vw-btn-primary">
            <IconPlus size={16} /> Add Vehicle
          </Link>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : vehicles.length === 0 ? (
        <EmptyState
          title="You haven't added any vehicles yet."
          action={<Link to="/vehicles/new" className="vw-btn vw-btn-primary">Add Your First Vehicle</Link>}
        />
      ) : (
        <div className="vw-auto-grid">
          {vehicles.map((v) => (
            <div key={v.id} className="vw-card vw-vehicle-card">
              <div className="vw-card-body">
                <h3>{v.make} {v.model_name}</h3>
                <p className="vw-vehicle-meta">{v.year} &middot; {v.license_plate}</p>
                <div className="vw-chip-row">
                  <Badge variant="default">{CONNECTOR_LABELS[v.connector_type] || v.connector_type}</Badge>
                  <Badge variant="default">{v.battery_capacity} kWh</Badge>
                </div>
                <div className="vw-row-actions">
                  <Link
                    to={`/vehicles/${v.id}/edit`}
                    className="vw-btn vw-btn-secondary"
                  >
                    <IconEdit size={14} /> Edit
                  </Link>
                  {confirmDelete === v.id ? (
                    <>
                      <button
                        className="vw-btn vw-btn-danger"
                        onClick={() => deleteMutation.mutate(v.id)}
                        disabled={deleteMutation.isPending}
                      >
                        Confirm
                      </button>
                      <button
                        className="vw-btn vw-btn-ghost"
                        onClick={() => setConfirmDelete(null)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      className="vw-btn vw-btn-ghost"
                      onClick={() => setConfirmDelete(v.id)}
                    >
                      <IconTrash size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Vehicle"
        message="Are you sure you want to delete this vehicle? This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
        variant="danger"
      />
    </div>
  );
}
