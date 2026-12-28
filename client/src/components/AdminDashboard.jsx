import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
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
  LayoutGrid,
  ExternalLink,
  LogOut,
  FileText,
  Menu,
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

const SIDEBAR_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'registrations', label: 'Registrations', icon: Users },
  { id: 'exports', label: 'Exports', icon: FileSpreadsheet },
];

const SIDEBAR_LAST_INDEX = SIDEBAR_ITEMS.length - 1;
const SIDEBAR_SNAP_TRANSITION = 'transform 180ms cubic-bezier(0.2, 0.9, 0.25, 1)';

function AdminSidebarNav({ activeTab, onSelectTab, onPreviewTab, ariaLabel }) {
  const trackRef = React.useRef(null);
  const capsuleRef = React.useRef(null);
  const rafRef = React.useRef(null);
  const clickResetTimerRef = React.useRef(null);
  const dragCleanupRef = React.useRef(null);
  const suppressClickRef = React.useRef(false);
  const dragRef = React.useRef({
    active: false,
    pointerId: null,
    startY: 0,
    rectTop: 0,
    rectHeight: 0,
    moved: false,
    lastSlot: 0,
    lastIndex: -1,
  });

  const [dragHighlightIndex, setDragHighlightIndex] = useState(null);

  const activeIndex = Math.max(
    0,
    SIDEBAR_ITEMS.findIndex((item) => item.id === activeTab)
  );
  const isDragging = dragHighlightIndex !== null;
  const highlightedIndex = isDragging ? dragHighlightIndex : activeIndex;

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (clickResetTimerRef.current) window.clearTimeout(clickResetTimerRef.current);
      dragCleanupRef.current?.();
    };
  }, []);

  // Only sync resting pill position when not dragging so React never snaps the
  // burgundy pill back to an integer row while the pointer is scrubbing.
  useLayoutEffect(() => {
    const el = capsuleRef.current;
    if (!el || (dragRef.current.active && dragRef.current.moved)) return;
    el.style.transition = SIDEBAR_SNAP_TRANSITION;
    el.style.transform = `translate3d(0, ${activeIndex * 100}%, 0) scale(1)`;
  }, [activeIndex, isDragging]);

  const applyCapsuleDrag = (slot) => {
    const el = capsuleRef.current;
    if (!el) return;
    el.style.transform = `translate3d(0, ${slot * 100}%, 0) scale(1.02)`;
  };

  const snapCapsule = (slot) => {
    const el = capsuleRef.current;
    if (!el) return;
    el.style.transition = SIDEBAR_SNAP_TRANSITION;
    el.style.transform = `translate3d(0, ${slot * 100}%, 0) scale(1)`;
  };

  const slotFromClientY = (clientY, rectTop, rectHeight) => {
    if (!rectHeight) return 0;
    const slotHeight = rectHeight / SIDEBAR_ITEMS.length;
    const raw = (clientY - rectTop) / slotHeight - 0.5;
    return Math.max(0, Math.min(SIDEBAR_LAST_INDEX, raw));
  };

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    dragCleanupRef.current?.();
    if (clickResetTimerRef.current) {
      window.clearTimeout(clickResetTimerRef.current);
      clickResetTimerRef.current = null;
    }
    suppressClickRef.current = false;
    const rect = track.getBoundingClientRect();
    const init = slotFromClientY(e.clientY, rect.top, rect.height);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      rectTop: rect.top,
      rectHeight: rect.height,
      moved: false,
      lastSlot: init,
      lastIndex: Math.round(init),
    };

    const onMove = (ev) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== ev.pointerId) return;

      const nextSlot = slotFromClientY(ev.clientY, drag.rectTop, drag.rectHeight);
      const nextIdx = Math.max(0, Math.min(SIDEBAR_LAST_INDEX, Math.round(nextSlot)));

      if (!drag.moved) {
        if (Math.abs(ev.clientY - drag.startY) < 3) return;
        if (ev.cancelable) ev.preventDefault();
        drag.moved = true;
        drag.lastSlot = nextSlot;
        drag.lastIndex = nextIdx;
        suppressClickRef.current = true;
        if (capsuleRef.current) {
          capsuleRef.current.style.transition = 'none';
        }
        applyCapsuleDrag(nextSlot);
        setDragHighlightIndex(nextIdx);
        onPreviewTab?.(SIDEBAR_ITEMS[nextIdx].id);
      } else {
        if (ev.cancelable) ev.preventDefault();
        drag.lastSlot = nextSlot;
        if (rafRef.current === null) {
          rafRef.current = window.requestAnimationFrame(() => {
            rafRef.current = null;
            if (dragRef.current.active && dragRef.current.moved) {
              applyCapsuleDrag(dragRef.current.lastSlot);
            }
          });
        }
        if (nextIdx !== drag.lastIndex) {
          drag.lastIndex = nextIdx;
          setDragHighlightIndex(nextIdx);
          onPreviewTab?.(SIDEBAR_ITEMS[nextIdx].id);
        }
      }
    };

    const finish = (ev, shouldCommit) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== ev.pointerId) return;

      dragCleanupRef.current?.();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      const wasMoved = drag.moved;
      const targetIdx = Math.max(0, Math.min(SIDEBAR_LAST_INDEX, Math.round(drag.lastSlot)));

      if (wasMoved) {
        if (clickResetTimerRef.current) window.clearTimeout(clickResetTimerRef.current);
        clickResetTimerRef.current = window.setTimeout(() => {
          clickResetTimerRef.current = null;
          suppressClickRef.current = false;
        }, 180);
      }

      dragRef.current = {
        active: false,
        pointerId: null,
        startY: 0,
        rectTop: 0,
        rectHeight: 0,
        moved: false,
        lastSlot: 0,
        lastIndex: -1,
      };

      if (wasMoved) {
        snapCapsule(shouldCommit ? targetIdx : activeIndex);
        setDragHighlightIndex(null);
        onPreviewTab?.(null);
        if (shouldCommit) {
          onSelectTab(SIDEBAR_ITEMS[targetIdx].id);
        }
      } else {
        setDragHighlightIndex(null);
      }
    };

    const onUp = (ev) => finish(ev, true);
    const onCancel = (ev) => finish(ev, false);

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    dragCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      dragCleanupRef.current = null;
    };
  };

  return (
    <nav
      ref={trackRef}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      style={{ touchAction: 'none', overscrollBehavior: 'contain', WebkitTouchCallout: 'none' }}
      className="mt-slide-track relative flex select-none flex-col"
    >
      {/* Shared sliding burgundy active pill (imperative rAF transform while dragging) */}
      <div
        ref={capsuleRef}
        aria-hidden="true"
        style={{
          height: `calc(100% / ${SIDEBAR_ITEMS.length})`,
          backfaceVisibility: 'hidden',
        }}
        className="pointer-events-none absolute inset-x-0 top-0 z-0 py-0.5 will-change-transform"
      >
        <div className="h-full w-full rounded-[10px] bg-[#7A1620] shadow-[0_4px_12px_rgba(122,22,32,0.28)]" />
      </div>

      {SIDEBAR_ITEMS.map((item, index) => {
        const Icon = item.icon;
        const highlighted = index === highlightedIndex;
        return (
          <div key={item.id} className="relative z-10 h-[44px] py-0.5">
            <button
              type="button"
              aria-current={activeTab === item.id ? 'page' : undefined}
              onClick={(e) => {
                if (suppressClickRef.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  suppressClickRef.current = false;
                  return;
                }
                onPreviewTab?.(null);
                onSelectTab(item.id);
              }}
              className={`no-depth flex h-full w-full items-center gap-2.5 rounded-[10px] px-3 text-[13.5px] font-semibold outline-none transition-colors duration-75 focus-visible:ring-2 focus-visible:ring-[#7A1620]/40 cursor-pointer ${
                highlighted
                  ? 'text-[#FFFFFF]'
                  : 'text-[#3E3845] hover:bg-[#F3F1F8]/70 hover:text-[#1E1B26]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          </div>
        );
      })}
    </nav>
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

  const [activeTab, setActiveTab] = useState('dashboard');
  const [previewTab, setPreviewTab] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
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
    setActiveTab('registrations');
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
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F6F5FA] p-4">
        <div className="w-full max-w-sm overflow-hidden rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] shadow-[0_12px_36px_rgba(24,18,38,0.08)]">
          <div className="h-1 w-full bg-[#7A1620]" />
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
              <h1 className="mt-3 text-[22px] font-bold leading-tight text-[#1E1B26]">
                Admin Sign In
              </h1>
              <p className="mt-0.5 text-[13px] text-[#6B6678]">Midas Touch · Event panel</p>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 flex items-center gap-2 rounded-[8px] border border-[#F0C6CA] bg-[#FEF2F3] p-3 text-[13px] font-medium text-[#A61B29]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-passcode"
                  className="mb-1.5 block text-[13px] font-semibold text-[#312D3C]"
                >
                  Passcode
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C8798]" />
                  <input
                    id="admin-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter passcode"
                    className="ui-transition w-full rounded-[8px] border border-[#DDD9E6] bg-[#FAF9FC] py-2.5 pl-9 pr-10 text-[14.5px] text-[#1E1B26] placeholder-[#948FA0] outline-none focus:border-[#7A1620] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#7A1620]/15"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    className="no-depth absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B6678] hover:text-[#7A1620] cursor-pointer"
                  >
                    {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={signingIn}
                className="no-depth ui-transition inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-[#7A1620] text-[14.5px] font-semibold text-[#FFFFFF] hover:bg-[#921B27] disabled:opacity-60 cursor-pointer"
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
                className="no-depth ui-transition inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6B6678] hover:text-[#7A1620] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to website</span>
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
  const remainingSeats = Math.max(0, totalCapacity - seatsFilled);
  const openEventsCount = events.filter((e) => (Number(e.registeredCount) || 0) < (Number(e.maxSeats) || 50)).length;
  const fillPct = Math.min(100, stats?.overallFillPercentage ?? 0);
  const topEvent = stats?.topEvent || null;
  const hasFilters = selectedEventFilter !== 'all' || searchQuery.trim().length > 0;

  const displayedTab = previewTab || activeTab;

  const pageHeading =
    displayedTab === 'events'
      ? {
          title: 'Events Management',
          sub: `${events.length} event${events.length === 1 ? '' : 's'} configured · Add, edit, or export individual event sheets`,
        }
      : displayedTab === 'registrations'
      ? {
          title: 'Registrations',
          sub: activeFilterEvent
            ? `${sortedRegistrations.length} student${sortedRegistrations.length === 1 ? '' : 's'} registered for ${activeFilterEvent.name}`
            : `${totalCount} registrations across ${events.length} events, latest first`,
        }
      : displayedTab === 'exports'
      ? {
          title: 'Export Center',
          sub: 'Download live CSV and Excel reports for the whole conclave or any single event',
        }
      : {
          title: activeFilterEvent ? `${activeFilterEvent.name} Dashboard` : 'Midas Touch Dashboard',
          sub: activeFilterEvent
            ? `${sortedRegistrations.length} registration${sortedRegistrations.length === 1 ? '' : 's'} for ${activeFilterEvent.name}`
            : `${totalCount} registrations across ${events.length} events, latest first`,
        };

  const renderToolbar = () => (
    <div className="mb-4 flex flex-col gap-2.5 rounded-[12px] border border-[#E6E3EE] bg-[#FFFFFF] p-2.5 shadow-[0_1px_3px_rgba(20,16,32,0.03)] sm:flex-row sm:items-center">
      <div className="relative flex flex-1 items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#8C8798]" />
        <input
          type="text"
          placeholder="Search pass ID, name, mobile, email, college..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="ui-transition w-full rounded-[8px] border border-[#E6E3EE] bg-[#FAF9FC] py-2 pl-9 pr-8 text-[13.5px] text-[#1E1B26] placeholder-[#948FA0] outline-none focus:border-[#7A1620] focus:bg-[#FFFFFF]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="no-depth absolute right-2.5 text-[#8C8798] hover:text-[#7A1620] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <select
        value={selectedEventFilter}
        onChange={(e) => setSelectedEventFilter(e.target.value)}
        aria-label="Filter by event"
        className="ui-transition h-[38px] rounded-[8px] border border-[#E6E3EE] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#2A2635] outline-none focus:border-[#7A1620] cursor-pointer sm:w-[190px]"
      >
        <option value="all">All events</option>
        {events.map((ev) => (
          <option key={ev.id} value={ev.id}>
            {ev.name}
          </option>
        ))}
      </select>

      <select
        value={sortOption}
        onChange={(e) => setSortOption(e.target.value)}
        aria-label="Sort registrations"
        className="ui-transition h-[38px] rounded-[8px] border border-[#E6E3EE] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#2A2635] outline-none focus:border-[#7A1620] cursor-pointer sm:w-[155px]"
      >
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="name">Name (A–Z)</option>
        <option value="college">College / Dept</option>
        <option value="ticketId">Pass ID</option>
      </select>
    </div>
  );

  const renderParticipantsTable = () => (
    <>
      {sortedRegistrations.length === 0 ? (
        <div className="rounded-[12px] border border-[#E6E3EE] bg-[#FFFFFF] px-4 py-12 text-center shadow-[0_1px_3px_rgba(20,16,32,0.03)]">
          <Users className="mx-auto mb-2.5 h-7 w-7 text-[#7A1620]/50" />
          <p className="text-[15px] font-semibold text-[#1E1B26]">
            {hasFilters ? 'No matches found' : 'No registrations yet'}
          </p>
          <p className="mt-1 text-[13px] text-[#6B6678]">
            {hasFilters
              ? 'Try clearing your search or selecting all events.'
              : 'Registrations will appear here as soon as students sign up.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedEventFilter('all');
                setSearchQuery('');
              }}
              className="no-depth mt-4 rounded-[8px] border border-[#E6E3EE] bg-[#FAF9FC] px-4 py-2 text-[13px] font-semibold text-[#312D3C] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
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
                className="rounded-[12px] border border-[#E6E3EE] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(20,16,32,0.03)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[12px] font-bold text-[#7A1620]">
                      {reg.ticketId}
                    </span>
                    <h3 className="truncate text-[15.5px] font-bold text-[#1E1B26]">
                      {reg.fullName}
                    </h3>
                  </div>
                  <span className="shrink-0 text-[12px] text-[#6B6678]">
                    {reg.registeredAt
                      ? new Date(reg.registeredAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                        })
                      : '—'}
                  </span>
                </div>

                <div className="mt-2 space-y-0.5 text-[12.5px] text-[#555062]">
                  <p className="break-all">{reg.email}</p>
                  {reg.phone && <p>{reg.phone}</p>}
                  <p className="text-[#312D3C]">
                    {reg.college || reg.department || '—'}
                    {reg.yearOrRole ? ` · ${reg.yearOrRole}` : ''}
                  </p>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {reg.eventDetails?.length > 0 ? (
                    reg.eventDetails.map((ev) => (
                      <span
                        key={ev.id}
                        className="rounded-full border border-[#F0D5D8] bg-[#FDF3F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#7A1620]"
                      >
                        {ev.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-[12px] italic text-[#8C8798]">No active event</span>
                  )}
                  {reg.teamName && (
                    <span className="rounded-full border border-[#E6E3EE] bg-[#F6F5FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#312D3C]">
                      Team: {reg.teamName}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#F0EEF5] pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setViewingPass({
                        registration: reg,
                        registeredEvents: reg.eventDetails || [],
                      })
                    }
                    className="no-depth ui-transition inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[8px] border border-[#D4E9DC] bg-[#F0FAF4] text-[12.5px] font-semibold text-[#15803D] hover:bg-[#DCF3E5] cursor-pointer"
                  >
                    <Ticket className="h-3.5 w-3.5" />
                    <span>Pass</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDeleteRegistration(reg)}
                    className="no-depth ui-transition inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[8px] border border-[#F0C6CA] bg-[#FFFFFF] text-[12.5px] font-semibold text-[#B4232E] hover:bg-[#FEF2F3] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Crisp Desktop Table matching reference screenshot */}
          <div className="hidden overflow-hidden rounded-[12px] border border-[#E6E3EE] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(20,16,32,0.03)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="border-b border-[#E6E3EE] bg-[#F9F8FC] text-[12px] font-semibold text-[#555062]">
                  <tr>
                    <th className="px-4 py-3">Pass ID</th>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">College</th>
                    <th className="px-4 py-3">Team members</th>
                    <th className="px-4 py-3">Events</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEF5]">
                  {sortedRegistrations.map((reg) => (
                    <tr key={reg.id} className="transition-colors hover:bg-[#FAF9FC]">
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[13px] font-bold text-[#1E1B26]">
                        {reg.ticketId}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1E1B26]">{reg.fullName}</div>
                        <div className="text-[12px] text-[#6B6678]">
                          {reg.phone || '—'} · {reg.email}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="max-w-[230px] truncate font-medium text-[#1E1B26]">
                          {reg.college || reg.department || '—'}
                        </div>
                        <div className="text-[12px] text-[#6B6678]">
                          {reg.department || '—'}
                          {reg.yearOrRole ? ` · ${reg.yearOrRole}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[12.5px] text-[#555062]">
                        {reg.teamName || (reg.teamMembers?.length > 0 ? reg.teamMembers.join(', ') : '-')}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex max-w-[220px] flex-wrap gap-1">
                          {reg.eventDetails?.length > 0 ? (
                            reg.eventDetails.map((ev) => (
                              <span
                                key={ev.id}
                                className="rounded-full border border-[#D4E9DC] bg-[#F0FAF4] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#15803D]"
                              >
                                {ev.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[12px] italic text-[#8C8798]">—</span>
                          )}
                        </div>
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
                            className="no-depth ui-transition inline-flex items-center gap-1 rounded-[7px] border border-[#E6E3EE] bg-[#FFFFFF] px-2.5 py-1.5 text-[12px] font-semibold text-[#312D3C] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                          >
                            <Ticket className="h-3.5 w-3.5" />
                            <span>Pass</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteRegistration(reg)}
                            aria-label={`Remove ${reg.fullName}`}
                            title="Remove registration"
                            className="no-depth ui-transition flex h-7 w-7 items-center justify-center rounded-[7px] border border-[#E6E3EE] bg-[#FFFFFF] text-[#6B6678] hover:border-[#F0C6CA] hover:bg-[#FEF2F3] hover:text-[#B4232E] cursor-pointer"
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
    </>
  );

  const renderEventsGrid = () => (
    <>
      {events.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[#D8D3E4] bg-[#FFFFFF] p-10 text-center">
          <Calendar className="mx-auto mb-2.5 h-7 w-7 text-[#7A1620]/60" />
          <h3 className="text-[18px] font-bold text-[#1E1B26]">No events yet</h3>
          <p className="mt-1 text-[13.5px] text-[#6B6678]">
            Add your first event so students can start registering.
          </p>
          <button
            type="button"
            onClick={handleOpenCreateEvent}
            className="no-depth mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[#7A1620] px-5 py-2 text-[13.5px] font-semibold text-[#FFFFFF] hover:bg-[#921B27] cursor-pointer"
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
                className="flex flex-col justify-between rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] p-5 shadow-[0_1px_3px_rgba(20,16,32,0.03)] transition-colors hover:border-[#C9A24A]"
              >
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold uppercase tracking-wide text-[#6B6678]">
                      #{numLabel} · {ev.category}
                    </span>
                    <StatusBadge status={status} />
                  </div>

                  <h3 className="text-[18px] font-bold leading-snug text-[#1E1B26]">
                    {ev.name}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#555062]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#7A1620]" />
                      <span>{ev.date}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#7A1620]" />
                      <span className="max-w-[170px] truncate">{ev.venue}</span>
                    </span>
                    <span className="text-[#6B6678]">{formatTeamTypeLabel(ev.teamType)}</span>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-[12.5px]">
                      <span className="font-semibold text-[#1E1B26]">
                        {count} / {max} seats
                      </span>
                      <span className="text-[#6B6678]">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAF5]">
                      <div
                        className={`h-full w-full origin-left rounded-full will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          status === 'Full'
                            ? 'bg-[#B4232E]'
                            : status === 'Filling fast'
                            ? 'bg-[#D97706]'
                            : 'bg-[#7A1620]'
                        }`}
                        style={{ transform: `scaleX(${Math.max(0, Math.min(100, pct)) / 100})` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2 border-t border-[#F0EEF5] pt-3.5">
                  <button
                    type="button"
                    onClick={() => handleViewEventParticipants(ev.id)}
                    className="no-depth ui-transition inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#E6E3EE] bg-[#FAF9FC] px-3 text-[13px] font-semibold text-[#312D3C] hover:border-[#7A1620] hover:bg-[#FDF3F4] hover:text-[#7A1620] cursor-pointer"
                  >
                    <Users className="h-4 w-4" />
                    <span>View participants ({count})</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingEvent(ev)}
                      className="no-depth ui-transition inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-[7px] border border-[#E6E3EE] bg-[#FFFFFF] px-2 text-[12px] font-semibold text-[#312D3C] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      <span>Edit</span>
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
                      className="no-depth ui-transition inline-flex min-h-[34px] items-center justify-center gap-1 rounded-[7px] border border-[#E6E3EE] bg-[#FFFFFF] px-2.5 text-[12px] font-semibold text-[#7A1620] hover:border-[#7A1620] hover:bg-[#FDF3F4] disabled:opacity-60 cursor-pointer"
                    >
                      {csvLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
                      <span>CSV</span>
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
                      className="no-depth ui-transition inline-flex min-h-[34px] items-center justify-center gap-1 rounded-[7px] border border-[#CBE6D4] bg-[#FFFFFF] px-2.5 text-[12px] font-semibold text-[#15803D] hover:bg-[#F0FAF4] disabled:opacity-60 cursor-pointer"
                    >
                      {xlsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileSpreadsheet className="h-3.5 w-3.5" />}
                      <span>Excel</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => requestDeleteEvent(ev)}
                      aria-label={`Delete ${ev.name}`}
                      className="no-depth ui-transition flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[7px] border border-[#E6E3EE] bg-[#FFFFFF] text-[#6B6678] hover:border-[#F0C6CA] hover:bg-[#FEF2F3] hover:text-[#B4232E] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {sheet?.columnLabels?.length > 0 && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setExpandedSheetId(isExpanded ? null : ev.id)}
                        className="no-depth flex w-full items-center justify-between text-[11.5px] font-medium text-[#6B6678] hover:text-[#7A1620] cursor-pointer"
                      >
                        <span>Sheet columns ({sheet.columnLabels.length})</span>
                        {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                      {isExpanded && (
                        <div className="mt-2 rounded-[8px] border border-[#EFEAF5] bg-[#FAF9FC] p-2.5 text-[11px]">
                          <div className="flex flex-wrap gap-1">
                            {sheet.columnLabels.map((lbl) => (
                              <span
                                key={lbl}
                                className="rounded border border-[#E6E3EE] bg-[#FFFFFF] px-1.5 py-0.5 text-[#312D3C]"
                              >
                                {lbl}
                              </span>
                            ))}
                          </div>
                          <div className="mt-1.5 text-[#6B6678]">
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
    </>
  );

  const renderSidebarBody = (onNavDone) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand */}
        <div className="mb-6 flex items-center gap-2.5 px-1">
          <img
            src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.webp`}
            alt="Midas Touch"
            width={38}
            height={38}
            decoding="async"
            className="h-9.5 w-9.5 shrink-0 rounded-full object-contain"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[15px] font-bold text-[#1E1B26]">Midas Touch</p>
            <p className="truncate text-[12px] text-[#6B6678]">Event panel</p>
          </div>
        </div>

        {/* Navigation Pills (drag/slide to scrub with live right-side preview) */}
        <AdminSidebarNav
          activeTab={activeTab}
          ariaLabel={onNavDone ? 'Admin mobile navigation' : 'Admin sidebar navigation'}
          onPreviewTab={setPreviewTab}
          onSelectTab={(id) => {
            setActiveTab(id);
            if (onNavDone) onNavDone();
          }}
        />
      </div>

      {/* Bottom Actions */}
      <div className="space-y-2 border-t border-[#F0EEF5] pt-4">
        <button
          type="button"
          onClick={() => {
            if (onNavDone) onNavDone();
            onBackToSite();
          }}
          className="no-depth ui-transition flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-[#DFDCE8] bg-[#FFFFFF] text-[13px] font-semibold text-[#7A1620] hover:bg-[#FAF9FC] cursor-pointer"
        >
          <ExternalLink className="h-4 w-4" />
          <span>View website</span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="no-depth ui-transition flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-[#F0C6CA] bg-[#FEF6F6] text-[13px] font-semibold text-[#B4232E] hover:bg-[#FCEBEC] cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] bg-[#F6F5FA] text-[#1E1B26]">
      {/* Desktop Left Fixed Sidebar */}
      <aside className="sticky top-0 hidden h-[100dvh] w-[240px] shrink-0 border-r border-[#E6E3EE] bg-[#FFFFFF] lg:block">
        {renderSidebarBody(null)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-[#1E1B26]/30"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.18, ease: [0.2, 0.9, 0.25, 1] }}
              className="relative z-10 h-full w-[256px] max-w-[82vw] border-r border-[#E6E3EE] bg-[#FFFFFF] shadow-xl will-change-transform"
            >
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setMobileSidebarOpen(false)}
                className="no-depth absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-[8px] text-[#6B6678] hover:bg-[#F3F1F8] hover:text-[#1E1B26] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebarBody(() => {
                window.setTimeout(() => setMobileSidebarOpen(false), 160);
              })}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-7 sm:py-6">
        {/* Top Workspace Header */}
        <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="no-depth mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#E6E3EE] bg-[#FFFFFF] text-[#312D3C] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[22px] font-bold leading-tight text-[#1E1B26] sm:text-[24px]">
                {pageHeading.title}
              </h1>
              <p className="mt-0.5 text-[13px] text-[#6B6678]">{pageHeading.sub}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={triggerRefresh}
              disabled={loading}
              aria-label="Refresh"
              title="Refresh"
              className="no-depth ui-transition flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#E6E3EE] bg-[#FFFFFF] text-[#7A1620] hover:border-[#7A1620] hover:bg-[#FDF3F4] cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              disabled={downloadingKey === 'global-csv'}
              onClick={() =>
                downloadFileFromUrl(
                  buildFilteredExportUrl('/api/export'),
                  'Midas-Touch-Registrations.csv',
                  'global-csv'
                )
              }
              className="no-depth ui-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#E6E3EE] bg-[#FFFFFF] px-3 text-[13px] font-semibold text-[#7A1620] hover:border-[#7A1620] hover:bg-[#FDF3F4] disabled:opacity-60 cursor-pointer"
            >
              {downloadingKey === 'global-csv' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
              <span>CSV</span>
            </button>

            <button
              type="button"
              disabled={downloadingKey === 'global-excel'}
              onClick={() =>
                downloadFileFromUrl(
                  buildFilteredExportUrl('/api/export/excel'),
                  'Midas-Touch-Report.xls',
                  'global-excel'
                )
              }
              className="no-depth ui-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#CBE6D4] bg-[#FFFFFF] px-3 text-[13px] font-semibold text-[#15803D] hover:bg-[#F0FAF4] disabled:opacity-60 cursor-pointer"
            >
              {downloadingKey === 'global-excel' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-3.5 w-3.5" />
              )}
              <span>Excel</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreateEvent}
              className="no-depth ui-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#7A1620] px-3.5 text-[13px] font-semibold text-[#FFFFFF] hover:bg-[#921B27] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Event</span>
            </button>
          </div>
        </header>

        {/* 5-Card KPI Stat Row */}
        <section className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <div className="rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(20,16,32,0.03)]">
            <div className="text-[26px] font-bold leading-none text-[#7A1620]">{totalCount}</div>
            <div className="mt-2 text-[12.5px] font-medium text-[#555062]">Total registered</div>
          </div>

          <div className="rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(20,16,32,0.03)]">
            <div className="text-[26px] font-bold leading-none text-[#2B4C8C]">{uniqueCount}</div>
            <div className="mt-2 text-[12.5px] font-medium text-[#555062]">Unique participants</div>
          </div>

          <div className="rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(20,16,32,0.03)]">
            <div className="text-[26px] font-bold leading-none text-[#15803D]">{openEventsCount}</div>
            <div className="mt-2 text-[12.5px] font-medium text-[#555062]">Open events</div>
          </div>

          <div className="rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(20,16,32,0.03)]">
            <div className="text-[26px] font-bold leading-none text-[#B45309]">
              {seatsFilled}
              <span className="ml-1 text-[13px] font-medium text-[#8C8798]">/ {totalCapacity}</span>
            </div>
            <div className="mt-2 text-[12.5px] font-medium text-[#555062]">Seats filled ({fillPct}%)</div>
          </div>

          <div className="col-span-2 rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(20,16,32,0.03)] sm:col-span-1">
            <div className="text-[26px] font-bold leading-none text-[#5B21B6]">{remainingSeats}</div>
            <div className="mt-2 text-[12.5px] font-medium text-[#555062]">Seats remaining</div>
          </div>
        </section>

        {/* Active View (switches live while sliding sidebar nav) */}
        <AnimatePresence mode="wait">
          {displayedTab === 'dashboard' && (
            <motion.section
              key="tab-dashboard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {/* Framed Event Overview Panel (matching reference screenshot's mid card) */}
              <div className="mb-5 rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(20,16,32,0.03)] sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4.5 w-4.5 text-[#7A1620]" />
                    <h2 className="text-[14.5px] font-bold text-[#1E1B26]">
                      {activeFilterEvent ? activeFilterEvent.name : 'Event spotlight'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('events')}
                    className="no-depth text-[12.5px] font-semibold text-[#7A1620] hover:underline cursor-pointer"
                  >
                    Manage all events ({events.length}) →
                  </button>
                </div>

                <div className="flex flex-col gap-3 rounded-[10px] border border-[#ECE9F3] bg-[#FAF9FC] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                    <span className="text-[13px] font-semibold text-[#1E1B26]">Select event:</span>
                    <select
                      value={selectedEventFilter}
                      onChange={(e) => setSelectedEventFilter(e.target.value)}
                      aria-label="Spotlight event"
                      className="ui-transition h-[36px] rounded-[8px] border border-[#DDD9E6] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#1E1B26] outline-none focus:border-[#7A1620] cursor-pointer"
                    >
                      <option value="all">All events (overall summary)</option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.name} ({Number(ev.registeredCount) || 0}/{Number(ev.maxSeats) || 50})
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="text-[12.5px] text-[#6B6678]">
                    {activeFilterEvent
                      ? `${Number(activeFilterEvent.registeredCount) || 0} / ${Number(activeFilterEvent.maxSeats) || 50} seats · ${activeFilterEvent.venue}`
                      : topEvent
                      ? `Most popular: ${topEvent.name} (${topEvent.registeredCount} registered)`
                      : 'No registrations yet'}
                  </p>
                </div>

                {activeFilterEvent && (
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingEvent(activeFilterEvent)}
                      className="no-depth ui-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#E6E3EE] bg-[#FFFFFF] px-3 text-[12.5px] font-semibold text-[#312D3C] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      <span>Edit event</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadFileFromUrl(
                          `/api/events/${encodeURIComponent(activeFilterEvent.id)}/export/excel`,
                          sheetMap[activeFilterEvent.id]?.excelFilename || 'event-report.xls',
                          `ev-xls-${activeFilterEvent.id}`
                        )
                      }
                      className="no-depth ui-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#7A1620] px-3.5 text-[12.5px] font-semibold text-[#FFFFFF] hover:bg-[#921B27] cursor-pointer"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>Download event Excel</span>
                    </button>
                  </div>
                )}
              </div>

              {renderToolbar()}
              {renderParticipantsTable()}
            </motion.section>
          )}

          {displayedTab === 'events' && (
            <motion.section
              key="tab-events"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {renderEventsGrid()}
            </motion.section>
          )}

          {displayedTab === 'registrations' && (
            <motion.section
              key="tab-registrations"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {renderToolbar()}
              {renderParticipantsTable()}
            </motion.section>
          )}

          {displayedTab === 'exports' && (
            <motion.section
              key="tab-exports"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              <div className="rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] p-5 shadow-[0_1px_3px_rgba(20,16,32,0.03)]">
                <h2 className="text-[15.5px] font-bold text-[#1E1B26]">Master Reports</h2>
                <p className="mt-1 text-[13px] text-[#6B6678]">
                  Download all {totalCount} registrations across every event in one file.
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      downloadFileFromUrl('/api/export/excel', 'Midas-Touch-Master-Report.xls', 'exp-master-xls')
                    }
                    className="no-depth ui-transition inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#7A1620] px-4 text-[13.5px] font-semibold text-[#FFFFFF] hover:bg-[#921B27] cursor-pointer"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>Download Master Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFileFromUrl('/api/export', 'Midas-Touch-Master-Report.csv', 'exp-master-csv')
                    }
                    className="no-depth ui-transition inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#E6E3EE] bg-[#FFFFFF] px-4 text-[13.5px] font-semibold text-[#312D3C] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Master CSV</span>
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-[14px] border border-[#E6E3EE] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(20,16,32,0.03)]">
                <div className="border-b border-[#E6E3EE] bg-[#F9F8FC] px-4 py-3 text-[13px] font-bold text-[#1E1B26]">
                  Per-event export sheets ({events.length})
                </div>
                <div className="divide-y divide-[#F0EEF5]">
                  {events.map((ev) => {
                    const sheet = sheetMap[ev.id] || ev.exportSheet;
                    const numLabel = String(Number(ev.eventNumber) || 1).padStart(2, '0');
                    return (
                      <div key={ev.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="text-[14px] font-semibold text-[#1E1B26]">
                            #{numLabel} · {ev.name}
                          </div>
                          <div className="text-[12px] text-[#6B6678]">
                            {Number(ev.registeredCount) || 0} registered · Updated {formatSyncTime(sheet?.updatedAt)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              downloadFileFromUrl(
                                `/api/events/${encodeURIComponent(ev.id)}/export/csv`,
                                sheet?.csvFilename || `event-${numLabel}.csv`,
                                `exp-csv-${ev.id}`
                              )
                            }
                            className="no-depth ui-transition inline-flex h-8.5 items-center gap-1.5 rounded-[7px] border border-[#E6E3EE] bg-[#FFFFFF] px-3 text-[12px] font-semibold text-[#7A1620] hover:bg-[#FDF3F4] cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>CSV</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadFileFromUrl(
                                `/api/events/${encodeURIComponent(ev.id)}/export/excel`,
                                sheet?.excelFilename || `event-${numLabel}.xls`,
                                `exp-xls-${ev.id}`
                              )
                            }
                            className="no-depth ui-transition inline-flex h-8.5 items-center gap-1.5 rounded-[7px] border border-[#CBE6D4] bg-[#FFFFFF] px-3 text-[12px] font-semibold text-[#15803D] hover:bg-[#F0FAF4] cursor-pointer"
                          >
                            <FileSpreadsheet className="h-3.5 w-3.5" />
                            <span>Excel</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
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
