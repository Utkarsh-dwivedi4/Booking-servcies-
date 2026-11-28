import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Eye, Edit3, Trash2, RefreshCw } from 'lucide-react';
import { customerApi } from '../../api/customerApi';
import { authApi } from '../../api/authApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDateIST, formatINR, getErrorMessage, INDIAN_PHONE_REGEX } from '../../utils/formatters';
import PageHeader from '../../components/common/PageHeader';
import SearchInput from '../../components/common/SearchInput';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';

const EMPTY_FORM = {
  name: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  licenseNumber: '',
};

export default function CustomersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [detailCustomer, setDetailCustomer] = useState(null);
  const [history, setHistory] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';

  const loadCustomers = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [custData, usersData] = await Promise.all([
        customerApi.getAll(),
        isAdmin ? authApi.getRegisteredUsers().catch(() => []) : Promise.resolve([]),
      ]);
      setCustomers(custData || []);
      setRegisteredUsers(usersData || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load customers'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadCustomers();
    const onFocus = () => loadCustomers(true);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.name, c.phone, c.email, c.city, c.licenseNumber]
        .filter(Boolean)
        .some((f) => f.toLowerCase().includes(q))
    );
  }, [customers, debouncedSearch]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (customer) => {
    setEditing(customer);
    setForm({
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      city: customer.city || '',
      address: customer.address || '',
      licenseNumber: customer.licenseNumber || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openDetails = async (customer) => {
    setDetailCustomer(customer);
    setHistory([]);
    try {
      const bookings = await customerApi.getBookings(customer.id);
      setHistory(bookings || []);
    } catch {
      setHistory([]);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim()) {
      setFormError('Customer name is required.');
      return;
    }
    if (form.phone.trim() && !INDIAN_PHONE_REGEX.test(form.phone.trim())) {
      setFormError('Enter a valid 10-digit Indian phone number.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await customerApi.update(editing.id, form);
        showToast(`Updated ${form.name}`, 'success');
      } else {
        await customerApi.create(form);
        showToast(`Added customer ${form.name}`, 'success');
      }
      setFormOpen(false);
      await loadCustomers();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save customer'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await customerApi.remove(deleteTarget.id);
      showToast(`Removed ${deleteTarget.name}`, 'success');
      setDeleteTarget(null);
      await loadCustomers();
    } catch (err) {
      showToast(getErrorMessage(err, 'Cannot delete customer'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'name', header: 'Customer Name', render: (c) => <strong>{c.name}</strong> },
    { key: 'phone', header: 'Phone', render: (c) => c.phone || 'Not provided' },
    { key: 'email', header: 'Email', render: (c) => c.email || 'Not provided' },
    { key: 'city', header: 'City', render: (c) => c.city || 'Not provided' },
    { key: 'licenseNumber', header: 'License No.', render: (c) => c.licenseNumber || 'Not provided' },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div className="toolbar-group">
          <button type="button" className="icon-btn" title="Booking History" onClick={() => openDetails(c)}>
            <Eye size={14} />
          </button>
          <button type="button" className="icon-btn" title="Edit Customer" onClick={() => openEdit(c)}>
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Delete Customer"
            onClick={() => setDeleteTarget(c)}
            style={{ color: 'var(--danger)' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={loadCustomers} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageHeader
        title="Customer Directory"
        subtitle="Verified customer records linked directly to MySQL bookings."
        actions={
          <div className="toolbar-group">
            <button type="button" className="btn btn-secondary" onClick={() => loadCustomers()}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={openAdd}>
              <Plus size={16} /> Add Customer
            </button>
          </div>
        }
      />

      <div className="card toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, phone, city, license..." />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        emptyTitle="No customers found"
        emptyDescription="Customers are automatically added when creating bookings or via Add Customer."
      />

      {isAdmin && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Registered Accounts (MySQL Users)</h3>
            <p className="page-subtitle">Live accounts from Auth Service (`driveease_db.users`, password hashes omitted)</p>
          </div>
          {registeredUsers.length === 0 ? (
            <p className="page-subtitle">No registered accounts found.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {registeredUsers.map((u) => (
                    <tr key={u.id}>
                      <td><strong>#{u.id}</strong></td>
                      <td>{u.username}</td>
                      <td><StatusBadge status={u.role} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal
        open={formOpen}
        title={editing ? `Edit ${editing.name}` : 'Add Customer'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="customer-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Customer'}
            </button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSave} className="form-grid">
          <div className="form-field">
            <label htmlFor="c-name">Full Name *</label>
            <input id="c-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-field">
            <label htmlFor="c-phone">Phone (India)</label>
            <input id="c-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="9876543210" />
          </div>
          <div className="form-field">
            <label htmlFor="c-email">Email</label>
            <input id="c-email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-field">
            <label htmlFor="c-city">City</label>
            <input id="c-city" className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div className="form-field">
            <label htmlFor="c-lic">Driving License No.</label>
            <input id="c-lic" className="input" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} />
          </div>
          <div className="form-field">
            <label htmlFor="c-addr">Address</label>
            <input id="c-addr" className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          {formError && <div className="field-error" style={{ gridColumn: '1 / -1' }}>{formError}</div>}
        </form>
      </Modal>

      <Modal
        open={Boolean(detailCustomer)}
        title={detailCustomer ? `Customer History · ${detailCustomer.name}` : ''}
        onClose={() => setDetailCustomer(null)}
      >
        {detailCustomer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.88rem' }}>
            <div><strong>City:</strong> {detailCustomer.city || 'Not provided'}</div>
            <div><strong>Phone:</strong> {detailCustomer.phone || 'Not provided'}</div>
            <div><strong>Email:</strong> {detailCustomer.email || 'Not provided'}</div>
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
              <h4 style={{ fontSize: '0.92rem', marginBottom: 8 }}>Bookings ({history.length})</h4>
              {history.length === 0 ? (
                <p className="page-subtitle">No booking history recorded.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                  {history.map((b) => (
                    <li key={b.id}>
                      #{b.id} · {b.vehicleNumber} · {b.pickupLocation} · {formatDateIST(b.startDate)} · {b.totalAmount != null ? formatINR(b.totalAmount) : 'N/A'} · <StatusBadge status={b.status} />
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
        title="Delete Customer"
        message={`Delete customer record for ${deleteTarget?.name}?`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
