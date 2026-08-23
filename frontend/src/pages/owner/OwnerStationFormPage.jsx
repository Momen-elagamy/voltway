import { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { createOwnerStation } from '../../api/owner';
import { IconArrowLeft } from '../../components/icons';
import { PageHeader } from '../../components/ui';
import 'leaflet/dist/leaflet.css';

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

function formatApiError(error) {
  const data = error?.response?.data;
  if (!data) return 'Failed to create station.';
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([field, messages]) => {
      const text = Array.isArray(messages) ? messages.join(' ') : String(messages);
      return `${field.replaceAll('_', ' ')}: ${text}`;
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
          <h3 className="vw-card-title">Station Location</h3>
          <p className="vw-card-subtitle">Click the map to pin the exact station entrance or charger area.</p>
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

export default function OwnerStationFormPage() {
  const navigate = useNavigate();
  const { register, control, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      address: '',
      city: '',
      latitude: '',
      longitude: '',
      opening_time: '',
      closing_time: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (values) => createOwnerStation(cleanPayload(values)),
    onSuccess: (res) => navigate(`/owner/stations/${res.data.id}`),
  });

  const latitude = useWatch({ control, name: 'latitude' });
  const longitude = useWatch({ control, name: 'longitude' });
  const setLocation = (lat, lng) => {
    setValue('latitude', Number(lat).toFixed(6), { shouldDirty: true, shouldValidate: true });
    setValue('longitude', Number(lng).toFixed(6), { shouldDirty: true, shouldValidate: true });
  };

  return (
    <div className="vw-page-container">
      <Link to="/owner/stations" className="vw-link-muted vw-back-link">
        <IconArrowLeft size={14} /> Back to stations
      </Link>
      <PageHeader
        title="Add New Station"
        subtitle="Create the station profile and pin its exact location for drivers and reviewers."
      />

      <div className="vw-card vw-station-form-card">
        <div className="vw-card-body">
          <form onSubmit={handleSubmit((v) => createMutation.mutate(v))}>
            <div className="vw-form-group">
              <label className="vw-label">Station Name *</label>
              <input className={`vw-input ${errors.name ? 'vw-input-error' : ''}`} {...register('name')} placeholder="e.g. VoltWay Downtown" />
              {errors.name && <span className="vw-form-error">{errors.name.message}</span>}
            </div>

            <div className="vw-form-group">
              <label className="vw-label">Description</label>
              <textarea className="vw-textarea" rows={3} {...register('description')} placeholder="Describe your station..." />
            </div>

            <div className="vw-form-row">
              <div className="vw-form-group">
                <label className="vw-label">Address *</label>
                <input className={`vw-input ${errors.address ? 'vw-input-error' : ''}`} {...register('address')} placeholder="123 Main St" />
                {errors.address && <span className="vw-form-error">{errors.address.message}</span>}
              </div>
              <div className="vw-form-group">
                <label className="vw-label">City *</label>
                <input className={`vw-input ${errors.city ? 'vw-input-error' : ''}`} {...register('city')} placeholder="New York" />
                {errors.city && <span className="vw-form-error">{errors.city.message}</span>}
              </div>
            </div>

            <LocationPicker latitude={latitude} longitude={longitude} onPick={setLocation} />

            <div className="vw-form-row">
              <div className="vw-form-group">
                <label className="vw-label">Latitude *</label>
                <input type="number" step="any" className={`vw-input ${errors.latitude ? 'vw-input-error' : ''}`} {...register('latitude')} placeholder="40.7128" />
                {errors.latitude && <span className="vw-form-error">{errors.latitude.message}</span>}
              </div>
              <div className="vw-form-group">
                <label className="vw-label">Longitude *</label>
                <input type="number" step="any" className={`vw-input ${errors.longitude ? 'vw-input-error' : ''}`} {...register('longitude')} placeholder="-74.0060" />
                {errors.longitude && <span className="vw-form-error">{errors.longitude.message}</span>}
              </div>
            </div>

            <div className="vw-form-row">
              <div className="vw-form-group">
                <label className="vw-label">Opening Time</label>
                <input type="time" className="vw-input" {...register('opening_time')} />
              </div>
              <div className="vw-form-group">
                <label className="vw-label">Closing Time</label>
                <input type="time" className="vw-input" {...register('closing_time')} />
              </div>
            </div>

            {createMutation.isError && (
              <div className="vw-alert vw-alert-danger vw-form-alert">
                {formatApiError(createMutation.error)}
              </div>
            )}

            <div className="vw-form-actions">
              <button type="submit" className="vw-btn vw-btn-primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Station'}
              </button>
              <Link to="/owner/stations" className="vw-btn vw-btn-ghost">Cancel</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
