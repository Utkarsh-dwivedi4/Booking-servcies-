import { useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Plus, Edit3, Trash2, Eye, LayoutGrid, Table as TableIcon } from 'lucide-react';
import { vehicleApi } from '../../api/vehicleApi';
import { maintenanceApi } from '../../api/maintenanceApi';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  formatDateIST,
  formatINR,
  getErrorMessage,
  INDIAN_PLATE_REGEX,
} from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SearchInput from '../../components/common/SearchInput';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';

const EMPTY_FORM = {
  vehicleNumber: '',
  type: 'Sedan',
  manufacturer: '',
  model: '',
  fuelType: 'Diesel',
  seatingCapacity: '4',
  dailyRate: '',
  status: 'AVAILABLE',
};

const PAGE_SIZE = 8;

export default function VehiclesPage({ availabilityOnly = false }) {
  const { globalSearch } = useOutletContext() || {};
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const debouncedSearch = useDebounce(search || globalSearch || '', 200);
  const [statusFilter, setStatusFilter] = useState(availabilityOnly ? 'AVAILABLE' : 'ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('id-desc');
  const [viewMode, setViewMode] = useState('table');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [detailVehicle, setDetailVehicle] = useState(null);
  const [detailMaintenance, setDetailMaintenance] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setStatusFilter(availabilityOnly ? 'AVAILABLE' : 'ALL');
    setPage(1);
  }, [availabilityOnly]);

  const loadVehicles = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = availabilityOnly ? await vehicleApi.getAvailable() : await vehicleApi.getAll();
      setVehicles(data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to fetch vehicles'));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
    const onFocus = () => loadVehicles(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [availabilityOnly]);

  const categories = useMemo(() => {
    const unique = new Set(vehicles.map((v) => v.type).filter(Boolean));
    return ['ALL', ...Array.from(unique)];
  }, [vehicles]);

  const filtered = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const list = vehicles.filter((v) => {
      if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && v.type !== typeFilter) return false;
      if (!query) return true;
      return [v.vehicleNumber, v.type, v.manufacturer, v.model, v.fuelType]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(query));
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'number-asc') return (a.vehicleNumber || '').localeCompare(b.vehicleNumber || '');
      if (sortBy === 'rate-desc') return Number(b.dailyRate || 0) - Number(a.dailyRate || 0);
      if (sortBy === 'rate-asc') return Number(a.dailyRate || 0) - Number(b.dailyRate || 0);
      return (b.id || 0) - (a.id || 0);
    });
  }, [vehicles, debouncedSearch, statusFilter, typeFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAddModal = () => {
    setEditingVehicle(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (vehicle) => {
    setEditingVehicle(vehicle);
    setForm({
      vehicleNumber: vehicle.vehicleNumber || '',
      type: vehicle.type || 'Sedan',
      manufacturer: vehicle.manufacturer || '',
      model: vehicle.model || '',
      fuelType: vehicle.fuelType || 'Diesel',
      seatingCapacity: vehicle.seatingCapacity != null ? String(vehicle.seatingCapacity) : '',
      dailyRate: vehicle.dailyRate != null ? String(vehicle.dailyRate) : '',
      status: vehicle.status || 'AVAILABLE',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openDetails = async (vehicle) => {
    setDetailVehicle(vehicle);
    setDetailMaintenance([]);
    try {
      const records = await maintenanceApi.getByVehicle(vehicle.vehicleNumber);
      setDetailMaintenance(records || []);
    } catch {
      setDetailMaintenance([]);
    }
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    setFormError('');
    const plate = form.vehicleNumber.trim().toUpperCase().replace(/\s+/g, '');
    if (!plate) {
      setFormError('Vehicle registration number is required.');
      return;
    }
    if (!INDIAN_PLATE_REGEX.test(plate)) {
      setFormError('Enter a valid Indian registration plate (e.g., AP39AB1234 or MH12DE1433).');
      return;
    }
    if (!form.type.trim()) {
      setFormError('Vehicle type is required.');
      return;
    }

    const payload = {
      vehicleNumber: plate,
      type: form.type.trim(),
      manufacturer: form.manufacturer.trim() || null,
      model: form.model.trim() || null,
      fuelType: form.fuelType.trim() || null,
      seatingCapacity: form.seatingCapacity ? Number(form.seatingCapacity) : null,
      dailyRate: form.dailyRate ? Number(form.dailyRate) : null,
      status: form.status,
    };

    setSaving(true);
    try {
      if (editingVehicle) {
        await vehicleApi.update(editingVehicle.id, payload);
        showToast(`Updated vehicle ${plate}`, 'success');
      } else {
        await vehicleApi.create(payload);
        showToast(`Added vehicle ${plate} to fleet`, 'success');
      }
      setFormOpen(false);
      await loadVehicles();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save vehicle'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (vehicleNumber, nextStatus) => {
    try {
      await vehicleApi.updateStatus(vehicleNumber, nextStatus);
      showToast(`${vehicleNumber} marked ${nextStatus}`, 'success');
      await loadVehicles();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update vehicle status'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await vehicleApi.remove(deleteTarget.id);
      showToast(`Deleted vehicle ${deleteTarget.vehicleNumber}`, 'success');
      setDeleteTarget(null);
      await loadVehicles();
    } catch (err) {
      showToast(getErrorMessage(err, 'Cannot delete vehicle'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'vehicleNumber',
      header: 'Registration No.',
      render: (v) => <strong>{v.vehicleNumber}</strong>,
    },
    { key: 'type', header: 'Category' },
    {
      key: 'model',
      header: 'Make & Model',
      render: (v) =>
        v.manufacturer || v.model
          ? `${v.manufacturer || ''} ${v.model || ''}`.trim()
          : 'Not specified',
    },
    {
      key: 'specs',
      header: 'Specifications',
      render: (v) =>
        v.fuelType || v.seatingCapacity
          ? `${v.fuelType || '—'} · ${v.seatingCapacity ? `${v.seatingCapacity} seats` : '—'}`
          : 'Not specified',
    },
    {
      key: 'dailyRate',
      header: 'Daily Rate',
      render: (v) => formatINR(v.dailyRate),
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => (
        <select
          className="select"
          style={{ width: 'auto', padding: '4px 8px', fontSize: '0.78rem' }}
          value={v.status}
          onChange={(e) => handleStatusChange(v.vehicleNumber, e.target.value)}
          aria-label={`Change status for ${v.vehicleNumber}`}
        >
          <option value="AVAILABLE">AVAILABLE</option>
          <option value="BOOKED">BOOKED</option>
          <option value="MAINTENANCE">MAINTENANCE</option>
        </select>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (v) => (
        <div className="toolbar-group">
          <button type="button" className="icon-btn" title="View Details" onClick={() => openDetails(v)}>
            <Eye size={14} />
          </button>
          <button type="button" className="icon-btn" title="Edit Vehicle" onClick={() => openEditModal(v)}>
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Delete Vehicle"
            onClick={() => setDeleteTarget(v)}
            style={{ color: 'var(--danger)' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={loadVehicles} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageHeader
        title={availabilityOnly ? 'Vehicle Availability' : 'Fleet Management'}
        subtitle={
          availabilityOnly
            ? 'Live dispatch-ready vehicles returned from /vehicles/available.'
            : 'Manage Indian commercial fleet vehicles, specifications, and operational readiness.'
        }
        actions={
          !availabilityOnly && (
            <button type="button" className="btn btn-primary" onClick={openAddModal}>
              <Plus size={16} /> Add Vehicle
            </button>
          )
        }
      />

      <div className="card toolbar">
        <div className="toolbar-group">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search plate, type, make..."
          />
          {!availabilityOnly && (
            <select
              className="select"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="BOOKED">Booked</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
          )}
          <select
            className="select"
            style={{ width: 'auto' }}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: 'auto' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="id-desc">Newest First</option>
            <option value="number-asc">Plate (A–Z)</option>
            <option value="rate-asc">Daily Rate (Low–High)</option>
            <option value="rate-desc">Daily Rate (High–Low)</option>
          </select>
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('table')}
          >
            <TableIcon size={14} /> Table
          </button>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === 'cards' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('cards')}
          >
            <LayoutGrid size={14} /> Cards
          </button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <DataTable
          columns={columns}
          rows={paged}
          emptyTitle="No matching vehicles"
          emptyDescription="Add a vehicle or adjust your filters."
          page={page}
          totalPages={totalPages}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      ) : paged.length === 0 ? (
        <EmptyState title="No matching vehicles" description="Add a vehicle or adjust your filters." />
      ) : (
        <div className="cards-grid">
          {paged.map((v) => (
            <div key={v.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="toolbar">
                <div>
                  <strong style={{ fontSize: '1.05rem' }}>{v.vehicleNumber}</strong>
                  <p className="page-subtitle">{v.type}</p>
                </div>
                <StatusBadge status={v.status} />
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'grid', gap: 4 }}>
                <span>Make/Model: {v.manufacturer || v.model ? `${v.manufacturer || ''} ${v.model || ''}`.trim() : 'Not specified'}</span>
                <span>Fuel / Seats: {v.fuelType || '—'} · {v.seatingCapacity ? `${v.seatingCapacity} seats` : '—'}</span>
                <span>Daily Rate: {formatINR(v.dailyRate)}</span>
              </div>
              <div className="toolbar-group" style={{ marginTop: 'auto', paddingTop: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDetails(v)}>
                  Details
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditModal(v)}>
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        title={editingVehicle ? `Edit ${editingVehicle.vehicleNumber}` : 'Add New Fleet Vehicle'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="vehicle-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
            </button>
          </>
        }
      >
        <form id="vehicle-form" onSubmit={handleSaveVehicle} className="form-grid">
          <div className="form-field">
            <label htmlFor="v-number">Registration Number *</label>
            <input
              id="v-number"
              className="input"
              value={form.vehicleNumber}
              onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
              placeholder="e.g., KA01AB1234"
            />
          </div>
          <div className="form-field">
            <label htmlFor="v-type">Category *</label>
            <select
              id="v-type"
              className="select"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Hatchback">Hatchback</option>
              <option value="MUV">MUV</option>
              <option value="LCV">Light Commercial Vehicle</option>
              <option value="Tempo Traveller">Tempo Traveller</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="v-mfg">Manufacturer</label>
            <input
              id="v-mfg"
              className="input"
              value={form.manufacturer}
              onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              placeholder="e.g., Tata, Mahindra, Maruti"
            />
          </div>
          <div className="form-field">
            <label htmlFor="v-model">Model</label>
            <input
              id="v-model"
              className="input"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="e.g., Dzire, Innova Crysta"
            />
          </div>
          <div className="form-field">
            <label htmlFor="v-fuel">Fuel Type</label>
            <select
              id="v-fuel"
              className="select"
              value={form.fuelType}
              onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
            >
              <option value="Diesel">Diesel</option>
              <option value="Petrol">Petrol</option>
              <option value="CNG">CNG</option>
              <option value="Electric">Electric</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="v-seats">Seating Capacity</label>
            <input
              id="v-seats"
              type="number"
              min="1"
              max="60"
              className="input"
              value={form.seatingCapacity}
              onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label htmlFor="v-rate">Daily Rate (INR ₹)</label>
            <input
              id="v-rate"
              type="number"
              min="0"
              step="50"
              className="input"
              value={form.dailyRate}
              onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
              placeholder="e.g., 2500"
            />
          </div>
          <div className="form-field">
            <label htmlFor="v-status">Status</label>
            <select
              id="v-status"
              className="select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="BOOKED">BOOKED</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
          </div>
          {formError && (
            <div className="field-error" style={{ gridColumn: '1 / -1' }}>
              {formError}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(detailVehicle)}
        title={detailVehicle ? `Vehicle Details · ${detailVehicle.vehicleNumber}` : ''}
        onClose={() => setDetailVehicle(null)}
      >
        {detailVehicle && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: '0.88rem' }}>
            <div className="toolbar">
              <span>Current Status</span>
              <StatusBadge status={detailVehicle.status} />
            </div>
            <div className="form-grid">
              <div><strong>Category:</strong> {detailVehicle.type}</div>
              <div><strong>Make / Model:</strong> {detailVehicle.manufacturer || detailVehicle.model ? `${detailVehicle.manufacturer || ''} ${detailVehicle.model || ''}`.trim() : 'Not specified'}</div>
              <div><strong>Fuel:</strong> {detailVehicle.fuelType || 'Not specified'}</div>
              <div><strong>Seating:</strong> {detailVehicle.seatingCapacity || 'Not specified'}</div>
              <div><strong>Daily Rate:</strong> {formatINR(detailVehicle.dailyRate)}</div>
              <div><strong>Last Updated:</strong> {formatDateIST(detailVehicle.updatedAt)}</div>
            </div>
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <h4 style={{ fontSize: '0.9rem', marginBottom: 8 }}>Service History</h4>
              {detailMaintenance.length === 0 ? (
                <p className="page-subtitle">No maintenance records for this vehicle.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                  {detailMaintenance.map((m) => (
                    <li key={m.id}>
                      {m.serviceType} · {formatDateIST(m.scheduledDate)} · <StatusBadge status={m.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Vehicle"
        message={`Are you sure you want to remove ${deleteTarget?.vehicleNumber} from the fleet database?`}
        confirmLabel="Delete Vehicle"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
