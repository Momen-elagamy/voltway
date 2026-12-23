import { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getVehicle, createVehicle, updateVehicle } from '../../api/vehicles';
import { LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const vehicleSchema = z.object({
  make: z.string().min(1, 'Make is required'),
  model_name: z.string().min(1, 'Model is required'),
  year: z.coerce.number().int().min(2000, 'Year must be 2000 or later').max(2030, 'Year must be 2030 or earlier'),
  battery_capacity: z.coerce.number().positive('Must be positive'),
  license_plate: z.string().min(1, 'License plate is required'),
  connector_type: z.enum(['ccs', 'chademo', 'type2', 'tesla', 'type1'], {
    errorMap: () => ({ message: 'Select a connector type' }),
  }),
});

export default function VehicleFormPage() {
  const { t, dir } = useUi();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: existing, isLoading: loadingExisting } = useQuery({
    queryKey: ['vehicle', id],
    queryFn: () => getVehicle(id).then((r) => r.data),
    enabled: isEdit,
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      make: '',
      model_name: '',
      year: new Date().getFullYear(),
      battery_capacity: '',
      license_plate: '',
      connector_type: '',
    },
  });

  useEffect(() => {
    if (existing) {
      reset({
        make: existing.make,
        model_name: existing.model_name,
        year: existing.year,
        battery_capacity: existing.battery_capacity,
        license_plate: existing.license_plate,
        connector_type: existing.connector_type,
      });
    }
  }, [existing, reset]);

  const mutation = useMutation({
    mutationFn: (values) =>
      isEdit ? updateVehicle(id, values) : createVehicle(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      navigate('/vehicles');
    },
  });

  if (isEdit && loadingExisting) return <LoadingState />;

  return (
    <div className="vw-page-container" dir={dir} style={{ maxWidth: 600 }}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">{isEdit ? t('veh.editTitle') : t('veh.add')}</h1>
      </div>

      {mutation.isError && (
        <div className="vw-alert vw-alert-danger">
          {mutation.error.response?.data?.detail || t('veh.somethingWrong')}
        </div>
      )}

      <div className="vw-card">
        <div className="vw-card-body">
          <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--vw-space-4)' }}>
              <div className="vw-form-group">
                <label htmlFor="make" className="vw-label">{t('veh.make')}</label>
                <input
                  id="make"
                  className={`vw-input ${errors.make ? 'vw-input-error' : ''}`}
                  placeholder={t('veh.makeHint')}
                  {...register('make')}
                />
                {errors.make && <span className="vw-form-error">{errors.make.message}</span>}
              </div>
              <div className="vw-form-group">
                <label htmlFor="model_name" className="vw-label">{t('veh.model')}</label>
                <input
                  id="model_name"
                  className={`vw-input ${errors.model_name ? 'vw-input-error' : ''}`}
                  placeholder={t('veh.modelHint')}
                  {...register('model_name')}
                />
                {errors.model_name && <span className="vw-form-error">{errors.model_name.message}</span>}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--vw-space-4)' }}>
              <div className="vw-form-group">
                <label htmlFor="year" className="vw-label">{t('veh.year')}</label>
                <input
                  id="year"
                  type="number"
                  className={`vw-input ${errors.year ? 'vw-input-error' : ''}`}
                  {...register('year')}
                />
                {errors.year && <span className="vw-form-error">{errors.year.message}</span>}
              </div>
              <div className="vw-form-group">
                <label htmlFor="battery_capacity" className="vw-label">{t('veh.battery')}</label>
                <input
                  id="battery_capacity"
                  type="number"
                  step="0.1"
                  className={`vw-input ${errors.battery_capacity ? 'vw-input-error' : ''}`}
                  placeholder={t('veh.batteryHint')}
                  {...register('battery_capacity')}
                />
                {errors.battery_capacity && <span className="vw-form-error">{errors.battery_capacity.message}</span>}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--vw-space-4)', marginBottom: 'var(--vw-space-6)' }}>
              <div className="vw-form-group">
                <label htmlFor="license_plate" className="vw-label">{t('veh.plate')}</label>
                <input
                  id="license_plate"
                  className={`vw-input ${errors.license_plate ? 'vw-input-error' : ''}`}
                  placeholder={t('veh.plateHint')}
                  {...register('license_plate')}
                />
                {errors.license_plate && <span className="vw-form-error">{errors.license_plate.message}</span>}
              </div>
              <div className="vw-form-group">
                <label htmlFor="connector_type" className="vw-label">{t('veh.connectorType')}</label>
                <select
                  id="connector_type"
                  className={`vw-select ${errors.connector_type ? 'vw-input-error' : ''}`}
                  {...register('connector_type')}
                >
                  <option value="">{t('veh.select')}</option>
                  <option value="ccs">CCS (Combined Charging System)</option>
                  <option value="chademo">CHAdeMO</option>
                  <option value="type2">Type 2 (Mennekes)</option>
                  <option value="tesla">Tesla (NACS)</option>
                  <option value="type1">Type 1 (J1772)</option>
                </select>
                {errors.connector_type && <span className="vw-form-error">{errors.connector_type.message}</span>}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 'var(--vw-space-3)' }}>
              <button
                type="submit"
                className="vw-btn vw-btn-primary"
                style={{ flex: 1 }}
                disabled={mutation.isPending}
              >
                {mutation.isPending ? t('veh.saving') : isEdit ? t('veh.save') : t('veh.add')}
              </button>
              <Link to="/vehicles" className="vw-btn vw-btn-ghost" style={{ flex: 1, justifyContent: 'center' }}>
                {t('common.cancel')}
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
