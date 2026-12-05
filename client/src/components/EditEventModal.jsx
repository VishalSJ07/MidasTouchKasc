import React, { useState } from 'react';
import { X, Save, Loader2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function EditEventModal({ event, onClose, onSave }) {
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
    registrationFee:
      event?.registrationFee !== undefined && event?.registrationFee !== ''
        ? Number(event.registrationFee)
        : 100,
    feeType: event?.feeType === 'flat' ? 'flat' : 'per_member',
    prizePool: event?.prizePool || '',
    rulesText: (event?.rules || []).join('\n'),
    coordinatorName: event?.coordinatorName || '',
    coordinatorContact: event?.coordinatorContact || '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const rulesArray = formData.rulesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);

      const payload = {
        name: formData.name.trim(),
        tagline: formData.tagline.trim(),
        category: formData.category.trim(),
        description: formData.description.trim(),
        date: formData.date.trim(),
        time: formData.time.trim(),
        venue: formData.venue.trim(),
        teamType: formData.teamType.trim(),
        maxSeats: Number(formData.maxSeats) || 50,
        registrationFee:
          formData.registrationFee === ''
            ? 0
            : Math.max(0, Number(formData.registrationFee) || 0),
        feeType: formData.feeType === 'flat' ? 'flat' : 'per_member',
        prizePool: formData.prizePool.trim(),
        rules: rulesArray,
        coordinatorName: formData.coordinatorName.trim(),
        coordinatorContact: formData.coordinatorContact.trim(),
      };

      const endpoint = event.id ? `/api/events/${event.id}` : '/api/events';
      const method = event.id ? 'PUT' : 'POST';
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
        throw new Error(data.message || 'Failed to update event');
      }

      onSave(data.event);
    } catch (err) {
      console.error('Error updating event:', err);
      setError(err.message || 'Failed to save event details');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-[6px] border border-[#27314D] bg-[#0B1020] px-3 py-1.5 text-[14px] text-[#F5F1E6] placeholder-[#7C859E] outline-none focus:border-[#C9A24A]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#080C1B]/80 backdrop-blur-xs"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-[10px] border border-[#27314D] bg-[#121A2E] p-5 sm:p-6 text-[#F5F1E6] shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="ui-transition absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#27314D] bg-[#0B1020] text-[#A9B0C3] hover:border-[#C9A24A] hover:text-[#F5F1E6] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-3.5 shrink-0 pr-8">
          <div className="mb-1">
            <span className="rounded-[4px] border border-[#C9A24A]/40 bg-[#C9A24A]/10 px-2.5 py-0.5 text-[12px] font-semibold text-[#C9A24A]">
              {event.id ? `Edit event 0${event.eventNumber}` : `New event 0${event.eventNumber}`}
            </span>
          </div>
          <h2 className="font-royal-serif text-[24px] font-bold text-[#F5F1E6]">
            Event configuration
          </h2>
          <p className="mt-0.5 text-[13px] text-[#A9B0C3]">
            Update event title, schedule, venue, payment amount, or registration capacity.
          </p>
        </div>

        {error && (
          <div className="mb-3 flex shrink-0 items-center gap-2 rounded-[6px] border border-rose-500/40 bg-rose-500/10 p-2.5 text-[13px] text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Event name *</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Category *</label>
              <input type="text" name="category" value={formData.category} onChange={handleChange} required className={inputClass} />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Tagline</label>
              <input type="text" name="tagline" value={formData.tagline} onChange={handleChange} className={inputClass} />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Description</label>
              <textarea name="description" rows="2" value={formData.description} onChange={handleChange} className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Date</label>
              <input type="text" name="date" value={formData.date} onChange={handleChange} placeholder="e.g. March 2027" className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Time</label>
              <input type="text" name="time" value={formData.time} onChange={handleChange} placeholder="e.g. 10:00 AM - 01:00 PM" className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Venue</label>
              <input type="text" name="venue" value={formData.venue} onChange={handleChange} className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Max capacity (seats)</label>
              <input type="number" name="maxSeats" value={formData.maxSeats} onChange={handleChange} min="5" max="500" className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Team size</label>
              <input type="text" name="teamType" value={formData.teamType} onChange={handleChange} placeholder="e.g. Individual / Team of 3" className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Awards</label>
              <input type="text" name="prizePool" value={formData.prizePool} onChange={handleChange} placeholder="e.g. Trophies + Certificates" className={inputClass} />
            </div>

            <div>
              <label htmlFor="edit-registrationFee" className="mb-1 block text-[13px] font-semibold text-[#C9A24A]">
                Payment amount (₹)
              </label>
              <input
                id="edit-registrationFee"
                type="number"
                name="registrationFee"
                value={formData.registrationFee}
                onChange={handleChange}
                min="0"
                step="1"
                placeholder="e.g. 100 (0 for free)"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="edit-feeType" className="mb-1 block text-[13px] font-semibold text-[#C9A24A]">
                Fee basis
              </label>
              <select
                id="edit-feeType"
                name="feeType"
                value={formData.feeType}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="per_member" className="bg-[#0B1020]">Per member (amount × members)</option>
                <option value="flat" className="bg-[#0B1020]">Per team / entry (flat fee)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">
                Rules and guidelines <span className="font-normal text-[#7C859E]">(one rule per line)</span>
              </label>
              <textarea name="rulesText" rows="3" value={formData.rulesText} onChange={handleChange} className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Coordinator name</label>
              <input type="text" name="coordinatorName" value={formData.coordinatorName} onChange={handleChange} className={inputClass} />
            </div>

              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#A9B0C3]">Coordinator contact</label>
                <input type="text" name="coordinatorContact" value={formData.coordinatorContact} onChange={handleChange} className={inputClass} />
              </div>
            </div>
          </div>

          <div className="mt-4 flex shrink-0 items-center justify-end gap-3 border-t border-[#27314D] pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="ui-transition rounded-[6px] border border-[#27314D] bg-[#0B1020] px-5 py-2.5 text-[14px] font-semibold text-[#A9B0C3] hover:text-[#F5F1E6] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="ui-transition inline-flex items-center gap-1.5 rounded-[6px] bg-[#C9A24A] px-6 py-2.5 text-[14px] font-semibold text-[#0B1020] hover:bg-[#DDB963] cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
