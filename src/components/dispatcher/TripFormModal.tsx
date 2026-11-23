import React, { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getRelativeDate } from '../../data/seedData';
import { Trip, VehicleType } from '../../types';

interface TripFormModalProps {
  trip?: Trip | null;
  onClose: () => void;
}

const VEHICLE_TYPES: VehicleType[] = ['Sedan', 'SUV', 'Van', 'Bus'];

/**
 * Modal form for Dispatchers to create or edit trip requests with validation.
 */
export const TripFormModal: React.FC<TripFormModalProps> = ({ trip, onClose }) => {
  const { dataset, saveTrip } = useApp();

  const [pickup, setPickup] = useState(trip?.pickup || '');
  const [drop, setDrop] = useState(trip?.drop || '');
  const [date, setDate] = useState(trip?.date || getRelativeDate(0));
  const [startTime, setStartTime] = useState(trip?.startTime || '09:00');
  const [endTime, setEndTime] = useState(trip?.endTime || '10:30');
  const [vehicleType, setVehicleType] = useState<VehicleType>(trip?.vehicleType || 'Sedan');
  const [passengers, setPassengers] = useState<number>(trip?.passengers || 1);
  const [notes, setNotes] = useState(trip?.notes || '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!pickup.trim() || !drop.trim()) {
      setError('Both pickup and drop-off locations are required.');
      return;
    }
    if (!date) {
      setError('Trip date is required.');
      return;
    }
    if (!startTime || !endTime || startTime >= endTime) {
      setError('End time must be strictly after start time.');
      return;
    }
    if (!Number.isFinite(passengers) || passengers < 1 || passengers > 60) {
      setError('Passengers must be between 1 and 60.');
      return;
    }

    const res = saveTrip({
      id: trip?.id,
      pickup: pickup.trim(),
      drop: drop.trim(),
      date,
      startTime,
      endTime,
      vehicleType,
      passengers,
      notes: notes.trim() || undefined,
    });

    if (!res.ok) {
      setError(res.error || 'Could not save trip.');
      return;
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {trip ? `Edit Trip ${trip.id}` : 'Create New Trip Request'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Specify route, time window, and required vehicle class.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-600 p-1 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <datalist id="managed-locations-list">
            {dataset.locations.map((loc) => (
              <option key={loc.id} value={loc.name} />
            ))}
          </datalist>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pickup Location
              </label>
              <input
                type="text"
                list="managed-locations-list"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="Select or type location"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Drop-off Location
              </label>
              <input
                type="text"
                list="managed-locations-list"
                value={drop}
                onChange={(e) => setDrop(e.target.value)}
                placeholder="Select or type location"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Vehicle Type
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Passengers
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={passengers}
                onChange={(e) => setPassengers(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Dispatch Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Special pickup gate, luggage notes, or client instructions"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              {trip ? 'Save Changes' : 'Create Trip'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
