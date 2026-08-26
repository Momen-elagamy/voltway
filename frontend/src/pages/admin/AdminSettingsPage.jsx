import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createNotificationTemplate,
  deleteNotificationTemplate,
  getNotificationTemplates,
  updateNotificationTemplate,
} from '../../api/admin';
import {
  Badge, ConfirmDialog, EmptyState, ErrorState, LoadingState, Modal, PageHeader,
  Tabs,
} from '../../components/ui';
import { formatDateTime } from '../../lib/format';
import { useToast } from '../../components/Toast';

export default function AdminSettingsPage() {
  const [tab, setTab] = useState('templates');

  return (
    <div className="vw-page-container">
      <PageHeader
        title="System Settings"
        subtitle="Platform-wide configuration. Notification templates control every message users receive."
      />
      <Tabs
        tabs={[{ key: 'templates', label: 'Notification Templates' }]}
        active={tab}
        onChange={setTab}
      />
      {tab === 'templates' && <TemplatesManager />}
    </div>
  );
}

function TemplatesManager() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null); // template object or 'new'
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notification-templates'],
    queryFn: () => getNotificationTemplates().then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteNotificationTemplate(id),
    onSuccess: () => {
      toast.success('Template deleted.');
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ['notification-templates'] });
    },
    onError: () => toast.error('Could not delete the template.'),
  });

  const templates = data?.results || data || [];

  return (
    <>
      <div className="vw-filter-row">
        <button type="button" className="vw-btn vw-btn-primary" onClick={() => setEditing('new')}>
          New template
        </button>
      </div>

      {isError ? (
        <ErrorState message="Could not load templates." onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : templates.length === 0 ? (
        <EmptyState
          title="No custom templates yet."
          description="Notifications fall back to sensible built-in copy until you define templates."
        />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">Title</th>
                <th scope="col">Message</th>
                <th scope="col">Status</th>
                <th scope="col">Updated</th>
                <th scope="col"><span className="vw-visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {templates.map((template) => (
                <tr key={template.id}>
                  <td className="vw-cell-strong">{template.key}</td>
                  <td>{template.title}</td>
                  <td className="vw-cell-subtitle" style={{ maxWidth: 320 }}>
                    {template.message.length > 90 ? `${template.message.slice(0, 90)}…` : template.message}
                  </td>
                  <td>
                    <Badge variant={template.is_active ? 'success' : 'muted'}>
                      {template.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td>{formatDateTime(template.updated_at)}</td>
                  <td>
                    <div className="vw-btn-row-nowrap">
                      <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setEditing(template)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="vw-btn vw-btn-ghost vw-btn-sm"
                        onClick={() => setDeleting(template)}
                        aria-label={`Delete ${template.key}`}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TemplateEditorModal
        template={editing === 'new' ? null : editing}
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          queryClient.invalidateQueries({ queryKey: ['notification-templates'] });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete template "${deleting?.key}"?`}
        message="Notifications of this type will fall back to the built-in copy."
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate(deleting.id)}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

const PLACEHOLDER_HINT =
  'Placeholders like {station}, {name}, {title} are replaced per notification; unknown ones fall back safely.';

function TemplateEditorModal({ template, open, onClose, onSaved }) {
  const toast = useToast();
  const isNew = !template;
  const [key, setKey] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // Sync form when a different template is opened.
  const [lastId, setLastId] = useState(null);
  if ((template?.id ?? 'new') !== lastId && open) {
    setLastId(template?.id ?? 'new');
    setKey(template?.key || '');
    setTitle(template?.title || '');
    setMessage(template?.message || '');
    setIsActive(template?.is_active ?? true);
    setError(null);
  }

  const save = async (event) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (isNew) {
        await createNotificationTemplate({ key: key.trim(), title, message, is_active: isActive });
      } else {
        await updateNotificationTemplate(template.id, { title, message, is_active: isActive });
      }
      toast.success(isNew ? 'Template created.' : 'Template updated.');
      onSaved();
    } catch (err) {
      const data = err.response?.data;
      setError(
        data?.key?.[0] || data?.title?.[0] || data?.message?.[0] ||
          data?.detail || 'Could not save the template.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="template-editor-title" size="lg">
      <h3 id="template-editor-title" className="vw-modal-title">
        {isNew ? 'New notification template' : `Edit ${template.key}`}
      </h3>
      <form onSubmit={save} noValidate className="vw-stack-sm">
        {error && <div className="vw-alert vw-alert-danger" role="alert">{error}</div>}

        <div className="vw-form-group">
          <label htmlFor="tpl-key" className="vw-label">Type key {isNew ? '' : '(fixed)'}</label>
          <input
            id="tpl-key"
            className="vw-input"
            value={isNew ? key : template.key}
            onChange={(e) => setKey(e.target.value)}
            disabled={!isNew}
            placeholder="booking_confirmed"
            required={isNew}
          />
        </div>

        <div className="vw-form-group">
          <label htmlFor="tpl-title" className="vw-label">Title</label>
          <input
            id="tpl-title"
            className="vw-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Booking confirmed at {station}"
            required
          />
        </div>

        <div className="vw-form-group">
          <label htmlFor="tpl-message" className="vw-label">Message</label>
          <textarea
            id="tpl-message"
            className="vw-textarea"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Your booking for {station} was confirmed."
            required
          />
          <p className="vw-form-hint">{PLACEHOLDER_HINT}</p>
        </div>

        <div className="vw-user-active-row">
          <div>
            <strong>Active</strong>
            <small>Inactive templates are ignored.</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            className={`vw-toggle${isActive ? ' is-on' : ''}`}
            onClick={() => setIsActive((v) => !v)}
          >
            <i />
          </button>
        </div>

        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="vw-btn vw-btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save template'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
