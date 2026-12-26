import React, { useState, useMemo } from 'react';
import {
  X,
  Save,
  Loader2,
  AlertCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Trash2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { deriveEventSheetSchema } from '../utils/eventSheetSchema';

const GROUP_BADGE_STYLES = {
  delegate: 'border-[#7A1620]/30 bg-[#FCEEEF] text-[#7A1620]',
  team: 'border-[#6B442A]/30 bg-[#F4ECE3] text-[#4E2F1B]',
  custom: 'border-[#D4A017]/55 bg-[#FEF5D6] text-[#6B4A06]',
  organizer: 'border-[#D4BEA0] bg-[#FFFFFF] text-[#5C3D2E]',
};

export default function EditEventModal({ event, onClose, onSave, onDeleteRequest }) {
  const isEditing = Boolean(event?.id);

  const [formData, setFormData] = useState({
    name: event?.name || '',
    tagline: event?.tagline || '',
    category: event?.category || '',
    description: event?.description || '',
    date: event?.date || '',
    time: event?.time || '',
    venue: event?.venue || '',
    teamType: event?.teamType || '',
    maxSeats: event?.maxSeats || 50,
    prizePool: event?.prizePool || '',
    rulesText: (event?.rules || []).join('\n'),
    coordinatorName: event?.coordinatorName || '',
    coordinatorContact: event?.coordinatorContact || '',
  });

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const rulesPreview = useMemo(
    () =>
      formData.rulesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
    [formData.rulesText]
  );

  const liveSchema = useMemo(
    () =>
      deriveEventSheetSchema(
        {
          eventNumber: event?.eventNumber || 1,
          name: formData.name || `Event ${event?.eventNumber || 1}`,
          category: formData.category,
          tagline: formData.tagline,
          description: formData.description,
          teamType: formData.teamType,
          rules: rulesPreview,
        },
        { includeCollege: false }
      ),
    [
      event?.eventNumber,
      formData.name,
      formData.category,
      formData.tagline,
      formData.description,
      formData.teamType,
      rulesPreview,
    ]
  );

  if (!event) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Please enter an event name.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: formData.name.trim(),
        tagline: formData.tagline.trim(),
        category: formData.category.trim() || 'General',
        description: formData.description.trim(),
        date: formData.date.trim() || 'March 2027',
        time: formData.time.trim() || '10:00 AM',
        venue: formData.venue.trim() || 'KASC Campus, Coimbatore',
        teamType: formData.teamType.trim() || 'Individual',
        maxSeats: Math.min(5000, Math.max(1, Math.round(Number(formData.maxSeats) || 50))),
        prizePool: formData.prizePool.trim() || 'Trophies + Merit Certificates',
        rules: rulesPreview,
        coordinatorName: formData.coordinatorName.trim(),
        coordinatorContact: formData.coordinatorContact.trim(),
      };

      const endpoint = isEditing ? `/api/events/${event.id}` : '/api/events';
      const method = isEditing ? 'PUT' : 'POST';
      const token = sessionStorage.getItem('midas_admin_token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(endpoint, {
        method,
        headers,
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not save event.');
      }

      onSave(data.event, data.exportSheet, !isEditing, data.message);
    } catch (err) {
      console.error('Error saving event:', err);
      setError(err.message || 'Could not save event.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-3 py-2.5 text-[15px] text-[#2E1C11] placeholder-[#9B7E68] outline-none focus:border-[#7A1620] focus:ring-2 focus:ring-[#D4A017]/25 sm:py-2 sm:text-[14px]';

  const labelClass = 'mb-1 block text-[13px] font-semibold text-[#4A2F1D]';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#2E1C11]/60"
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        initial={{ opacity: 0, scale: 0.97, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 16 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[16px] border border-[#DFCCB2] bg-[#FFFFFF] text-[#2E1C11] shadow-[0_24px_60px_rgba(46,28,17,0.3)] sm:max-h-[90vh] sm:rounded-[14px]"
      >
        {/* Header */}
        <div className="relative shrink-0 border-b border-[#EFE3CE] bg-[#FAF6EF] px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ui-transition absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] text-[#5C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="pr-10">
            <h2
              id="event-modal-title"
              className="font-royal-serif text-[24px] font-bold leading-tight text-[#7A1620]"
            >
              {isEditing ? 'Edit event' : 'Add event'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6B4A35]">
              Updates the website and Excel/CSV files automatically.
            </p>
          </div>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              role="alert"
              className="mx-5 mt-3 flex shrink-0 items-center gap-2 rounded-[8px] border border-[#7A1620]/30 bg-[#FCEEEF] px-3 py-2 text-[13px] font-medium text-[#7A1620] sm:mx-6"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Essential Details */}
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-name" className={labelClass}>
                    Event name <span className="text-[#9E1420]">*</span>
                  </label>
                  <input
                    id="ev-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Curtain Call"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="ev-category" className={labelClass}>
                    Category <span className="text-[#9E1420]">*</span>
                  </label>
                  <input
                    id="ev-category"
                    type="text"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    placeholder="e.g. Drama, Quiz, Debate"
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-date" className={labelClass}>Date</label>
                  <input
                    id="ev-date"
                    type="text"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    placeholder="e.g. March 2027"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ev-time" className={labelClass}>Time</label>
                  <input
                    id="ev-time"
                    type="text"
                    name="time"
                    value={formData.time}
                    onChange={handleChange}
                    placeholder="e.g. 10:00 AM"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-venue" className={labelClass}>Venue</label>
                  <input
                    id="ev-venue"
                    type="text"
                    name="venue"
                    value={formData.venue}
                    onChange={handleChange}
                    placeholder="e.g. Main Auditorium"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ev-maxSeats" className={labelClass}>Max seats</label>
                  <input
                    id="ev-maxSeats"
                    type="number"
                    name="maxSeats"
                    value={formData.maxSeats}
                    onChange={handleChange}
                    min="1"
                    max="5000"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-teamType" className={labelClass}>Team size</label>
                  <input
                    id="ev-teamType"
                    type="text"
                    name="teamType"
                    value={formData.teamType}
                    onChange={handleChange}
                    placeholder="Individual / Duo / Team of 4"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ev-prizePool" className={labelClass}>Prizes / awards</label>
                  <input
                    id="ev-prizePool"
                    type="text"
                    name="prizePool"
                    value={formData.prizePool}
                    onChange={handleChange}
                    placeholder="Trophies + Certificates"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Optional Details */}
            <div className="space-y-3.5 border-t border-[#EFE3CE] pt-4">
              <p className="text-[12px] font-bold uppercase tracking-wider text-[#7A5A46]">
                Optional details
              </p>

              <div>
                <label htmlFor="ev-tagline" className={labelClass}>Short tagline</label>
                <input
                  id="ev-tagline"
                  type="text"
                  name="tagline"
                  value={formData.tagline}
                  onChange={handleChange}
                  placeholder="One-line summary shown on the event card"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="ev-description" className={labelClass}>Description</label>
                <textarea
                  id="ev-description"
                  name="description"
                  rows="3"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Briefly explain what participants will do"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="ev-rules" className={labelClass}>
                  Rules <span className="font-normal text-[#7A5A46]">(one per line)</span>
                </label>
                <textarea
                  id="ev-rules"
                  name="rulesText"
                  rows="3"
                  value={formData.rulesText}
                  onChange={handleChange}
                  placeholder="Bring your college ID card."
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ev-coordName" className={labelClass}>Coordinator name</label>
                  <input
                    id="ev-coordName"
                    type="text"
                    name="coordinatorName"
                    value={formData.coordinatorName}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="ev-coordContact" className={labelClass}>Coordinator phone</label>
                  <input
                    id="ev-coordContact"
                    type="text"
                    name="coordinatorContact"
                    value={formData.coordinatorContact}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Collapsed Advanced Spreadsheet Preview */}
            <div className="rounded-[10px] border border-[#E8DAC5] bg-[#FAF6EF]">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="no-depth ui-transition flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-[13px] font-semibold text-[#5C3D2E] hover:text-[#7A1620] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C9971C]" />
                  <span>Excel/CSV columns ({liveSchema.columns.length} automatic)</span>
                </span>
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4 shrink-0" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0" />
                )}
              </button>

              <AnimatePresence initial={false}>
                {showAdvanced && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 border-t border-[#E8DAC5] px-4 py-3.5 text-[12px] text-[#5C3D2E]">
                      <p>
                        Columns are picked automatically from your event details. To add custom ones, write{' '}
                        <code className="rounded border border-[#D4A017]/55 bg-[#FEF5D6] px-1.5 py-0.5 text-[11px] font-semibold text-[#6B4A06]">
                          Collect: Field 1, Field 2
                        </code>{' '}
                        in the description.
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {liveSchema.columns.map((col) => (
                          <span
                            key={col.label}
                            title={col.source || col.group}
                            className={`rounded-[5px] border px-2 py-0.5 text-[11px] font-medium ${
                              GROUP_BADGE_STYLES[col.group] || GROUP_BADGE_STYLES.delegate
                            }`}
                          >
                            {col.label}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2 text-[11px] text-[#7A5A46]">
                        <span className="font-mono">{liveSchema.excelFilename}</span>
                        <span>·</span>
                        <span className="font-mono">{liveSchema.csvFilename}</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex shrink-0 flex-col-reverse items-stretch justify-between gap-2.5 border-t border-[#EFE3CE] bg-[#FAF6EF] px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:px-6 sm:py-3.5">
            <div>
              {isEditing && onDeleteRequest && (
                <button
                  type="button"
                  onClick={() => onDeleteRequest(event)}
                  className="ui-transition inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[8px] px-3 py-2 text-[13px] font-semibold text-[#7A1620] hover:bg-[#FCEEEF] sm:min-h-0 sm:w-auto cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete event</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 items-center gap-2.5 sm:flex">
              <button
                type="button"
                onClick={onClose}
                className="ui-transition min-h-[42px] rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#5C3D2E] hover:border-[#5C3D2E] hover:text-[#2E1C11] sm:min-h-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="ui-transition inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] bg-[#7A1620] px-5 py-2 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] disabled:opacity-60 sm:min-h-0 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>{isEditing ? 'Save changes' : 'Add event'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
