import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Download,
  Trash2,
  RefreshCw,
  Edit,
  Eye,
  EyeOff,
  Lock,
  ArrowLeft,
  AlertCircle,
  FileSpreadsheet,
  Users,
  Calendar,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Trophy,
  Ticket,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import EditEventModal from './EditEventModal';
import DelegatePassModal from './DelegatePassModal';
import { formatTeamTypeLabel } from '../utils/eventSheetSchema';

function StatusBadge({ status = 'Open' }) {
  const styles =
    status === 'Full'
      ? { wrap: 'border-[#7A1620]/30 bg-[#FCEEEF] text-[#7A1620]', dot: 'bg-[#9E1420]' }
      : status === 'Filling fast'
      ? { wrap: 'border-[#B86614]/35 bg-[#FEF3E1] text-[#8A4608]', dot: 'bg-[#C46E17]' }
      : { wrap: 'border-[#2D6A4F]/30 bg-[#EAF5EE] text-[#22543D]', dot: 'bg-[#2D6A4F]' };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${styles.wrap}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      <span>{status}</span>
    </span>
  );
}

function formatSyncTime(iso) {
  if (!iso) return 'Not updated yet';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '—';
  }
}

function ConfirmModal({ config, busy, onCancel, onConfirm }) {
  if (!config) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={busy ? undefined : onCancel}
        className="fixed inset-0 bg-[#2E1C11]/60"
      />
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 w-full max-w-md rounded-[14px] border border-[#DFCCB2] bg-[#FFFFFF] p-6 text-[#2E1C11] shadow-[0_24px_60px_rgba(46,28,17,0.3)]"
      >
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#FCEEEF] text-[#7A1620]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3
              id="confirm-modal-title"
              className="font-royal-serif text-[22px] font-bold leading-snug text-[#2E1C11]"
            >
              {config.title}
            </h3>
            <p className="mt-1 text-[14px] leading-relaxed text-[#5C3D2E]">{config.message}</p>
          </div>
        </div>

        {config.warningNote && (
          <div className="mb-5 rounded-[8px] border border-[#D4A017]/50 bg-[#FEF5D6] px-3.5 py-2.5 text-[13px] text-[#5E3E04]">
            {config.warningNote}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="ui-transition rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#5C3D2E] hover:border-[#5C3D2E] hover:text-[#2E1C11] disabled:opacity-50 cursor-pointer"
          >
            Keep it
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="ui-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[#7A1620] px-4 py-2 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] disabled:opacity-60 cursor-pointer"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Removing...</span>
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                <span>{config.confirmLabel || 'Delete'}</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function ToastViewport({ toasts, onDismiss, onDownload }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 pb-[env(safe-area-inset-bottom)]"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto rounded-[10px] border p-3.5 shadow-[0_12px_30px_rgba(46,28,17,0.18)] ${
                isError
                  ? 'border-[#7A1620]/35 bg-[#FCEEEF] text-[#5B0F17]'
                  : 'border-[#D9C7AC] bg-[#FFFFFF] text-[#2E1C11]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {isError ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9E1420]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4F]" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium leading-snug">{toast.message}</p>
                  {toast.actions && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {toast.actions.excelUrl && (
                        <button
                          type="button"
                          onClick={() => onDownload(toast.actions.excelUrl, toast.actions.excelFilename)}
                          className="ui-transition inline-flex items-center gap-1 rounded-[6px] border border-[#D4A017]/60 bg-[#FEF5D6] px-2.5 py-1 text-[12px] font-semibold text-[#5E3E04] hover:bg-[#F4D160] cursor-pointer"
                        >
                          <FileSpreadsheet className="h-3 w-3" />
                          <span>Download Excel</span>
                        </button>
                      )}
                      {toast.actions.csvUrl && (
                        <button
                          type="button"
                          onClick={() => onDownload(toast.actions.csvUrl, toast.actions.csvFilename)}
                          className="ui-transition inline-flex items-center gap-1 rounded-[6px] border border-[#D9C7AC] bg-[#FAF6EF] px-2.5 py-1 text-[12px] font-semibold text-[#5C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                        >
                          <Download className="h-3 w-3" />
                          <span>CSV</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDismiss(toast.id)}
                  aria-label="Dismiss"
                  className="no-depth text-[#7A5A46] hover:text-[#7A1620] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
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
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('events');
  const [stats, setStats] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [exportSheets, setExportSheets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventFilter, setSelectedEventFilter] = useState('all');
  const [sortOption, setSortOption] = useState('newest');
  const [expandedSheetId, setExpandedSheetId] = useState(null);

  const [editingEvent, setEditingEvent] = useState(null);
  const [viewingPass, setViewingPass] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState('');
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, type = 'success', actions = null) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, type, actions }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, actions ? 6500 : 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const adminFetch = useCallback(
    async (url, options = {}) => {
      const headers = { ...(options.headers || {}) };
      const token = adminToken || sessionStorage.getItem('midas_admin_token') || '';
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(url, {
        ...options,
        credentials: 'include',
        headers,
      });
      if (res.status === 401) {
        sessionStorage.removeItem('midas_admin_token');
        sessionStorage.removeItem('midas_admin_auth');
        setAdminToken('');
        setIsAuthenticated(false);
        setAuthError('Session expired. Please sign in again.');
      }
      return res;
    },
    [adminToken]
  );

  // Check existing session on mount
  useEffect(() => {
    let cancelled = false;
    sessionStorage.removeItem('midas_admin_auth');
    const savedToken = sessionStorage.getItem('midas_admin_token') || '';
    const headers = savedToken ? { Authorization: `Bearer ${savedToken}` } : {};
    fetch('/api/admin/session', { credentials: 'include', headers })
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

  // Load dashboard data whenever auth, filter, search, or manual refresh changes
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;

    const load = async () => {
      try {
        const [statsRes, regsRes, eventsRes, sheetsRes] = await Promise.all([
          adminFetch('/api/stats'),
          adminFetch(
            `/api/registrations?eventId=${encodeURIComponent(selectedEventFilter)}&search=${encodeURIComponent(searchQuery)}`
          ),
          fetch('/api/events'),
          adminFetch('/api/exports/index'),
        ]);

        const [statsData, regsData, eventsData, sheetsData] = await Promise.all([
          statsRes.json(),
          regsRes.json(),
          eventsRes.json(),
          sheetsRes.json().catch(() => ({ success: false })),
        ]);

        if (cancelled) return;
        if (statsData.success) setStats(statsData.stats);
        if (regsData.success) setRegistrations(regsData.registrations);
        if (eventsData.success) setEvents(eventsData.events);
        if (sheetsData.success) setExportSheets(sheetsData.sheets);
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load admin data:', err);
          pushToast('Could not load data. Check your connection.', 'error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, adminFetch, selectedEventFilter, searchQuery, refreshTick, pushToast]);

  const triggerRefresh = useCallback(() => {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!passcode.trim()) {
      setAuthError('Please enter your passcode.');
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
        setAuthError(data.message || 'Wrong passcode. Please try again.');
        return;
      }
      if (data.token) {
        sessionStorage.setItem('midas_admin_token', data.token);
        setAdminToken(data.token);
      }
      setPasscode('');
      setIsAuthenticated(true);
    } catch {
      setAuthError('Cannot reach the server. Please try again.');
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

  const sortedRegistrations = useMemo(() => {
    const list = [...registrations];
    list.sort((a, b) => {
      if (sortOption === 'name') {
        return (a.fullName || '').localeCompare(b.fullName || '');
      }
      if (sortOption === 'college') {
        return (a.college || a.department || '').localeCompare(b.college || b.department || '');
      }
      if (sortOption === 'ticketId') {
        return (a.ticketId || '').localeCompare(b.ticketId || '');
      }
      if (sortOption === 'oldest') {
        return new Date(a.registeredAt || 0).getTime() - new Date(b.registeredAt || 0).getTime();
      }
      return new Date(b.registeredAt || 0).getTime() - new Date(a.registeredAt || 0).getTime();
    });
    return list;
  }, [registrations, sortOption]);

  const sheetMap = useMemo(
    () => Object.fromEntries(exportSheets.map((s) => [s.eventId, s])),
    [exportSheets]
  );

  const activeFilterEvent = useMemo(
    () => events.find((ev) => ev.id === selectedEventFilter) || null,
    [events, selectedEventFilter]
  );

  const downloadFileFromUrl = useCallback(
    async (url, fallbackFilename, loadingKey = url) => {
      setDownloadingKey(loadingKey);
      try {
        const res = await adminFetch(url);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          pushToast(errData.message || 'Could not download file.', 'error');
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
        pushToast(`Downloaded ${filename}`, 'success');
      } catch (err) {
        console.error('Export error:', err);
        pushToast('Download failed. Please try again.', 'error');
      } finally {
        setDownloadingKey('');
      }
    },
    [adminFetch, pushToast]
  );

  const buildFilteredExportUrl = (endpoint) => {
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

  const handleViewEventParticipants = (eventId) => {
    setSelectedEventFilter(eventId);
    setSearchQuery('');
    setActiveTab('participants');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const requestDeleteRegistration = (reg) => {
    setConfirmState({
      kind: 'registration',
      id: reg.id,
      title: 'Cancel registration?',
      message: `Remove ${reg.fullName} (${reg.ticketId})? Their seat will open back up.`,
      confirmLabel: 'Remove',
    });
  };

  const requestDeleteEvent = (ev) => {
    const count = Number(ev.registeredCount) || 0;
    setConfirmState({
      kind: 'event',
      id: ev.id,
      title: `Delete "${ev.name}"?`,
      message: 'This removes the event from the website and deletes its Excel/CSV files.',
      warningNote:
        count > 0
          ? `${count} participant${count === 1 ? ' is' : 's are'} registered for this event. Their pass will stay saved.`
          : null,
      confirmLabel: 'Delete',
    });
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      const endpoint =
        confirmState.kind === 'registration'
          ? `/api/registrations/${confirmState.id}`
          : `/api/events/${confirmState.id}`;
      const res = await adminFetch(endpoint, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        pushToast(data.message || 'Could not complete action.', 'error');
        return;
      }
      if (confirmState.kind === 'event') {
        if (selectedEventFilter === confirmState.id) setSelectedEventFilter('all');
        if (editingEvent?.id === confirmState.id) setEditingEvent(null);
      }
      pushToast(confirmState.kind === 'event' ? 'Event deleted.' : 'Registration removed.', 'success');
      setConfirmState(null);
      triggerRefresh();
    } catch (err) {
      console.error('Delete error:', err);
      pushToast('Request failed. Check your connection.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleOpenCreateEvent = () => {
    const nextNumber =
      events.length > 0 ? Math.max(...events.map((e) => Number(e.eventNumber) || 0)) + 1 : 1;
    setEditingEvent({
      id: '',
      eventNumber: nextNumber,
      name: '',
      category: '',
      tagline: '',
      description: '',
      date: 'March 2027',
      time: '10:00 AM',
      venue: 'KASC Campus, Coimbatore',
      teamType: 'Individual',
      maxSeats: 50,
      prizePool: 'Trophies + Merit Certificates',
      rules: [],
      coordinatorName: '',
      coordinatorContact: '',
    });
  };

  const handleEventSaved = (savedEvent, exportSheet, isNew) => {
    setEditingEvent(null);
    triggerRefresh();
    pushToast(
      isNew ? `Added "${savedEvent?.name || 'event'}".` : `Saved "${savedEvent?.name || 'event'}".`,
      'success',
      exportSheet
        ? {
            csvUrl: exportSheet.csvUrl,
            csvFilename: exportSheet.csvFilename,
            excelUrl: exportSheet.excelUrl,
            excelFilename: exportSheet.excelFilename,
          }
        : null
    );
  };

  // ---- Loading session ----
  if (checkingSession) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF6EF] p-4 text-[#5C3D2E]">
        <div className="flex items-center gap-2.5 text-[14px] font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-[#7A1620]" />
          <span>Loading admin...</span>
        </div>
      </div>
    );
  }

  // ---- Sign-In View ----
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF6EF] p-4">
        <div className="w-full max-w-sm overflow-hidden rounded-[14px] border border-[#DFCCB2] bg-[#FFFFFF] shadow-[0_18px_50px_rgba(46,28,17,0.12)]">
          <div className="h-1 w-full bg-gradient-to-r from-[#7A1620] via-[#D4A017] to-[#7A1620]" />
          <div className="p-6 sm:p-8">
            <div className="mb-6 flex flex-col items-center text-center">
              <img
                src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.webp`}
                alt="Midas Touch crest"
                width={58}
                height={58}
                decoding="async"
                className="h-14 w-14 rounded-full object-contain"
              />
              <h1 className="font-royal-serif mt-3 text-[26px] font-bold leading-tight text-[#7A1620]">
                Admin Sign In
              </h1>
              <p className="mt-0.5 text-[13px] text-[#7A5A46]">Midas Touch</p>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 flex items-center gap-2 rounded-[8px] border border-[#7A1620]/30 bg-[#FCEEEF] p-3 text-[13px] font-medium text-[#7A1620]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-passcode"
                  className="mb-1.5 block text-[13px] font-semibold text-[#4A2F1D]"
                >
                  Passcode
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B7E68]" />
                  <input
                    id="admin-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter passcode"
                    className="ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FAF6EF] py-2.5 pl-9 pr-10 text-[15px] text-[#2E1C11] placeholder-[#9B7E68] outline-none focus:border-[#7A1620] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#D4A017]/25"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    className="no-depth absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7A5A46] hover:text-[#7A1620] cursor-pointer"
                  >
                    {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={signingIn}
                className="ui-transition inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[#7A1620] text-[15px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] disabled:opacity-60 cursor-pointer"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </form>

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={onBackToSite}
                className="no-depth ui-transition text-[13.5px] font-medium text-[#6B4A35] hover:text-[#7A1620] cursor-pointer"
              >
                ← Back to website
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalCount = stats?.totalRegistrations ?? registrations.length;
  const uniqueCount = stats?.uniqueParticipants ?? 0;
  const seatsFilled = stats?.totalSeatsFilled ?? 0;
  const totalCapacity = stats?.totalCapacity ?? 0;
  const fillPct = Math.min(100, stats?.overallFillPercentage ?? 0);
  const topEvent = stats?.topEvent || null;
  const hasFilters = selectedEventFilter !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="min-h-[100dvh] bg-[#FAF6EF] pb-16 text-[#2E1C11]">
      {/* Simple, Calm Header */}
      <header className="sticky top-0 z-30 border-b border-[#D4A017]/55 bg-[#6E141D] text-[#FFFFFF] shadow-sm">
        <div className="site-container flex h-15 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onBackToSite}
              className="ui-transition inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[7px] border border-[#9E4750] bg-[#550F16] px-2.5 text-[13px] font-semibold text-[#FFFFFF] hover:bg-[#440C12] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Site</span>
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <img
                src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.webp`}
                alt=""
                width={30}
                height={30}
                decoding="async"
                className="h-7.5 w-7.5 shrink-0 rounded-full object-contain"
              />
              <span className="font-royal-serif truncate text-[18px] font-bold sm:text-[20px]">
                Midas Touch
              </span>
              <span className="hidden rounded-full border border-[#C9A24A]/70 bg-[#550F16] px-2 py-0.5 text-[11px] font-semibold text-[#F4D160] sm:inline">
                Admin
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={triggerRefresh}
              disabled={loading}
              aria-label="Refresh"
              title="Refresh"
              className="ui-transition flex h-9 w-9 items-center justify-center rounded-[7px] border border-[#9E4750] bg-[#550F16] text-[#FFFFFF] hover:bg-[#440C12] cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="ui-transition h-9 rounded-[7px] border border-[#9E4750] bg-[#550F16] px-3 text-[13px] font-semibold text-[#FFFFFF] hover:bg-[#440C12] cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="site-container pt-5 sm:pt-7">
        {/* Clean 4-Card Summary */}
        <div className="mb-6 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => setActiveTab('events')}
            className="ui-transition rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4 text-left hover:border-[#C9971C] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[12.5px] font-semibold text-[#6B4A35]">
              <span>Events</span>
              <Calendar className="h-4 w-4 text-[#7A1620]" />
            </div>
            <div className="font-royal-serif mt-1.5 text-[30px] font-bold leading-none text-[#2E1C11]">
              {events.length}
            </div>
            <div className="mt-1 text-[12px] text-[#7A5A46]">Manage events</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedEventFilter('all');
              setActiveTab('participants');
            }}
            className="ui-transition rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4 text-left hover:border-[#C9971C] cursor-pointer"
          >
            <div className="flex items-center justify-between text-[12.5px] font-semibold text-[#6B4A35]">
              <span>Participants</span>
              <Users className="h-4 w-4 text-[#7A1620]" />
            </div>
            <div className="font-royal-serif mt-1.5 text-[30px] font-bold leading-none text-[#7A1620]">
              {totalCount}
            </div>
            <div className="mt-1 text-[12px] text-[#7A5A46]">
              {uniqueCount > 0 && uniqueCount !== totalCount
                ? `${uniqueCount} unique people`
                : 'View everyone'}
            </div>
          </button>

          <div className="rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4">
            <div className="flex items-center justify-between text-[12.5px] font-semibold text-[#6B4A35]">
              <span>Seats filled</span>
              <span className="text-[12px] font-bold text-[#7A1620]">{fillPct}%</span>
            </div>
            <div className="font-royal-serif mt-1.5 text-[30px] font-bold leading-none text-[#2E1C11]">
              {seatsFilled}
              <span className="ml-1 font-sans text-[13px] font-normal text-[#7A5A46]">
                / {totalCapacity}
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE3CE]">
              <div
                className="h-full w-full origin-left rounded-full bg-[#7A1620] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `scaleX(${Math.max(0, Math.min(100, fillPct)) / 100})` }}
              />
            </div>
          </div>

          <div className="rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4">
            <div className="flex items-center justify-between text-[12.5px] font-semibold text-[#6B4A35]">
              <span>Most popular</span>
              <Trophy className="h-4 w-4 text-[#C9971C]" />
            </div>
            <div className="font-royal-serif mt-1.5 truncate text-[20px] font-bold leading-snug text-[#2E1C11] sm:text-[22px]">
              {topEvent ? topEvent.name : '—'}
            </div>
            <div className="mt-0.5 text-[12px] text-[#7A5A46]">
              {topEvent ? `${topEvent.registeredCount} joined` : 'No entries yet'}
            </div>
          </div>
        </div>

        {/* Two Clear Tabs */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="mb-6 grid w-full grid-cols-2 gap-1 rounded-[10px] border border-[#DFCCB2] bg-[#FFFFFF] p-1 sm:inline-flex sm:w-auto"
        >
          {[
            { id: 'events', label: `Events (${events.length})`, icon: Calendar },
            { id: 'participants', label: `Participants (${totalCount})`, icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`ui-transition inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[7px] px-4 py-2 text-[14px] font-semibold cursor-pointer ${
                  active
                    ? 'bg-[#7A1620] text-[#FFFFFF] shadow-xs'
                    : 'text-[#5C3D2E] hover:bg-[#FAF6EF] hover:text-[#7A1620]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'events' ? (
            <motion.section
              key="tab-events"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-royal-serif text-[26px] font-bold leading-tight text-[#2E1C11]">
                    Events
                  </h2>
                  <p className="text-[13.5px] text-[#6B4A35]">
                    Add, edit, or download participant lists for each event.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOpenCreateEvent}
                  className="ui-transition inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] bg-[#7A1620] px-5 py-2 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add event</span>
                </button>
              </div>

              {events.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-[#D9C7AC] bg-[#FFFFFF] p-10 text-center">
                  <Calendar className="mx-auto mb-2.5 h-7 w-7 text-[#C9971C]" />
                  <h3 className="font-royal-serif text-[22px] font-bold text-[#2E1C11]">
                    No events yet
                  </h3>
                  <p className="mt-1 text-[14px] text-[#6B4A35]">
                    Add your first event so students can start registering.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenCreateEvent}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[#7A1620] px-5 py-2 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add first event</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {events.map((ev) => {
                    const count = Number(ev.registeredCount) || 0;
                    const max = Number(ev.maxSeats) || 50;
                    const pct = Math.min(100, Math.round((count / max) * 100));
                    const status = count >= max ? 'Full' : pct >= 80 ? 'Filling fast' : 'Open';
                    const numLabel = String(Number(ev.eventNumber) || 1).padStart(2, '0');
                    const sheet = sheetMap[ev.id] || ev.exportSheet;
                    const isExpanded = expandedSheetId === ev.id;
                    const csvLoading = downloadingKey === `ev-csv-${ev.id}`;
                    const xlsLoading = downloadingKey === `ev-xls-${ev.id}`;

                    return (
                      <article
                        key={ev.id}
                        className="flex flex-col justify-between rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(46,28,17,0.04)] transition-colors hover:border-[#C9971C]"
                      >
                        <div>
                          <div className="mb-2.5 flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold uppercase tracking-wide text-[#7A5A46]">
                              #{numLabel} · {ev.category}
                            </span>
                            <StatusBadge status={status} />
                          </div>

                          <h3 className="font-royal-serif text-[23px] font-bold leading-snug text-[#2E1C11]">
                            {ev.name}
                          </h3>

                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#5C3D2E]">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-[#7A1620]" />
                              <span>{ev.date}</span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#7A1620]" />
                              <span className="max-w-[170px] truncate">{ev.venue}</span>
                            </span>
                            <span className="text-[#7A5A46]">{formatTeamTypeLabel(ev.teamType)}</span>
                          </div>

                          {/* Simple Seats Progress */}
                          <div className="mt-4">
                            <div className="mb-1 flex items-center justify-between text-[13px]">
                              <span className="font-semibold text-[#2E1C11]">
                                {count} / {max} seats
                              </span>
                              <span className="text-[12px] text-[#7A5A46]">{pct}%</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFE3CE]">
                              <div
                                className={`h-full w-full origin-left rounded-full will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                  status === 'Full'
                                    ? 'bg-[#9E1420]'
                                    : status === 'Filling fast'
                                    ? 'bg-[#C46E17]'
                                    : 'bg-[#C9971C]'
                                }`}
                                style={{ transform: `scaleX(${Math.max(0, Math.min(100, pct)) / 100})` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Clear Actions */}
                        <div className="mt-5 space-y-2 border-t border-[#EFE3CE] pt-3.5">
                          <button
                            type="button"
                            onClick={() => handleViewEventParticipants(ev.id)}
                            className="ui-transition inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#D9C7AC] bg-[#FAF6EF] px-3 text-[13.5px] font-semibold text-[#4A2F1D] hover:border-[#7A1620] hover:bg-[#FCEEEF] hover:text-[#7A1620] cursor-pointer"
                          >
                            <Users className="h-4 w-4" />
                            <span>View participants ({count})</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingEvent(ev)}
                              className="ui-transition inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] px-2.5 text-[12.5px] font-semibold text-[#4A2F1D] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                            >
                              <Edit className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              disabled={xlsLoading}
                              onClick={() =>
                                downloadFileFromUrl(
                                  `/api/events/${encodeURIComponent(ev.id)}/export/excel`,
                                  sheet?.excelFilename || `event-${numLabel}.xls`,
                                  `ev-xls-${ev.id}`
                                )
                              }
                              className="ui-transition inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-[7px] border border-[#C9971C] bg-[#F4D160] px-2.5 text-[12.5px] font-bold text-[#3D2605] hover:bg-[#E5B82E] disabled:opacity-60 cursor-pointer"
                            >
                              {xlsLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <FileSpreadsheet className="h-3.5 w-3.5" />
                              )}
                              <span>Excel</span>
                            </button>

                            <button
                              type="button"
                              disabled={csvLoading}
                              onClick={() =>
                                downloadFileFromUrl(
                                  `/api/events/${encodeURIComponent(ev.id)}/export/csv`,
                                  sheet?.csvFilename || `event-${numLabel}.csv`,
                                  `ev-csv-${ev.id}`
                                )
                              }
                              className="ui-transition inline-flex min-h-[38px] items-center justify-center gap-1 rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] px-2.5 text-[12.5px] font-semibold text-[#5C3D2E] hover:border-[#5C3D2E] hover:text-[#2E1C11] disabled:opacity-60 cursor-pointer"
                              title="Download CSV"
                            >
                              {csvLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>CSV</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => requestDeleteEvent(ev)}
                              aria-label={`Delete ${ev.name}`}
                              title="Delete event"
                              className="ui-transition flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] text-[#7A5A46] hover:border-[#7A1620] hover:bg-[#FCEEEF] hover:text-[#7A1620] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {sheet?.columnLabels?.length > 0 && (
                            <div className="pt-1">
                              <button
                                type="button"
                                onClick={() => setExpandedSheetId(isExpanded ? null : ev.id)}
                                className="no-depth flex w-full items-center justify-between text-[12px] font-medium text-[#7A5A46] hover:text-[#7A1620] cursor-pointer"
                              >
                                <span>Sheet columns ({sheet.columnLabels.length})</span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                              {isExpanded && (
                                <div className="mt-2 rounded-[8px] border border-[#EFE3CE] bg-[#FAF6EF] p-2.5 text-[11px]">
                                  <div className="flex flex-wrap gap-1">
                                    {sheet.columnLabels.map((lbl) => (
                                      <span
                                        key={lbl}
                                        className="rounded border border-[#DFCCB2] bg-[#FFFFFF] px-1.5 py-0.5 text-[#4A2F1D]"
                                      >
                                        {lbl}
                                      </span>
                                    ))}
                                  </div>
                                  <div className="mt-1.5 text-[#7A5A46]">
                                    Updated {formatSyncTime(sheet.updatedAt)}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </motion.section>
          ) : (
            <motion.section
              key="tab-participants"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-royal-serif text-[26px] font-bold leading-tight text-[#2E1C11]">
                    Participants
                  </h2>
                  <p className="text-[13.5px] text-[#6B4A35]">
                    {activeFilterEvent
                      ? `Showing people registered for ${activeFilterEvent.name}.`
                      : 'Search, filter, view passes, or download the list.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex">
                  <button
                    type="button"
                    disabled={downloadingKey === 'global-excel'}
                    onClick={() =>
                      downloadFileFromUrl(
                        buildFilteredExportUrl('/api/export/excel'),
                        'Midas-Touch-27-Report.xls',
                        'global-excel'
                      )
                    }
                    className="ui-transition inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] border border-[#C9971C] bg-[#F4D160] px-4 text-[13.5px] font-bold text-[#3D2605] hover:bg-[#E5B82E] disabled:opacity-60 cursor-pointer"
                  >
                    {downloadingKey === 'global-excel' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="h-4 w-4" />
                    )}
                    <span>Excel</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingKey === 'global-csv'}
                    onClick={() =>
                      downloadFileFromUrl(
                        buildFilteredExportUrl('/api/export'),
                        'Midas-Touch-27-Registrations.csv',
                        'global-csv'
                      )
                    }
                    className="ui-transition inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-4 text-[13.5px] font-semibold text-[#4A2F1D] hover:border-[#7A1620] hover:text-[#7A1620] disabled:opacity-60 cursor-pointer"
                  >
                    {downloadingKey === 'global-csv' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>CSV</span>
                  </button>
                </div>
              </div>

              {/* Clean Filter Bar */}
              <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <div className="relative flex items-center sm:col-span-6">
                  <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#7A5A46]" />
                  <input
                    type="text"
                    placeholder="Search name, college, phone, or pass ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] py-2.5 pl-9 pr-8 text-[14px] text-[#2E1C11] placeholder-[#9B7E68] outline-none focus:border-[#7A1620] focus:ring-2 focus:ring-[#D4A017]/20"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="no-depth absolute right-2.5 text-[#7A5A46] hover:text-[#7A1620] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={selectedEventFilter}
                    onChange={(e) => setSelectedEventFilter(e.target.value)}
                    aria-label="Filter by event"
                    className="ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-3 py-2.5 text-[14px] font-medium text-[#2E1C11] outline-none focus:border-[#7A1620] cursor-pointer"
                  >
                    <option value="all">All events</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    aria-label="Sort participants"
                    className="ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-3 py-2.5 text-[14px] font-medium text-[#2E1C11] outline-none focus:border-[#7A1620] cursor-pointer"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="name">Name (A–Z)</option>
                    <option value="college">College / Dept</option>
                    <option value="ticketId">Pass ID</option>
                  </select>
                </div>
              </div>

              {activeFilterEvent && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#D4A017]/50 bg-[#FEF5D6] px-3.5 py-2 text-[13px] text-[#5E3E04]">
                  <span>
                    Showing <strong>{sortedRegistrations.length}</strong> participant
                    {sortedRegistrations.length === 1 ? '' : 's'} for{' '}
                    <strong>{activeFilterEvent.name}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedEventFilter('all')}
                    className="no-depth font-bold text-[#7A1620] underline underline-offset-2 hover:text-[#4E1017] cursor-pointer"
                  >
                    Show all
                  </button>
                </div>
              )}

              {/* Empty State */}
              {sortedRegistrations.length === 0 ? (
                <div className="rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] px-4 py-12 text-center">
                  <Users className="mx-auto mb-2.5 h-7 w-7 text-[#C9971C] opacity-80" />
                  <p className="text-[15px] font-semibold text-[#2E1C11]">
                    {hasFilters ? 'No matches found' : 'No participants yet'}
                  </p>
                  <p className="mt-1 text-[13.5px] text-[#7A5A46]">
                    {hasFilters
                      ? 'Try a different name or show all events.'
                      : 'Registrations will appear here as soon as students sign up.'}
                  </p>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEventFilter('all');
                        setSearchQuery('');
                      }}
                      className="mt-4 rounded-[8px] border border-[#D9C7AC] bg-[#FAF6EF] px-4 py-2 text-[13.5px] font-semibold text-[#4A2F1D] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="space-y-3 md:hidden">
                    {sortedRegistrations.map((reg) => (
                      <article
                        key={reg.id}
                        className="rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4 shadow-[0_2px_8px_rgba(46,28,17,0.04)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono text-[12px] font-bold text-[#7A1620]">
                              {reg.ticketId}
                            </span>
                            <h3 className="truncate text-[16px] font-bold text-[#2E1C11]">
                              {reg.fullName}
                            </h3>
                          </div>
                          <span className="shrink-0 text-[12px] text-[#7A5A46]">
                            {reg.registeredAt
                              ? new Date(reg.registeredAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                })
                              : '—'}
                          </span>
                        </div>

                        <div className="mt-2 space-y-0.5 text-[13px] text-[#5C3D2E]">
                          <a href={`mailto:${reg.email}`} className="block break-all hover:text-[#7A1620]">
                            {reg.email}
                          </a>
                          {reg.phone && (
                            <a
                              href={`tel:${reg.phone.replace(/\s/g, '')}`}
                              className="inline-block font-medium text-[#7A5A46] hover:text-[#7A1620]"
                            >
                              {reg.phone}
                            </a>
                          )}
                          <p className="text-[12.5px] text-[#4A2F1D]">
                            {reg.college || reg.department || '—'}
                            {reg.yearOrRole ? ` · ${reg.yearOrRole}` : ''}
                          </p>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {reg.eventDetails?.length > 0 ? (
                            reg.eventDetails.map((ev) => (
                              <span
                                key={ev.id}
                                className="rounded-[5px] bg-[#FCEEEF] px-2 py-0.5 text-[11.5px] font-semibold text-[#7A1620]"
                              >
                                {ev.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[12px] italic text-[#9B7E68]">No active event</span>
                          )}
                          {reg.teamName && (
                            <span className="rounded-[5px] bg-[#F4ECE3] px-2 py-0.5 text-[11.5px] font-semibold text-[#4E2F1B]">
                              Team: {reg.teamName}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EFE3CE] pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              setViewingPass({
                                registration: reg,
                                registeredEvents: reg.eventDetails || [],
                              })
                            }
                            className="ui-transition inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[7px] border border-[#D4A017]/55 bg-[#FEF5D6] text-[13px] font-semibold text-[#5E3E04] hover:bg-[#F4D160] cursor-pointer"
                          >
                            <Ticket className="h-3.5 w-3.5" />
                            <span>View pass</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteRegistration(reg)}
                            className="ui-transition inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] text-[13px] font-semibold text-[#7A1620] hover:border-[#7A1620] hover:bg-[#FCEEEF] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* Clean 6-Column Desktop Table */}
                  <div className="hidden overflow-hidden rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] shadow-[0_2px_10px_rgba(46,28,17,0.04)] md:block">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[14px]">
                        <thead className="border-b border-[#E3D5BE] bg-[#FAF6EF] text-[12px] font-bold uppercase tracking-wide text-[#6B4A35]">
                          <tr>
                            <th className="px-4 py-3">Pass ID</th>
                            <th className="px-4 py-3">Participant</th>
                            <th className="px-4 py-3">College / Dept</th>
                            <th className="px-4 py-3">Events</th>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0E6D6]">
                          {sortedRegistrations.map((reg) => (
                            <tr key={reg.id} className="transition-colors hover:bg-[#FDFAF5]">
                              <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[13px] font-bold text-[#7A1620]">
                                {reg.ticketId}
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="font-semibold text-[#2E1C11]">{reg.fullName}</div>
                                <div className="text-[12.5px] text-[#5C3D2E]">{reg.email}</div>
                                {reg.phone && (
                                  <div className="text-[12px] text-[#7A5A46]">{reg.phone}</div>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="max-w-[220px] truncate font-medium text-[#2E1C11]">
                                  {reg.college || reg.department || '—'}
                                </div>
                                <div className="text-[12px] text-[#7A5A46]">
                                  {reg.yearOrRole || '—'}
                                  {reg.college && reg.department ? ` · ${reg.department}` : ''}
                                </div>
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="flex max-w-[240px] flex-wrap gap-1">
                                  {reg.eventDetails?.length > 0 ? (
                                    reg.eventDetails.map((ev) => (
                                      <span
                                        key={ev.id}
                                        className="rounded-[5px] bg-[#FCEEEF] px-2 py-0.5 text-[12px] font-semibold text-[#7A1620]"
                                      >
                                        {ev.name}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-[12px] italic text-[#9B7E68]">
                                      No active event
                                    </span>
                                  )}
                                </div>
                                {(reg.teamName || reg.teamMembers?.length > 0) && (
                                  <div className="mt-1 max-w-[240px] truncate text-[12px] text-[#6B4A35]">
                                    Team: {reg.teamName || reg.teamMembers.join(', ')}
                                  </div>
                                )}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5 text-[13px] text-[#6B4A35]">
                                {reg.registeredAt
                                  ? new Date(reg.registeredAt).toLocaleDateString('en-IN', {
                                      day: '2-digit',
                                      month: 'short',
                                    })
                                  : '—'}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setViewingPass({
                                        registration: reg,
                                        registeredEvents: reg.eventDetails || [],
                                      })
                                    }
                                    className="ui-transition inline-flex items-center gap-1 rounded-[7px] border border-[#D4A017]/55 bg-[#FEF5D6] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#5E3E04] hover:bg-[#F4D160] cursor-pointer"
                                  >
                                    <Ticket className="h-3.5 w-3.5" />
                                    <span>Pass</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => requestDeleteRegistration(reg)}
                                    aria-label={`Remove ${reg.fullName}`}
                                    title="Remove registration"
                                    className="ui-transition flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] text-[#7A5A46] hover:border-[#7A1620] hover:bg-[#FCEEEF] hover:text-[#7A1620] cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {editingEvent && (
          <EditEventModal
            event={editingEvent}
            onClose={() => setEditingEvent(null)}
            onSave={handleEventSaved}
            onDeleteRequest={(ev) => {
              const live = events.find((item) => item.id === ev.id) || ev;
              requestDeleteEvent(live);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewingPass && (
          <DelegatePassModal data={viewingPass} onClose={() => setViewingPass(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmState && (
          <ConfirmModal
            config={confirmState}
            busy={confirmBusy}
            onCancel={() => (confirmBusy ? undefined : setConfirmState(null))}
            onConfirm={handleConfirmAction}
          />
        )}
      </AnimatePresence>

      <ToastViewport
        toasts={toasts}
        onDismiss={dismissToast}
        onDownload={(url, filename) => downloadFileFromUrl(url, filename, `toast-${filename}`)}
      />
    </div>
  );
}
