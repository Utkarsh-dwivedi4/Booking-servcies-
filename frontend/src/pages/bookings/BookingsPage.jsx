import { useEffect, useMemo, useState } from 'react';
import { Plus, Eye, Play, CheckCheck, XCircle } from 'lucide-react';
import { bookingApi } from '../../api/bookingApi';
import { vehicleApi } from '../../api/vehicleApi';
import { customerApi } from '../../api/customerApi';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  formatDateIST,
  formatINR,
  getErrorMessage,
  INDIAN_PHONE_REGEX,
} from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SearchInput from '../../components/common/SearchInput';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';

const TODAY_ISO = new Date().toISOString().slice(0, 10);

const EMPTY_BOOKING = {
  customerId: '',
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  pickupLocation: '',
  vehicleNumber: '',
  startDate: TODAY_ISO,
  endDate: TODAY_ISO,
};

const PAGE_SIZE = 8;

export default function BookingsPage({ operationsMode = false }) {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [statusFilter, setStatusFilter] = useState(operationsMode ? 'CONFIRMED' : 'ALL');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_BOOKING);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [detailBooking, setDetailBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    setStatusFilter(operationsMode ? 'ALL' : 'ALL');
  }, [operationsMode]);

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [bList, vAvail, cList] = await Promise.all([
        bookingApi.getAll(),
        vehicleApi.getAvailable(),
        customerApi.getAll(),
      ]);
      setBookings(bList || []);
      setAvailableVehicles(vAvail || []);
      setCustomers(cList || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load bookings'));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const onFocus = () => loadData(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (operationsMode && statusFilter === 'ALL' && b.status === 'CANCELLED') return true;
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return [String(b.id), b.customerName, b.vehicleNumber, b.pickupLocation, b.status]
        .filter(Boolean)
        .some((f) => f.toLowerCase().includes(q));
    });
  }, [bookings, debouncedSearch, statusFilter, operationsMode]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateModal = async () => {
    setFormError('');
    try {
      const vAvail = await vehicleApi.getAvailable();
      setAvailableVehicles(vAvail || []);
      setForm({
        ...EMPTY_BOOKING,
        vehicleNumber: vAvail?.[0]?.vehicleNumber || '',
      });
    } catch {
      setForm(EMPTY_BOOKING);
    }
    setCreateOpen(true);
  };

  const handleSelectExistingCustomer = (customerId) => {
    if (!customerId) {
      setForm((f) => ({ ...f, customerId: '' }));
      return;
    }
    const found = customers.find((c) => String(c.id) === String(customerId));
    if (found) {
      setForm((f) => ({
        ...f,
        customerId: String(found.id),
        customerName: found.name || '',
        customerPhone: found.phone || '',
        customerEmail: found.email || '',
        pickupLocation: f.pickupLocation || found.city || '',
      }));
    }
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.customerName.trim() || !form.pickupLocation.trim()) {
      setFormError('Customer name and pickup location are required.');
      return;
    }
    if (form.customerPhone.trim() && !INDIAN_PHONE_REGEX.test(form.customerPhone.trim())) {
      setFormError('Enter a valid 10-digit Indian mobile number (e.g., 9876543210 or +91 9876543210).');
      return;
    }
    if (form.endDate && form.startDate && form.endDate < form.startDate) {
      setFormError('Rental end date cannot be before start date.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerId: form.customerId ? Number(form.customerId) : null,
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim() || null,
        customerEmail: form.customerEmail.trim() || null,
        pickupLocation: form.pickupLocation.trim(),
        vehicleNumber: form.vehicleNumber || null,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
      };
      const created = await bookingApi.create(payload);
      showToast(`Booking #${created.id} confirmed for ${created.vehicleNumber}`, 'success');
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Unable to create booking'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartRental = async (id) => {
    try {
      await bookingApi.startRental(id);
      showToast(`Rental #${id} started (ACTIVE)`, 'success');
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to start rental'), 'error');
    }
  };

  const handleCompleteRental = async (id) => {
    try {
      await bookingApi.completeRental(id);
      showToast(`Rental #${id} completed and vehicle released`, 'success');
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to complete rental'), 'error');
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await bookingApi.cancel(cancelTarget.id);
      showToast(`Booking #${cancelTarget.id} cancelled and vehicle released`, 'success');
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to cancel booking'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const columns = [
    { key: 'id', header: 'ID', render: (b) => <strong>#{b.id}</strong> },
    {
      key: 'customerName',
      header: 'Customer',
      render: (b) => (
        <div>
          <div style={{ fontWeight: 500 }}>{b.customerName}</div>
          {b.customerPhone && (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.customerPhone}</div>
          )}
        </div>
      ),
    },
    { key: 'vehicleNumber', header: 'Vehicle', render: (b) => <strong>{b.vehicleNumber}</strong> },
    { key: 'pickupLocation', header: 'Pickup Location' },
    {
      key: 'dates',
      header: 'Rental Window',
      render: (b) =>
        b.startDate
          ? `${formatDateIST(b.startDate)} – ${formatDateIST(b.endDate || b.startDate)}`
          : 'Not specified',
    },
    {
      key: 'totalAmount',
      header: 'Total (INR)',
      render: (b) => (b.totalAmount != null ? formatINR(b.totalAmount) : 'Not available'),
    },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      key: 'actions',
      header: 'Operations',
      render: (b) => (
        <div className="toolbar-group">
          <button
            type="button"
            className="icon-btn"
            title="Booking Details"
            onClick={() => setDetailBooking(b)}
          >
            <Eye size={14} />
          </button>
          {b.status === 'CONFIRMED' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleStartRental(b.id)}
            >
              <Play size={13} /> Start
            </button>
          )}
          {(b.status === 'CONFIRMED' || b.status === 'ACTIVE') && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleCompleteRental(b.id)}
            >
              <CheckCheck size={13} /> Complete
            </button>
          )}
          {b.status === 'CONFIRMED' && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setCancelTarget(b)}
            >
              <XCircle size={13} /> Cancel
            </button>
          )}
        </div>
      ),
    },
  ];

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageHeader
        title={operationsMode ? 'Rental Operations & Lifecycle' : 'Booking Management'}
        subtitle={
          operationsMode
            ? 'Track and execute real rental transitions: Confirmed -> Active -> Completed or Cancelled.'
            : 'Create bookings using real available vehicles and preserve full rental history.'
        }
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} /> New Booking
          </button>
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
            placeholder="Search booking ID, customer, plate..."
          />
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
            <option value="CONFIRMED">Confirmed</option>
            <option value="ACTIVE">Active Rental</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          {availableVehicles.length} vehicle(s) currently available for dispatch
        </span>
      </div>

      <DataTable
        columns={columns}
        rows={paged}
        emptyTitle="No bookings found"
        emptyDescription="Create a booking using an available fleet vehicle."
        page={page}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      <Modal
        open={createOpen}
        title="Create New Vehicle Booking"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="booking-form"
              className="btn btn-primary"
              disabled={submitting || availableVehicles.length === 0}
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </>
        }
      >
        <form id="booking-form" onSubmit={handleCreateBooking} className="form-grid">
          {customers.length > 0 && (
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="b-existing-cust">Existing Customer (Optional)</label>
              <select
                id="b-existing-cust"
                className="select"
                value={form.customerId}
                onChange={(e) => handleSelectExistingCustomer(e.target.value)}
              >
                <option value="">-- Enter new customer details --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.city ? `(${c.city})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="b-customer">Customer Name *</label>
            <input
              id="b-customer"
              className="input"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              placeholder="Customer full name"
            />
          </div>

          <div className="form-field">
            <label htmlFor="b-phone">Phone (India)</label>
            <input
              id="b-phone"
              className="input"
              value={form.customerPhone}
              onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
              placeholder="e.g., 9876543210"
            />
          </div>

          <div className="form-field">
            <label htmlFor="b-email">Customer Email</label>
            <input
              id="b-email"
              type="email"
              className="input"
              value={form.customerEmail}
              onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
              placeholder="name@company.in"
            />
          </div>

          <div className="form-field">
            <label htmlFor="b-pickup">Pickup Location *</label>
            <input
              id="b-pickup"
              className="input"
              value={form.pickupLocation}
              onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
              placeholder="City / Hub location"
            />
          </div>

          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="b-vehicle">Select Available Vehicle *</label>
            {availableVehicles.length === 0 ? (
              <div className="field-error">No available vehicles right now. Release or add a vehicle first.</div>
            ) : (
              <select
                id="b-vehicle"
                className="select"
                value={form.vehicleNumber}
                onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
              >
                {availableVehicles.map((v) => (
                  <option key={v.id} value={v.vehicleNumber}>
                    {v.vehicleNumber} — {v.type}
                    {v.dailyRate != null ? ` (${formatINR(v.dailyRate)}/day)` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="b-start">Start Date</label>
            <input
              id="b-start"
              type="date"
              className="input"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="b-end">End Date</label>
            <input
              id="b-end"
              type="date"
              className="input"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </div>

          {formError && (
            <div className="field-error" style={{ gridColumn: '1 / -1' }}>
              {formError}
            </div>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(detailBooking)}
        title={detailBooking ? `Booking #${detailBooking.id}` : ''}
        onClose={() => setDetailBooking(null)}
      >
        {detailBooking && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: '0.88rem' }}>
            <div className="toolbar">
              <span>Booking Status</span>
              <StatusBadge status={detailBooking.status} />
            </div>
            <div className="form-grid">
              <div><strong>Customer:</strong> {detailBooking.customerName}</div>
              <div><strong>Phone:</strong> {detailBooking.customerPhone || 'Not provided'}</div>
              <div><strong>Email:</strong> {detailBooking.customerEmail || 'Not provided'}</div>
              <div><strong>Pickup:</strong> {detailBooking.pickupLocation}</div>
              <div><strong>Vehicle:</strong> {detailBooking.vehicleNumber}</div>
              <div><strong>Amount:</strong> {detailBooking.totalAmount != null ? formatINR(detailBooking.totalAmount) : 'Not available'}</div>
              <div><strong>Start Date:</strong> {formatDateIST(detailBooking.startDate)}</div>
              <div><strong>End Date:</strong> {formatDateIST(detailBooking.endDate)}</div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        title="Cancel Booking"
        message={`Cancel booking #${cancelTarget?.id} for ${cancelTarget?.customerName}? History will be preserved as CANCELLED and vehicle ${cancelTarget?.vehicleNumber} will become AVAILABLE.`}
        confirmLabel="Cancel Booking"
        danger
        loading={cancelling}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
