import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  getOwnerApplicationStatus,
  submitOwnerApplication,
} from '../../../api/ownerAuth';
import { IconZap } from '../../../components/icons';

const onboardingSchema = z.object({
  business_name: z.string().min(1, 'Business name is required'),
  business_type: z.string().min(1, 'Business type is required'),
  business_phone: z.string().min(1, 'Phone is required'),
  business_address: z.string().min(1, 'Address is required'),
  business_city: z.string().min(1, 'City is required'),
  business_registration_number: z.string().optional(),
});

const BUSINESS_TYPES = [
  { value: '', label: 'Select type...' },
  { value: 'individual', label: 'Individual / Sole Proprietor' },
  { value: 'llc', label: 'LLC' },
  { value: 'corporation', label: 'Corporation' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'other', label: 'Other' },
];

export default function OwnerOnboardingPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(onboardingSchema),
  });

  useEffect(() => {
    getOwnerApplicationStatus()
      .then(({ data }) => {
        if (data.has_application && data.status === 'approved') {
          navigate('/owner');
        } else if (data.has_application && data.status === 'pending') {
          navigate('/owner/pending');
        } else if (data.has_application && data.status === 'rejected') {
          navigate('/owner/pending');
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  }, [navigate]);

  const onSubmit = async (values) => {
    setError(null);
    setSubmitting(true);
    try {
      await submitOwnerApplication(values);
      navigate('/owner/pending');
    } catch (err) {
      const data = err.response?.data;
      if (data) {
        const messages = Object.entries(data)
          .filter(([k]) => k !== 'status')
          .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
          .join(' | ');
        setError(messages || 'Submission failed');
      } else {
        setError('Submission failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="vw-auth-page">
        <div className="vw-auth-card">
          <div className="vw-spinner" />
        </div>
      </div>
    );
  }

  return (
    <div className="vw-auth-page">
      <div className="vw-auth-card">
        <div className="vw-auth-logo">
          <span className="vw-auth-logo-icon">
            <IconZap size={28} />
          </span>
        </div>

        <h2 className="vw-auth-title">Complete Your Profile</h2>
        <p className="vw-auth-subtitle">Tell us about your business to get started</p>

        {error && (
          <div
            style={{
              background: '#fde8e8',
              color: 'var(--vw-danger)',
              padding: '0.6rem 0.75rem',
              borderRadius: 6,
              fontSize: '0.85rem',
              marginBottom: '1rem',
            }}
            role="alert"
          >
            {error}
          </div>
        )}

        <form className="vw-auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="vw-form-group">
            <label htmlFor="business_name" className="vw-label">Business Name</label>
            <input
              id="business_name"
              className="vw-input"
              placeholder="e.g. Austin EV Charging Co."
              {...register('business_name')}
            />
            {errors.business_name && (
              <div style={{ color: 'var(--vw-danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                {errors.business_name.message}
              </div>
            )}
          </div>

          <div className="vw-form-group">
            <label htmlFor="business_type" className="vw-label">Business Type</label>
            <select
              id="business_type"
              className="vw-select"
              {...register('business_type')}
            >
              {BUSINESS_TYPES.map((bizType) => (
                <option key={bizType.value} value={bizType.value}>{bizType.label}</option>
              ))}
            </select>
            {errors.business_type && (
              <div style={{ color: 'var(--vw-danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                {errors.business_type.message}
              </div>
            )}
          </div>

          <div className="vw-form-group">
            <label htmlFor="business_phone" className="vw-label">Business Phone</label>
            <input
              id="business_phone"
              type="tel"
              className="vw-input"
              placeholder="555-0100"
              {...register('business_phone')}
            />
            {errors.business_phone && (
              <div style={{ color: 'var(--vw-danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                {errors.business_phone.message}
              </div>
            )}
          </div>

          <div className="vw-form-group">
            <label htmlFor="business_address" className="vw-label">Business Address</label>
            <input
              id="business_address"
              className="vw-input"
              placeholder="123 Main St"
              {...register('business_address')}
            />
            {errors.business_address && (
              <div style={{ color: 'var(--vw-danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                {errors.business_address.message}
              </div>
            )}
          </div>

          <div className="vw-form-group">
            <label htmlFor="business_city" className="vw-label">City</label>
            <input
              id="business_city"
              className="vw-input"
              placeholder="Austin"
              {...register('business_city')}
            />
            {errors.business_city && (
              <div style={{ color: 'var(--vw-danger)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                {errors.business_city.message}
              </div>
            )}
          </div>

          <div className="vw-form-group">
            <label htmlFor="business_registration_number" className="vw-label">Registration Number (optional)</label>
            <input
              id="business_registration_number"
              className="vw-input"
              placeholder="Optional"
              {...register('business_registration_number')}
            />
          </div>

          <button
            type="submit"
            className="vw-btn vw-btn-primary"
            disabled={submitting}
            style={{ width: '100%', marginTop: '0.5rem' }}
          >
            {submitting ? (
              <>
                <div className="vw-spinner" style={{ width: 16, height: 16, marginRight: '0.5rem' }} />
                Submitting...
              </>
            ) : (
              'Submit Application'
            )}
          </button>
        </form>

        <p className="vw-auth-footer">
          Applications are reviewed within 24 hours.
        </p>
      </div>
    </div>
  );
}
