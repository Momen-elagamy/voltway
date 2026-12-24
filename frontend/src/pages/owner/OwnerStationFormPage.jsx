import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { createOwnerStation, updateOwnerStation, getOwnerStation } from '../../api/owner';
import { IconArrowLeft } from '../../components/icons';
import { PageHeader, LoadingState } from '../../components/ui';
import 'leaflet/dist/leaflet.css';
import { useUi } from '../../lib/ui/UiContext';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DEFAULT_CENTER = [39.8283, -98.5795];
const coordinateField = (min, max) => z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.coerce.number({ message: 'Choose a location on the map' }).min(min).max(max)
);

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  address: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  latitude: coordinateField(-90, 90),
  longitude: coordinateField(-180, 180),
  opening_time: z.string().optional(),
  closing_time: z.string().optional(),
});

function formatApiError(error, t) {
  const data = error?.response?.data;
  if (!data) return t('Failed to save station.');
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([field, messages]) => {
      const text = Array.isArray(messages) ? messages.join(' ') : String(messages);
      return `${t(field.replaceAll('_', ' '))}: ${t(text)}`;
    })
    .join(' ');
}

function cleanPayload(values) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
}

function LocationEvents({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function RecenterMap({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, Math.max(map.getZoom(), 13));
    }
  }, [map, position]);
  return null;
}

function LocationPicker({ latitude, longitude, onPick }) {
  const { t, tf } = useUi();
  const [locating, setLocating] = useState(false);
  const selectedPosition = useMemo(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return [lat, lng];
  }, [latitude, longitude]);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onPick(position.coords.latitude, position.coords.longitude);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="vw-location-picker">
      <div className="vw-location-picker-head">
        <div>
          <h3 className="vw-card-title">{t('Station Location')}</h3>
          <p className="vw-card-subtitle">{t('Click the map to pin the exact station entrance or charger area.')}</p>
        </div>
        <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={useCurrentLocation} disabled={locating}>
          {locating ? 'Locating...' : 'Use my location'}
        </button>
      </div>

      <div className="vw-map-picker">
        <MapContainer center={selectedPosition || DEFAULT_CENTER} zoom={selectedPosition ? 13 : 4} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterMap position={selectedPosition} />
          <LocationEvents onPick={onPick} />
          {selectedPosition && <Marker position={selectedPosition} />}
        </MapContainer>
      </div>
    </div>
  );
}

const EMPTY_VALUES = {
  name: '',
  description: '',
  address: '',
  city: '',
  latitude: '',
  longitude: '',
  opening_time: '',
  closing_time: '',
};

