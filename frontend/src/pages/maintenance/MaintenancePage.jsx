import { useEffect, useState } from 'react';
import { Plus, CheckCircle2, Play, Trash2 } from 'lucide-react';
import { maintenanceApi } from '../../api/maintenanceApi';
import { vehicleApi } from '../../api/vehicleApi';
import { useToast } from '../../context/ToastContext';
import { formatDateIST, formatINR, getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';

const TODAY_ISO = new Date().toISOString().slice(0, 10);

const EMPTY_FORM = {
  vehicleNumber: '',
  serviceType: '',
  serviceCenter: '',
  cost: '',
  scheduledDate: TODAY_ISO,
  status: 'IN_PROGRESS',
  description: '',
};

export default function MaintenancePage() {
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [mList, vList] = await Promise.all([maintenanceApi.getAll(), vehicleApi.getAll()]);
      setRecords(mList || []);
      setVehicles(vList || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load maintenance records'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openModal = () => {
    setForm({
      ...EMPTY_FORM,
      vehicleNumber: vehicles[0]?.vehicleNumber || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.vehicleNumber || !form.serviceType.trim()) {
      setFormError('Vehicle and service type are required.');
      return;
    }
    setSaving(true);
    try {
      await maintenanceApi.create({
        vehicleNumber: form.vehicleNumber,
        serviceType: form.serviceType.trim(),
        serviceCenter: form.serviceCenter.trim() || null,
        cost: form.cost ? Number(form.cost) : null,
        scheduledDate: form.scheduledDate || TODAY_ISO,
        status: form.status,
        description: form.description.trim() || null,
      });
      showToast('Maintenance record saved', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to create maintenance record'));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (id, nextStatus) => {
    try {
      await maintenanceApi.updateStatus(id, nextStatus);
      showToast(`Maintenance updated to ${nextStatus}`, 'success');
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update status'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await maintenanceApi.remove(deleteTarget.id);
      showToast('Maintenance record deleted', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete record'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'vehicleNumber', header: 'Vehicle', render: (m) => <strong>{m.vehicleNumber}</strong> },
    { key: 'serviceType', header: 'Service Type' },
    { key: 'serviceCenter', header: 'Service Center', render: (m) => m.serviceCenter || 'Not specified' },
    { key: 'scheduledDate', header: 'Scheduled', render: (m) => formatDateIST(m.scheduledDate) },
    { key: 'completedDate', header: 'Completed', render: (m) => formatDateIST(m.completedDate) },
    { key: 'cost', header: 'Cost (INR)', render: (m) => formatINR(m.cost) },
    { key: 'status', header: 'Status', render: (m) => <StatusBadge status={m.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (m) => (
        <div className="toolbar-group">
          {m.status === 'SCHEDULED' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleUpdateStatus(m.id, 'IN_PROGRESS')}
            >
              <Play size={13} /> Start
            </button>
          )}
          {(m.status === 'SCHEDULED' || m.status === 'IN_PROGRESS') && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleUpdateStatus(m.id, 'COMPLETED')}
            >
              <CheckCircle2 size={13} /> Complete
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            title="Delete Record"
            onClick={() => setDeleteTarget(m)}
            style={{ color: 'var(--danger)' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageHeader
        title="Vehicle Maintenance"
        subtitle="Schedule and complete servicing records with automatic fleet availability synchronization."
        actions={
          <button type="button" className="btn btn-primary" onClick={openModal} disabled={vehicles.length === 0}>
            <Plus size={16} /> Log Maintenance
          </button>
        }
      />

      <DataTable
        columns={columns}
        rows={records}
        emptyTitle="No maintenance records"
        emptyDescription="Schedule periodic inspection or repairs for any registered vehicle."
      />

      <Modal
        open={modalOpen}
        title="Log Vehicle Maintenance"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="maintenance-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Record'}
            </button>
          </>
        }
      >
        <form id="maintenance-form" onSubmit={handleCreate} className="form-grid">
          <div className="form-field">
            <label htmlFor="m-vehicle">Vehicle *</label>
            <select
              id="m-vehicle"
              className="select"
              value={form.vehicleNumber}
              onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.vehicleNumber}>
                  {v.vehicleNumber} ({v.status})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="m-type">Service Type *</label>
            <input
              id="m-type"
              className="input"
              value={form.serviceType}
              onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
              placeholder="e.g., Periodic Service, Brake Inspection"
            />
          </div>
          <div className="form-field">
            <label htmlFor="m-center">Service Center</label>
            <input
              id="m-center"
              className="input"
              value={form.serviceCenter}
              onChange={(e) => setForm({ ...form, serviceCenter: e.target.value })}
              placeholder="Authorized workshop name"
            />
          </div>
          <div className="form-field">
            <label htmlFor="m-cost">Estimated / Actual Cost (INR ₹)</label>
            <input
              id="m-cost"
              type="number"
              min="0"
              step="50"
              className="input"
              value={form.cost}
              onChange={(e) => setForm({ ...form, cost: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label htmlFor="m-date">Scheduled Date</label>
            <input
              id="m-date"
              type="date"
              className="input"
              value={form.scheduledDate}
              onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label htmlFor="m-status">Initial Status</label>
            <select
              id="m-status"
              className="select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="IN_PROGRESS">IN_PROGRESS (Marks vehicle MAINTENANCE)</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="m-desc">Notes</label>
            <textarea
              id="m-desc"
              rows={3}
              className="textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Work description or inspection findings"
            />
          </div>
          {formError && (
            <div className="field-error" style={{ gridColumn: '1 / -1' }}>
              {formError}
            </div>
          )}
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Maintenance Record"
        message={`Remove maintenance record #${deleteTarget?.id} for ${deleteTarget?.vehicleNumber}?`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
