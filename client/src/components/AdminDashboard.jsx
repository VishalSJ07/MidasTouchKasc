import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Filter,
  Download,
  Trash2,
  RefreshCw,
  Edit,
  Eye,
  Lock,
  ArrowLeft,
  AlertCircle,
  Sparkles,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FileSpreadsheet,
  Receipt,
  CheckCircle2,
  XCircle,
  Clock,
  X,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import EditEventModal from './EditEventModal';
import DelegatePassModal from './DelegatePassModal';

function PaymentStatusBadge({ status }) {
  if (status === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[4px] border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Verified
      </span>
    );
  }
  if (status === 'Rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[4px] border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
        <XCircle className="h-3 w-3" />
        Rejected
      </span>
    );
  }
  if (status === 'Pending Verification') {
    return (
      <span className="inline-flex items-center gap-1 rounded-[4px] border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
        <Clock className="h-3 w-3" />
        Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-[4px] border border-[#27314D] bg-[#0B1020] px-2 py-0.5 text-[11px] font-medium text-[#7C859E]">
      Not Recorded
    </span>
  );
}

export default function AdminDashboard({ onBackToSite }) {
  const [adminToken, setAdminToken] = useState(
    () => sessionStorage.getItem('midas_admin_token') || ''
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [stats, setStats] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventFilter, setSelectedEventFilter] = useState('all');

  // Sorting state (Admin Dashboard only)
  const [sortBy, setSortBy] = useState('registeredAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const [editingEvent, setEditingEvent] = useState(null);
  const [viewingPass, setViewingPass] = useState(null);
  const [inspectingPayment, setInspectingPayment] = useState(null);
  const [updatingPayment, setUpdatingPayment] = useState(false);

  const [paymentSettingsOpen, setPaymentSettingsOpen] = useState(false);
  const [paymentConfigForm, setPaymentConfigForm] = useState({
    upiId: '',
    qrCodeUrl: '',
    qrCodeDataUrl: '',
    clearQr: false,
    feePerMember: 100,
  });
  const [savingPaymentConfig, setSavingPaymentConfig] = useState(false);
  const [paymentConfigNotice, setPaymentConfigNotice] = useState('');

  const getAdminHeaders = (extra = {}) => {
    const headers = { ...extra };
    const token = adminToken || sessionStorage.getItem('midas_admin_token') || '';
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  const adminFetch = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      credentials: 'include',
      headers: getAdminHeaders(options.headers || {}),
    });
    if (res.status === 401) {
      sessionStorage.removeItem('midas_admin_token');
      sessionStorage.removeItem('midas_admin_auth');
      setAdminToken('');
      setIsAuthenticated(false);
      setAuthError('Session expired. Please sign in with the administrator passcode.');
    }
    return res;
  };

  useEffect(() => {
    let cancelled = false;
    sessionStorage.removeItem('midas_admin_auth');
    const savedToken = sessionStorage.getItem('midas_admin_token') || '';
    const headers = savedToken ? { Authorization: `Bearer ${savedToken}` } : {};
    fetch('/api/admin/session', {
      credentials: 'include',
      headers,
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!cancelled && ok && data?.authenticated) {
          setIsAuthenticated(true);
        } else if (!cancelled) {
          sessionStorage.removeItem('midas_admin_token');
          setAdminToken('');
          setIsAuthenticated(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsAuthenticated(false);
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openPaymentSettings = async () => {
    setPaymentConfigNotice('');
    setPaymentSettingsOpen(true);
    try {
      const res = await fetch('/api/payment-config');
      const data = await res.json();
      if (data?.success && data.config) {
        setPaymentConfigForm({
          upiId: data.config.upiId || '',
          qrCodeUrl: data.config.qrCodeUrl || '',
          qrCodeDataUrl: '',
          clearQr: false,
          feePerMember: Number(data.config.feePerMember) || 100,
        });
      }
    } catch {
      // keep existing state
    }
  };

  const handleSavePaymentConfig = async (e) => {
    e.preventDefault();
    setSavingPaymentConfig(true);
    setPaymentConfigNotice('');
    try {
      const res = await adminFetch('/api/payment-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          upiId: paymentConfigForm.upiId.trim(),
          qrCodeDataUrl: paymentConfigForm.qrCodeDataUrl || undefined,
          clearQr: paymentConfigForm.clearQr,
          feePerMember: Number(paymentConfigForm.feePerMember) || 100,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save payment settings');
      }
      setPaymentConfigForm({
        upiId: data.config.upiId || '',
        qrCodeUrl: data.config.qrCodeUrl || '',
        qrCodeDataUrl: '',
        clearQr: false,
        feePerMember: Number(data.config.feePerMember) || 100,
      });
      setPaymentConfigNotice('Payment settings saved.');
    } catch (err) {
      setPaymentConfigNotice(err.message || 'Could not save payment settings');
    } finally {
      setSavingPaymentConfig(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!passcode.trim()) {
      setAuthError('Please enter the administrator passcode.');
      return;
    }

    setSigningIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.message || 'Invalid administrator passcode.');
        return;
      }
      if (data.token) {
        sessionStorage.setItem('midas_admin_token', data.token);
        setAdminToken(data.token);
      }
      setPasscode('');
      setIsAuthenticated(true);
    } catch {
      setAuthError('Unable to verify passcode. Please check the server connection.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore network errors during logout
    }
    sessionStorage.removeItem('midas_admin_token');
    sessionStorage.removeItem('midas_admin_auth');
    setAdminToken('');
    setIsAuthenticated(false);
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, regsRes, eventsRes] = await Promise.all([
        adminFetch('/api/stats'),
        adminFetch(`/api/registrations?eventId=${selectedEventFilter}&search=${encodeURIComponent(searchQuery)}`),
        fetch('/api/events'),
      ]);

      const [statsData, regsData, eventsData] = await Promise.all([
        statsRes.json(),
        regsRes.json(),
        eventsRes.json(),
      ]);

      if (statsData.success) setStats(statsData.stats);
      if (regsData.success) setRegistrations(regsData.registrations);
      if (eventsData.success) setEvents(eventsData.events);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboardData();
    }
  }, [isAuthenticated, selectedEventFilter, searchQuery]);

  const sortedRegistrations = useMemo(() => {
    const list = [...registrations];
    list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'fullName') {
        comparison = (a.fullName || '').localeCompare(b.fullName || '');
      } else if (sortBy === 'college') {
        comparison = (a.college || '').localeCompare(b.college || '');
      } else if (sortBy === 'ticketId') {
        comparison = (a.ticketId || '').localeCompare(b.ticketId || '');
      } else if (sortBy === 'eventsCount') {
        comparison = (a.events?.length || 0) - (b.events?.length || 0);
      } else {
        comparison = new Date(a.registeredAt || 0).getTime() - new Date(b.registeredAt || 0).getTime();
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return list;
  }, [registrations, sortBy, sortOrder]);

  const handleColumnSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder(field === 'registeredAt' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (field) => {
    if (sortBy !== field) return <ArrowUpDown className="h-3.5 w-3.5 opacity-45" />;
    return sortOrder === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#C9A24A]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#C9A24A]" />
    );
  };

  const handleDeleteRegistration = async (id, name) => {
    if (!window.confirm(`Cancel registration for ${name}?`)) return;

    try {
      const res = await adminFetch(`/api/registrations/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchDashboardData();
      } else {
        alert(data.message || 'Failed to delete registration');
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert('Error deleting registration');
    }
  };

  const buildExportUrl = (endpoint) => {
    const params = new URLSearchParams();
    if (selectedEventFilter && selectedEventFilter !== 'all') {
      params.set('eventId', selectedEventFilter);
    }
    if (searchQuery && searchQuery.trim()) {
      params.set('search', searchQuery.trim());
    }
    const qs = params.toString();
    return qs ? `${endpoint}?${qs}` : endpoint;
  };

  const downloadExportFile = async (endpoint, fallbackFilename) => {
    try {
      const res = await adminFetch(buildExportUrl(endpoint));
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        alert(errData.message || 'Failed to export report');
        return;
      }
      const blob = await res.blob();
      const disposition = res.headers.get('content-disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/i);
      const filename = match?.[1] || fallbackFilename;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      console.error('Export error:', err);
      alert('Failed to download report');
    }
  };

  const handleExportCSV = () => {
    downloadExportFile('/api/export', 'Midas-Touch-27-Registrations.csv');
  };

  const handleExportExcel = () => {
    downloadExportFile('/api/export/excel', 'Midas-Touch-27-Report.xls');
  };

  const handleUpdatePaymentStatus = async (regId, nextStatus) => {
    setUpdatingPayment(true);
    try {
      const res = await adminFetch(`/api/registrations/${regId}/payment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.message || 'Failed to update payment status');
        return;
      }
      setInspectingPayment((prev) =>
        prev && prev.id === regId ? { ...prev, paymentStatus: nextStatus } : prev
      );
      fetchDashboardData();
    } catch (err) {
      console.error('Payment update error:', err);
      alert('Error updating payment status');
    } finally {
      setUpdatingPayment(false);
    }
  };

  const handleEventSaved = () => {
    fetchDashboardData();
    setEditingEvent(null);
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1020] p-4 text-[#A9B0C3]">
        <div className="text-[14px] font-medium">Checking administrator session...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1020] p-4">
        <div className="w-full max-w-sm rounded-[10px] border border-[#27314D] bg-[#121A2E] p-6 sm:p-8 shadow-xl">
          <div className="mb-6">
            <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-[6px] border border-[#C9A24A]/40 bg-[#C9A24A]/10 text-[#C9A24A]">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="font-royal-serif text-[28px] font-bold text-[#F5F1E6]">
              Admin sign in
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#A9B0C3]">
              Enter the administrator passcode to manage delegates, payments, and events.
            </p>
          </div>

          {authError && (
            <div className="mb-4 flex items-center gap-2 rounded-[6px] border border-rose-500/40 bg-rose-500/10 p-3 text-[13px] text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-passcode" className="mb-1.5 block text-[13px] font-semibold text-[#A9B0C3]">
                Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter passcode"
                className="w-full rounded-[6px] border border-[#27314D] bg-[#0B1020] px-4 py-2.5 text-[15px] text-[#F5F1E6] placeholder-[#7C859E] outline-none focus:border-[#C9A24A]"
                autoFocus
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="ui-transition h-11 w-full rounded-[6px] bg-[#C9A24A] text-[15px] font-semibold text-[#0B1020] hover:bg-[#DDB963] disabled:opacity-60 cursor-pointer"
            >
              {signingIn ? 'Verifying...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 border-t border-[#27314D] pt-4 text-center">
            <button
              type="button"
              onClick={onBackToSite}
              className="ui-transition text-[14px] text-[#A9B0C3] hover:text-[#C9A24A] cursor-pointer"
            >
              ← Back to website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1020] pb-16 text-[#F5F1E6]">
      <header className="sticky top-0 z-30 border-b border-[#27314D] bg-[#0B1020]/95 backdrop-blur-sm">
        <div className="site-container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="ui-transition flex items-center gap-1.5 rounded-[6px] border border-[#27314D] bg-[#121A2E] px-3.5 py-2 text-[14px] font-semibold text-[#F5F1E6] hover:border-[#C9A24A] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Website</span>
            </button>

            <div className="flex items-center gap-2.5">
              <img
                src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.png`}
                alt="Midas Touch logo"
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 rounded-full object-contain"
              />
              <span className="font-royal-serif text-[20px] font-bold text-[#F5F1E6]">
                Midas Touch <span className="text-[#C9A24A]">'27</span> Admin
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchDashboardData}
              disabled={loading}
              className="ui-transition rounded-[6px] border border-[#27314D] bg-[#121A2E] p-2.5 text-[#A9B0C3] hover:border-[#C9A24A] hover:text-[#F5F1E6] cursor-pointer"
              title="Refresh data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-[#C9A24A]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={openPaymentSettings}
              className="ui-transition flex items-center gap-1.5 rounded-[6px] border border-[#27314D] bg-[#121A2E] px-3.5 py-2 text-[14px] font-semibold text-[#F5F1E6] hover:border-[#C9A24A] hover:text-[#C9A24A] cursor-pointer"
              title="Configure UPI ID and QR code"
            >
              <QrCode className="h-4 w-4 text-[#C9A24A]" />
              <span className="hidden lg:inline">UPI / QR</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="ui-transition flex items-center gap-1.5 rounded-[6px] border border-[#27314D] bg-[#121A2E] px-3.5 py-2 text-[14px] font-semibold text-[#C9A24A] hover:border-[#C9A24A] cursor-pointer"
              title="Download CSV report"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="ui-transition flex items-center gap-1.5 rounded-[6px] border border-[#C9A24A]/45 bg-[#C9A24A]/15 px-3.5 py-2 text-[14px] font-semibold text-[#F5EEDB] hover:bg-[#C9A24A] hover:text-[#0B1020] cursor-pointer"
              title="Download styled Excel workbook"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span className="hidden md:inline">Export Excel</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="ui-transition rounded-[6px] border border-[#7A1620] bg-[#7A1620]/20 px-3.5 py-2 text-[14px] font-semibold text-[#F5F1E6] hover:bg-[#7A1620] cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="site-container pt-8">
        {stats && (
          <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-[10px] border border-[#27314D] bg-[#121A2E] p-5">
              <div className="mb-1 text-[13px] font-medium text-[#A9B0C3]">Total registrations</div>
              <div className="font-royal-serif text-[32px] font-bold text-[#F5F1E6]">
                {stats.totalRegistrations}
              </div>
              <div className="mt-1 text-[13px] text-[#A9B0C3]">
                From {stats.uniqueColleges} institutions
              </div>
            </div>

            <div className="rounded-[10px] border border-[#27314D] bg-[#121A2E] p-5">
              <div className="mb-1 text-[13px] font-medium text-[#A9B0C3]">Confirmed delegates</div>
              <div className="font-royal-serif text-[32px] font-bold text-[#C9A24A]">
                {stats.uniqueParticipants}
              </div>
              <div className="mt-1 text-[13px] text-[#A9B0C3]">
                Payments: {stats.verifiedPayments || 0} verified · {stats.pendingPayments || 0} pending
              </div>
            </div>

            <div className="rounded-[10px] border border-[#27314D] bg-[#121A2E] p-5">
              <div className="mb-1 flex items-center justify-between text-[13px] font-medium text-[#A9B0C3]">
                <span>Seats filled</span>
                <span className="font-semibold text-[#C9A24A]">{stats.overallFillPercentage}%</span>
              </div>
              <div className="font-royal-serif text-[32px] font-bold text-[#F5F1E6]">
                {stats.totalSeatsFilled}
                <span className="text-[16px] font-normal text-[#A9B0C3]"> / {stats.totalCapacity}</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[4px] bg-[#0B1020]">
                <div
                  className="h-full bg-[#C9A24A]"
                  style={{ width: `${stats.overallFillPercentage}%` }}
                />
              </div>
            </div>

            <div className="rounded-[10px] border border-[#27314D] bg-[#121A2E] p-5">
              <div className="mb-1 text-[13px] font-medium text-[#A9B0C3]">Top event</div>
              <div className="font-royal-serif mt-1 truncate text-[22px] font-bold text-[#C9A24A]">
                {stats.topEvent ? stats.topEvent.name : 'None yet'}
              </div>
              <div className="mt-1 text-[13px] text-[#A9B0C3]">
                {stats.topEvent ? `${stats.topEvent.registeredCount} registered` : 'No data'}
              </div>
            </div>
          </div>
        )}

        {/* Events Management */}
        <section className="mb-10">
          <div className="mb-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-royal-serif text-[26px] font-bold text-[#F5F1E6]">
                Events overview
              </h2>
              <p className="mt-0.5 text-[14px] text-[#A9B0C3]">
                Add, edit, or filter the registered roster by event.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setEditingEvent({
                  id: '',
                  eventNumber: events.length + 1,
                  name: '',
                  category: 'Technical',
                  tagline: '',
                  description: '',
                  date: 'March 2027',
                  time: '10:00 AM',
                  venue: 'KASC Campus, Coimbatore',
                  teamType: 'Individual',
                  maxSeats: 50,
                  registrationFee: 100,
                  feeType: 'per_member',
                  prizePool: 'Trophies + Merit Certificates',
                  rules: [],
                  coordinatorName: '',
                  coordinatorContact: '',
                })
              }
              className="ui-transition rounded-[6px] bg-[#C9A24A] px-5 py-2.5 text-[14px] font-semibold text-[#0B1020] hover:bg-[#DDB963] cursor-pointer"
            >
              + Add event
            </button>
          </div>

          {events.length === 0 ? (
            <div className="mx-auto max-w-md rounded-[10px] border border-[#27314D] bg-[#121A2E] p-8 text-center">
              <Sparkles className="mx-auto mb-3 h-6 w-6 text-[#C9A24A]" />
              <h3 className="font-royal-serif text-[22px] font-bold text-[#F5F1E6]">
                No events configured yet
              </h3>
              <p className="mt-1 text-[14px] text-[#A9B0C3]">
                Add events when ready to open registration on the public site.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {events.map((ev) => {
                const count = Number(ev.registeredCount) || 0;
                const max = Number(ev.maxSeats) || 50;
                const fillPct = Math.min(100, Math.round((count / max) * 100));
                const isFiltered = selectedEventFilter === ev.id;

                return (
                  <div
                    key={ev.id}
                    className={`flex flex-col justify-between rounded-[10px] border p-4 transition-colors ${
                      isFiltered
                        ? 'border-[#C9A24A] bg-[#C9A24A]/10'
                        : 'border-[#27314D] bg-[#121A2E]'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-[4px] border border-[#C9A24A]/40 bg-[#C9A24A]/10 px-2 py-0.5 text-[12px] font-semibold text-[#C9A24A]">
                          0{ev.eventNumber}
                        </span>
                        <span className="text-[12px] font-medium text-[#A9B0C3]">
                          {ev.category} ·{' '}
                          <span className="font-semibold text-[#C9A24A]">
                            {Number(ev.registrationFee) === 0
                              ? 'Free'
                              : `₹${
                                  ev.registrationFee !== undefined && ev.registrationFee !== ''
                                    ? ev.registrationFee
                                    : 100
                                }/${ev.feeType === 'flat' ? 'team' : 'member'}`}
                          </span>
                        </span>
                      </div>

                      <h3 className="font-royal-serif mb-0.5 line-clamp-1 text-[20px] font-bold text-[#F5F1E6]">
                        {ev.name}
                      </h3>
                      <p className="mb-3 line-clamp-1 text-[13px] text-[#A9B0C3]">
                        {ev.venue} · {ev.date}
                      </p>

                      <div className="mb-3.5 rounded-[6px] border border-[#27314D] bg-[#0B1020] p-3">
                        <div className="mb-1 flex items-baseline justify-between text-[13px]">
                          <span className="text-[#A9B0C3]">Registered</span>
                          <span className="font-semibold text-[#F5F1E6]">
                            <span className="text-[#C9A24A]">{count}</span> / {max}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-[4px] bg-[#121A2E]">
                          <div className="h-full bg-[#C9A24A]" style={{ width: `${fillPct}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-[#27314D] pt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedEventFilter(selectedEventFilter === ev.id ? 'all' : ev.id)
                        }
                        className={`ui-transition flex-1 rounded-[6px] py-1.5 text-[13px] font-semibold cursor-pointer ${
                          isFiltered
                            ? 'bg-[#C9A24A] text-[#0B1020]'
                            : 'border border-[#27314D] bg-[#0B1020] text-[#A9B0C3] hover:text-[#F5F1E6]'
                        }`}
                      >
                        {isFiltered ? 'Clear filter' : 'Filter roster'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingEvent(ev)}
                        className="ui-transition rounded-[6px] border border-[#27314D] bg-[#0B1020] p-2 text-[#A9B0C3] hover:border-[#C9A24A] hover:text-[#C9A24A] cursor-pointer"
                        title="Edit event details"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Registered Delegates Roster with Sorting */}
        <section>
          <div className="mb-4 flex flex-col items-start justify-between gap-3 lg:flex-row lg:items-center">
            <h2 className="font-royal-serif flex items-center gap-2 text-[26px] font-bold text-[#F5F1E6]">
              <span>Registered delegates</span>
              <span className="text-[15px] font-normal text-[#C9A24A]">
                ({sortedRegistrations.length})
              </span>
            </h2>

            <div className="flex w-full flex-wrap items-center gap-2.5 lg:w-auto">
              <div className="flex items-center gap-1.5 rounded-[6px] border border-[#27314D] bg-[#121A2E] px-3 py-2 text-[13px] text-[#F5F1E6]">
                <ArrowUpDown className="h-3.5 w-3.5 text-[#C9A24A]" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent text-[13px] outline-none cursor-pointer"
                  aria-label="Sort registered people"
                >
                  <option value="registeredAt" className="bg-[#121A2E]">Sort: Registration time</option>
                  <option value="fullName" className="bg-[#121A2E]">Sort: Name (A–Z)</option>
                  <option value="college" className="bg-[#121A2E]">Sort: College</option>
                  <option value="ticketId" className="bg-[#121A2E]">Sort: Pass ID</option>
                  <option value="eventsCount" className="bg-[#121A2E]">Sort: Events count</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                className="ui-transition flex items-center gap-1.5 rounded-[6px] border border-[#27314D] bg-[#121A2E] px-3 py-2 text-[13px] font-semibold text-[#C9A24A] hover:border-[#C9A24A] cursor-pointer"
                title="Toggle sort direction"
              >
                {sortOrder === 'asc' ? (
                  <>
                    <ArrowUp className="h-3.5 w-3.5" />
                    <span>Asc</span>
                  </>
                ) : (
                  <>
                    <ArrowDown className="h-3.5 w-3.5" />
                    <span>Desc</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-1.5 rounded-[6px] border border-[#27314D] bg-[#121A2E] px-3 py-2 text-[13px] text-[#F5F1E6]">
                <Filter className="h-3.5 w-3.5 text-[#C9A24A]" />
                <select
                  value={selectedEventFilter}
                  onChange={(e) => setSelectedEventFilter(e.target.value)}
                  className="bg-transparent text-[13px] outline-none cursor-pointer"
                >
                  <option value="all" className="bg-[#121A2E]">All events</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id} className="bg-[#121A2E]">
                      0{ev.eventNumber}: {ev.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex w-full items-center gap-2 rounded-[6px] border border-[#27314D] bg-[#121A2E] px-3 py-2 text-[13px] sm:w-64">
                <Search className="h-3.5 w-3.5 text-[#A9B0C3]" />
                <input
                  type="text"
                  placeholder="Search name, dept, college, pass ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-[13px] text-[#F5F1E6] placeholder-[#7C859E] outline-none"
                />
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[10px] border border-[#27314D] bg-[#121A2E]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-[#27314D] bg-[#0B1020] text-[12px] font-semibold text-[#A9B0C3]">
                  <tr>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleColumnSort('ticketId')}
                        className="inline-flex items-center gap-1 hover:text-[#F5F1E6] cursor-pointer"
                      >
                        <span>Pass ID</span>
                        {renderSortIcon('ticketId')}
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleColumnSort('fullName')}
                        className="inline-flex items-center gap-1 hover:text-[#F5F1E6] cursor-pointer"
                      >
                        <span>Delegate name</span>
                        {renderSortIcon('fullName')}
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleColumnSort('college')}
                        className="inline-flex items-center gap-1 hover:text-[#F5F1E6] cursor-pointer"
                      >
                        <span>College / Institution</span>
                        {renderSortIcon('college')}
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleColumnSort('eventsCount')}
                        className="inline-flex items-center gap-1 hover:text-[#F5F1E6] cursor-pointer"
                      >
                        <span>Events</span>
                        {renderSortIcon('eventsCount')}
                      </button>
                    </th>
                    <th className="px-4 py-3">Team</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleColumnSort('registeredAt')}
                        className="inline-flex items-center gap-1 hover:text-[#F5F1E6] cursor-pointer"
                      >
                        <span>Registered</span>
                        {renderSortIcon('registeredAt')}
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27314D]/70 text-[#A9B0C3]">
                  {sortedRegistrations.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-10 text-center text-[14px] italic text-[#7C859E]">
                        No registered delegates matching this query.
                      </td>
                    </tr>
                  ) : (
                    sortedRegistrations.map((reg) => (
                      <tr key={reg.id} className="transition-colors hover:bg-[#0B1020]/50">
                        <td className="px-4 py-3 font-semibold text-[#C9A24A]">
                          {reg.ticketId}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-semibold text-[#F5F1E6]">
                            <span>{reg.fullName}</span>
                            {reg.gender && (
                              <span className="rounded-[3px] border border-[#27314D] bg-[#0B1020] px-1.5 py-0.5 text-[10px] font-bold text-[#C9A24A]">
                                {reg.gender}
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] text-[#A9B0C3]">{reg.email}</div>
                          {reg.phone && (
                            <div className="text-[12px] text-[#8E96AD]">{reg.phone}</div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="max-w-[190px] truncate text-[#F5F1E6]">{reg.college}</div>
                          <div className="text-[12px] text-[#A9B0C3]">
                            {reg.yearOrRole}
                            {reg.department ? ` · ${reg.department}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex max-w-[200px] flex-wrap gap-1">
                            {reg.eventDetails && reg.eventDetails.length > 0 ? (
                              reg.eventDetails.map((ev, i) => (
                                <span
                                  key={i}
                                  className="rounded-[4px] border border-[#27314D] bg-[#0B1020] px-2 py-0.5 text-[12px] text-[#C9A24A]"
                                  title={ev.name}
                                >
                                  {ev.name}
                                </span>
                              ))
                            ) : (
                              <span>—</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[13px]">
                          {reg.teamName || (reg.teamMembers && reg.teamMembers.length > 0) ? (
                            <div className="max-w-[200px]">
                              {reg.teamName && (
                                <div className="font-medium text-[#C9A24A]">{reg.teamName}</div>
                              )}
                              {reg.teamMembers && reg.teamMembers.length > 0 && (
                                <div className="mt-0.5 text-[12px] text-[#A9B0C3]">
                                  {reg.teamMembers.join(', ')}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="italic text-[#7C859E]">Individual</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {reg.paymentStatus === 'Free / Exempt' ||
                          ((reg.paymentAmount === 0 || reg.paymentAmount === '0') && !reg.transactionId) ? (
                            <span className="text-[12px] italic text-[#7C859E]">—</span>
                          ) : (
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-1">
                                <PaymentStatusBadge status={reg.paymentStatus} />
                                {reg.ocrVerified && (
                                  <span
                                    className="inline-flex items-center gap-0.5 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300"
                                    title="Transaction ID matched in uploaded screenshot"
                                  >
                                    <ShieldCheck className="h-2.5 w-2.5" />
                                    UTR Matched
                                  </span>
                                )}
                              </div>
                              {(reg.paymentAmount || reg.transactionId) && (
                                <div className="text-[12px] text-[#A9B0C3]">
                                  {reg.paymentAmount ? `₹${reg.paymentAmount}` : ''}
                                  {reg.paymentAmount && reg.transactionId ? ' · ' : ''}
                                  {reg.transactionId ? (
                                    <span className="font-mono text-[11px] text-[#F5F1E6]">
                                      {reg.transactionId}
                                    </span>
                                  ) : null}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[13px]">
                          {reg.registeredAt
                            ? new Date(reg.registeredAt).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {reg.paymentStatus !== 'Free / Exempt' &&
                              (reg.paymentScreenshotUrl || reg.transactionId) && (
                              <button
                                type="button"
                                onClick={() => setInspectingPayment(reg)}
                                className="ui-transition rounded-[6px] border border-[#27314D] bg-[#0B1020] p-1.5 text-[#A9B0C3] hover:border-[#C9A24A] hover:text-[#C9A24A] cursor-pointer"
                                title="Inspect & verify payment"
                              >
                                <Receipt className="h-4 w-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setViewingPass({
                                  registration: reg,
                                  registeredEvents: reg.eventDetails || [],
                                })
                              }
                              className="ui-transition rounded-[6px] border border-[#27314D] bg-[#0B1020] p-1.5 text-[#A9B0C3] hover:border-[#C9A24A] hover:text-[#C9A24A] cursor-pointer"
                              title="View entry pass"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteRegistration(reg.id, reg.fullName)}
                              className="ui-transition rounded-[6px] border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                              title="Cancel registration"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <AnimatePresence>
        {editingEvent && (
          <EditEventModal
            event={editingEvent}
            onClose={() => setEditingEvent(null)}
            onSave={handleEventSaved}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewingPass && (
          <DelegatePassModal data={viewingPass} onClose={() => setViewingPass(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {inspectingPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setInspectingPayment(null)}
              className="fixed inset-0 bg-[#080C1B]/80 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[10px] border border-[#27314D] bg-[#121A2E] p-6 text-[#F5F1E6] shadow-2xl"
            >
            <button
              type="button"
              onClick={() => setInspectingPayment(null)}
              aria-label="Close payment inspection"
              className="ui-transition absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#27314D] bg-[#0B1020] text-[#A9B0C3] hover:border-[#C9A24A] hover:text-[#F5F1E6] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4 pr-8">
              <div className="text-[12px] font-semibold text-[#C9A24A]">
                {inspectingPayment.ticketId}
              </div>
              <h3 className="font-royal-serif text-[24px] font-bold text-[#F5F1E6]">
                Payment Verification
              </h3>
              <p className="text-[13px] text-[#A9B0C3]">
                {inspectingPayment.fullName} · {inspectingPayment.college}
              </p>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 rounded-[8px] border border-[#27314D] bg-[#0B1020] p-3.5 text-[13px]">
              <div>
                <span className="block text-[11px] text-[#7C859E]">Fee Amount</span>
                <span className="font-bold text-[#C9A24A]">
                  ₹{inspectingPayment.paymentAmount ?? 100}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[#7C859E]">Status</span>
                <div className="mt-0.5">
                  <PaymentStatusBadge status={inspectingPayment.paymentStatus} />
                </div>
              </div>
              <div className="col-span-2">
                <span className="block text-[11px] text-[#7C859E]">Transaction ID / UTR</span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="break-all font-mono font-semibold text-[#F5F1E6]">
                    {inspectingPayment.transactionId || '—'}
                  </span>
                  {inspectingPayment.ocrVerified && (
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <ShieldCheck className="h-3 w-3" />
                      Screenshot Match Verified
                    </span>
                  )}
                </div>
              </div>
            </div>

            {inspectingPayment.paymentScreenshotUrl ? (
              <div className="mb-5 overflow-hidden rounded-[8px] border border-[#27314D] bg-[#0B1020] p-2">
                <img
                  src={inspectingPayment.paymentScreenshotUrl}
                  alt="Delegate payment screenshot"
                  className="mx-auto max-h-80 w-auto rounded-[4px] object-contain"
                />
              </div>
            ) : (
              <div className="mb-5 rounded-[8px] border border-dashed border-[#27314D] bg-[#0B1020] p-6 text-center text-[13px] italic text-[#7C859E]">
                No screenshot uploaded.
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={updatingPayment}
                onClick={() => handleUpdatePaymentStatus(inspectingPayment.id, 'Verified')}
                className="ui-transition inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] border border-emerald-500/40 bg-emerald-500/15 px-3 text-[13px] font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Verify</span>
              </button>
              <button
                type="button"
                disabled={updatingPayment}
                onClick={() =>
                  handleUpdatePaymentStatus(inspectingPayment.id, 'Pending Verification')
                }
                className="ui-transition inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] border border-amber-400/40 bg-amber-400/15 px-3 text-[13px] font-semibold text-amber-300 hover:bg-amber-400/25 disabled:opacity-50 cursor-pointer"
              >
                <Clock className="h-4 w-4" />
                <span>Pending</span>
              </button>
              <button
                type="button"
                disabled={updatingPayment}
                onClick={() => handleUpdatePaymentStatus(inspectingPayment.id, 'Rejected')}
                className="ui-transition inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] border border-rose-500/40 bg-rose-500/15 px-3 text-[13px] font-semibold text-rose-300 hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
              >
                <XCircle className="h-4 w-4" />
                <span>Reject</span>
              </button>
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {paymentSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPaymentSettingsOpen(false)}
              className="fixed inset-0 bg-[#080C1B]/80 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[10px] border border-[#27314D] bg-[#121A2E] p-6 text-[#F5F1E6] shadow-2xl"
            >
            <button
              type="button"
              onClick={() => setPaymentSettingsOpen(false)}
              aria-label="Close payment settings"
              className="ui-transition absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#27314D] bg-[#0B1020] text-[#A9B0C3] hover:border-[#C9A24A] hover:text-[#F5F1E6] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-royal-serif text-[24px] font-bold text-[#F5F1E6]">
              UPI &amp; QR Settings
            </h3>
            <p className="mt-1 text-[13px] text-[#A9B0C3]">
              Leave blank to keep UPI &amp; QR hidden until ready, or set your UPI ID / QR code image here.
            </p>

            {paymentConfigNotice && (
              <div className="mt-3 rounded-[6px] border border-[#C9A24A]/40 bg-[#C9A24A]/10 px-3 py-2 text-[13px] text-[#F5EEDB]">
                {paymentConfigNotice}
              </div>
            )}

            <form onSubmit={handleSavePaymentConfig} className="mt-4 space-y-4">
              <div>
                <label htmlFor="cfg-upiId" className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">
                  UPI ID (optional)
                </label>
                <input
                  id="cfg-upiId"
                  type="text"
                  value={paymentConfigForm.upiId}
                  onChange={(e) =>
                    setPaymentConfigForm((prev) => ({ ...prev, upiId: e.target.value }))
                  }
                  placeholder="Leave blank for now"
                  className="w-full rounded-[6px] border border-[#27314D] bg-[#0B1020] px-3.5 py-2.5 text-[14px] text-[#F5F1E6] placeholder-[#7C859E] outline-none focus:border-[#C9A24A]"
                />
              </div>

              <div>
                <label htmlFor="cfg-fee" className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">
                  Fee per member (₹)
                </label>
                <input
                  id="cfg-fee"
                  type="number"
                  min="1"
                  value={paymentConfigForm.feePerMember}
                  onChange={(e) =>
                    setPaymentConfigForm((prev) => ({ ...prev, feePerMember: e.target.value }))
                  }
                  className="w-full rounded-[6px] border border-[#27314D] bg-[#0B1020] px-3.5 py-2.5 text-[14px] text-[#F5F1E6] outline-none focus:border-[#C9A24A]"
                />
              </div>

              <div>
                <label htmlFor="cfg-qrUpload" className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">
                  Custom QR Code Image (optional)
                </label>
                <input
                  id="cfg-qrUpload"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setPaymentConfigForm((prev) => ({
                        ...prev,
                        qrCodeDataUrl: reader.result,
                        clearQr: false,
                      }));
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="block w-full text-[13px] text-[#A9B0C3] file:mr-3 file:rounded-[5px] file:border file:border-[#27314D] file:bg-[#0B1020] file:px-3 file:py-1.5 file:text-[13px] file:font-semibold file:text-[#C9A24A]"
                />

                {(paymentConfigForm.qrCodeDataUrl ||
                  (paymentConfigForm.qrCodeUrl && !paymentConfigForm.clearQr)) && (
                  <div className="mt-2.5 flex items-center justify-between rounded-[6px] border border-[#27314D] bg-[#0B1020] p-2.5">
                    <img
                      src={paymentConfigForm.qrCodeDataUrl || paymentConfigForm.qrCodeUrl}
                      alt="Configured payment QR preview"
                      className="h-14 w-14 rounded-[4px] bg-white object-contain p-1"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentConfigForm((prev) => ({
                          ...prev,
                          qrCodeDataUrl: '',
                          clearQr: true,
                        }))
                      }
                      className="text-[12px] font-semibold text-rose-400 hover:underline cursor-pointer"
                    >
                      Remove QR
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#27314D] pt-4">
                <button
                  type="button"
                  onClick={() => setPaymentSettingsOpen(false)}
                  className="rounded-[6px] border border-[#27314D] bg-[#0B1020] px-4 py-2 text-[13px] font-semibold text-[#A9B0C3] hover:text-[#F5F1E6] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingPaymentConfig}
                  className="rounded-[6px] bg-[#C9A24A] px-5 py-2 text-[13px] font-semibold text-[#0B1020] hover:bg-[#DDB963] disabled:opacity-50 cursor-pointer"
                >
                  {savingPaymentConfig ? 'Saving...' : 'Save settings'}
                </button>
              </div>
            </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