export default function OwnerStationFormPage() {
  const { t, tf, dir, lang } = useUi();
  const navigate = useNavigate();
  const { id } = useParams();
  const queryClient = useQueryClient();
  const isEdit = Boolean(id);
  const [imageFile, setImageFile] = useState(null);

  const { data: station, isLoading: isLoadingStation } = useQuery({
    queryKey: ['owner', 'station', id],
    queryFn: () => getOwnerStation(id).then((r) => r.data),
    enabled: isEdit,
  });

  const { register, control, handleSubmit, setValue, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (isEdit && station) {
      reset({
        name: station.name || '',
        description: station.description || '',
        address: station.address || '',
        city: station.city || '',
        latitude: station.latitude ?? '',
        longitude: station.longitude ?? '',
        opening_time: station.opening_time || '',
        closing_time: station.closing_time || '',
      });
    }
  }, [isEdit, station, reset]);

  const saveMutation = useMutation({
    mutationFn: (values) => {
      const payload = new FormData();
      Object.entries(cleanPayload(values)).forEach(([key, value]) => {
        payload.append(key, value);
      });
      if (imageFile) payload.append('image', imageFile);
      return isEdit
        ? updateOwnerStation(id, payload)
        : createOwnerStation(payload);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'station', id] });
      queryClient.invalidateQueries({ queryKey: ['owner', 'stations'] });
      queryClient.invalidateQueries({ queryKey: ['stations'] });
      navigate(`/owner/stations/${res.data.id}`);
    },
  });

  const latitude = useWatch({ control, name: 'latitude' });
  const longitude = useWatch({ control, name: 'longitude' });
  const setLocation = (lat, lng) => {
    setValue('latitude', Number(lat).toFixed(6), { shouldDirty: true, shouldValidate: true });
    setValue('longitude', Number(lng).toFixed(6), { shouldDirty: true, shouldValidate: true });
  };

  if (isEdit && isLoadingStation) return <LoadingState />;
  if (isEdit && !station) {
    return (
      <div className="vw-page-container" dir={dir}>
        <Link to="/owner/stations" className="vw-link-muted vw-back-link">
          <IconArrowLeft size={14} /> Back to stations
        </Link>
        <div className="vw-alert vw-alert-danger">{t('Station not found')}</div>
      </div>
    );
  }

  return (
    <div className="vw-page-container">
      <Link to={isEdit ? `/owner/stations/${id}` : '/owner/stations'} className="vw-link-muted vw-back-link">
        <IconArrowLeft size={14} /> {isEdit ? t('Back to station') : t('Back to stations')}
      </Link>
      <PageHeader
        title={isEdit ? tf('Edit {name}', { name: station?.name || t('Station') }) : t('Add New Station')}
        subtitle={
          isEdit
            ? 'Update the station profile and adjust its pinned location.'
            : 'Create the station profile and pin its exact location for drivers and reviewers.'
        }
      />

      <div className="vw-card vw-station-form-card">
        <div className="vw-card-body">
          <form onSubmit={handleSubmit((v) => saveMutation.mutate(v))}>
            {isEdit && station?.status === 'pending_review' && (
              <div className="vw-alert vw-alert-warning" style={{ marginBottom: '1rem' }}>
                This station is awaiting admin approval. Edits will be reviewed before going live.
              </div>
            )}
            <div className="vw-form-group">
              <label className="vw-label">{t('Station Name *')}</label>
              <input className={`vw-input ${errors.name ? 'vw-input-error' : ''}`} {...register('name')} placeholder={t('e.g. VoltWay Downtown')} />
              {errors.name && <span className="vw-form-error">{errors.name.message}</span>}
            </div>

            <div className="vw-form-group">
              <label className="vw-label">{t('Description')}</label>
              <textarea className="vw-textarea" rows={3} {...register('description')} placeholder={t('Describe your station...')} />
            </div>

            <div className="vw-form-row">
              <div className="vw-form-group">
                <label className="vw-label">{t('Address *')}</label>
                <input className={`vw-input ${errors.address ? 'vw-input-error' : ''}`} {...register('address')} placeholder={t('123 Main St')} />
                {errors.address && <span className="vw-form-error">{errors.address.message}</span>}
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('City *')}</label>
                <input className={`vw-input ${errors.city ? 'vw-input-error' : ''}`} {...register('city')} placeholder={t('New York')} />
                {errors.city && <span className="vw-form-error">{errors.city.message}</span>}
              </div>
            </div>

            <LocationPicker latitude={latitude} longitude={longitude} onPick={setLocation} />

            <div className="vw-form-row">
              <div className="vw-form-group">
                <label className="vw-label">{t('Latitude *')}</label>
                <input type="number" step="any" className={`vw-input ${errors.latitude ? 'vw-input-error' : ''}`} {...register('latitude')} placeholder="40.7128" />
                {errors.latitude && <span className="vw-form-error">{errors.latitude.message}</span>}
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Longitude *')}</label>
                <input type="number" step="any" className={`vw-input ${errors.longitude ? 'vw-input-error' : ''}`} {...register('longitude')} placeholder="-74.0060" />
                {errors.longitude && <span className="vw-form-error">{errors.longitude.message}</span>}
              </div>
            </div>

            <div className="vw-form-row">
              <div className="vw-form-group">
                <label className="vw-label">{t('Opening Time')}</label>
                <input type="time" className="vw-input" {...register('opening_time')} />
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Closing Time')}</label>
                <input type="time" className="vw-input" {...register('closing_time')} />
              </div>
            </div>

            <div className="vw-form-group">
              <label className="vw-label">{t('Station photo (optional)')}</label>
              {(isEdit ? station?.image : null) && !imageFile && (
                <img src={station.image} alt="" className="vw-form-image-preview" />
              )}
              {imageFile && (
                <img
                  src={URL.createObjectURL(imageFile)}
                  alt=""
                  className="vw-form-image-preview"
                  style={{ marginBottom: '0.5rem' }}
                />
              )}
              <input
                type="file"
                accept="image/*"
                className="vw-input"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
              <span className="vw-form-hint">{t('JPG, PNG or SVG — shown on the station card and details page.')}</span>
            </div>

            {saveMutation.isError && (
              <div className="vw-alert vw-alert-danger vw-form-alert">
                {formatApiError(saveMutation.error, t)}
              </div>
            )}

            <div className="vw-form-actions">
              <button type="submit" className="vw-btn vw-btn-primary" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Station'}
              </button>
              <Link to={isEdit ? `/owner/stations/${id}` : '/owner/stations'} className="vw-btn vw-btn-ghost">{t('Cancel')}</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
