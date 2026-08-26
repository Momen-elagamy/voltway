import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getVehicles, deleteVehicle } from '../../api/vehicles';
import { LoadingState, EmptyState, ErrorState, Badge, ConfirmDialog, PageHeader } from '../../components/ui';
import { IconPlus, IconEdit, IconTrash, IconVehicle } from '../../components/icons';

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

  const { data, isLoading, isError, refetch } = useQuery({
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

      {deleteMutation.isError && (
        <div className="vw-alert vw-alert-danger" role="alert">
          Could not delete this vehicle. Please try again.
        </div>
      )}

      {isError ? (
        <ErrorState message="We couldn't load your vehicles." onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : vehicles.length === 0 ? (
        <EmptyState
          title="You haven't added any vehicles yet."
          description="Add your EV to speed up bookings and check connector compatibility."
          action={<Link to="/vehicles/new" className="vw-btn vw-btn-primary">Add Your First Vehicle</Link>}
        />
      ) : (
        <div className="vw-auto-grid">
          {vehicles.map((v) => (
            <div key={v.id} className="vw-card vw-vehicle-card">
              <div className="vw-card-body">
                <div className="vw-vehicle-head">
                  <span className="vw-vehicle-glyph"><IconVehicle size={20} /></span>
                  <div className="vw-vehicle-id">
                    <h3>{v.make} {v.model_name}</h3>
                    <p className="vw-vehicle-meta">{v.year}</p>
                  </div>
                  <Badge variant="default">{v.battery_capacity} kWh</Badge>
                </div>

                <div className="vw-vehicle-plate" title="License plate">{v.license_plate}</div>

                <div className="vw-chip-row">
                  <Badge variant="default">{CONNECTOR_LABELS[v.connector_type] || v.connector_type}</Badge>
                </div>

                <div className="vw-row-actions">
                  <Link
                    to={`/vehicles/${v.id}/edit`}
                    className="vw-btn vw-btn-secondary"
                  >
                    <IconEdit size={14} /> Edit
                  </Link>
                  <button
                    className="vw-btn vw-btn-ghost"
                    aria-label={`Delete ${v.make} ${v.model_name}`}
                    onClick={() => setConfirmDelete(v.id)}
                  >
                    <IconTrash size={14} /> Delete
                  </button>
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
