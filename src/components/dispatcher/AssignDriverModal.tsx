import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, ShieldAlert, Truck, UserCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Trip } from '../../types';
import {
  checkDriverEligibility,
  checkVehicleEligibility,
  hasPriorRejection,
} from '../../utils/businessRules';
import { StatusBadge } from '../ui/StatusBadge';

interface AssignDriverModalProps {
  trip: Trip;
  onClose: () => void;
}

/**
 * "Assign Driver" modal enforcing strict eligibility:
 * - Shows ONLY eligible drivers & free matching vehicles by default
 * - Allows toggling "Show All Resources" to inspect conflict reasons or verify that forcing a conflict is blocked
 */
export const AssignDriverModal: React.FC<AssignDriverModalProps> = ({ trip, onClose }) => {
  const { dataset, assignTrip, requestConfirm } = useApp();

  const [showIneligible, setShowIneligible] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [conflictError, setConflictError] = useState<string | null>(null);

  const driverChecks = useMemo(
    () =>
      dataset.drivers.map((driver) => ({
        driver,
        check: checkDriverEligibility(driver, trip, dataset.trips, dataset.assignments),
      })),
    [dataset.drivers, dataset.trips, dataset.assignments, trip]
  );

  const vehicleChecks = useMemo(
    () =>
      dataset.vehicles.map((vehicle) => ({
        vehicle,
        check: checkVehicleEligibility(vehicle, trip, dataset.trips, dataset.assignments),
      })),
    [dataset.vehicles, dataset.trips, dataset.assignments, trip]
  );

  const eligibleDrivers = driverChecks.filter((item) => item.check.eligible);
  const eligibleVehicles = vehicleChecks.filter((item) => item.check.eligible);

  const displayedDrivers = showIneligible ? driverChecks : eligibleDrivers;
  const displayedVehicles = showIneligible ? vehicleChecks : eligibleVehicles;

  const isReassign = trip.status === 'Assigned' || trip.status === 'Accepted' || hasPriorRejection(trip.id, dataset.assignments);

  const performAssignment = () => {
    setConflictError(null);
    if (!selectedDriverId || !selectedVehicleId) {
      setConflictError('Select both a driver and a vehicle before assigning.');
      return;
    }

    const res = assignTrip(trip.id, selectedDriverId, selectedVehicleId);
    if (!res.ok) {
      setConflictError(res.error || 'Assignment conflict detected and blocked.');
      return;
    }
    onClose();
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    if (!selectedDriverId || !selectedVehicleId) {
      setConflictError('Select both a driver and a vehicle before assigning.');
      return;
    }

    // Check conflicts upfront so conflict errors show directly in this modal
    const selectedDriver = dataset.drivers.find((d) => d.id === selectedDriverId);
    const selectedVehicle = dataset.vehicles.find((v) => v.id === selectedVehicleId);
    if (selectedDriver) {
      const drvRes = checkDriverEligibility(selectedDriver, trip, dataset.trips, dataset.assignments);
      if (!drvRes.eligible) {
        setConflictError(
          `Conflict Blocked — ${selectedDriver.name}: ${drvRes.reasons.join(' · ')}`
        );
        return;
      }
    }
    if (selectedVehicle) {
      const vehRes = checkVehicleEligibility(
        selectedVehicle,
        trip,
        dataset.trips,
        dataset.assignments
      );
      if (!vehRes.eligible) {
        setConflictError(
          `Conflict Blocked — ${selectedVehicle.regNo}: ${vehRes.reasons.join(' · ')}`
        );
        return;
      }
    }

    if (trip.status === 'Assigned' || trip.status === 'Accepted') {
      requestConfirm({
        title: `Reassign Trip ${trip.id}?`,
        message:
          'This trip already has an active driver assignment. Reassigning will replace the previous assignment and notify the new driver.',
        confirmLabel: 'Confirm Reassignment',
        tone: 'primary',
        onConfirm: performAssignment,
      });
      return;
    }

    performAssignment();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                {isReassign ? `Reassign Driver — ${trip.id}` : `Assign Driver — ${trip.id}`}
              </h3>
              <StatusBadge status={trip.status} />
            </div>
            <p className="text-xs text-slate-600 mt-1 tabular-nums">
              {trip.pickup} → {trip.drop} · {trip.date} ({trip.startTime}–{trip.endTime}) · Requires{' '}
              <strong>{trip.vehicleType}</strong> ({trip.passengers} pax)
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

        <form onSubmit={handleAssignSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Eligibility toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
            <div className="text-slate-700">
              Showing{' '}
              <strong>
                {eligibleDrivers.length} eligible driver(s)
              </strong>{' '}
              and{' '}
              <strong>
                {eligibleVehicles.length} free {trip.vehicleType} vehicle(s)
              </strong>{' '}
              for this time window.
            </div>
            <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={showIneligible}
                onChange={(e) => setShowIneligible(e.target.checked)}
                className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <span>Show conflicting / ineligible (test guard)</span>
            </label>
          </div>

          {conflictError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-sm"
            >
              <ShieldAlert className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <p className="font-semibold">Assignment Blocked</p>
                <p className="text-xs text-rose-800 mt-0.5">{conflictError}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Driver Selection Column */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-slate-500" />
                  <span>Select Driver</span>
                </h4>
                <span className="text-xs text-slate-500 tabular-nums">
                  {displayedDrivers.length} shown
                </span>
              </div>

              {displayedDrivers.length === 0 ? (
                <div className="p-6 border border-dashed border-slate-300 rounded-lg text-center text-xs text-slate-500">
                  No eligible drivers match {trip.vehicleType} license and free window. Enable the
                  toggle above to inspect conflict reasons.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {displayedDrivers.map(({ driver, check }) => {
                    const isSelected = selectedDriverId === driver.id;
                    return (
                      <button
                        key={driver.id}
                        type="button"
                        onClick={() => {
                          setSelectedDriverId(driver.id);
                          setConflictError(null);
                        }}
                        className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                            : check.eligible
                              ? 'border-slate-200 bg-white hover:border-slate-300'
                              : 'border-rose-200 bg-rose-50/40 hover:bg-rose-50/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-slate-900 truncate">
                            {driver.name}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <StatusBadge status={driver.status} />
                            {isSelected && <Check className="w-4 h-4 text-slate-900" />}
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 tabular-nums">
                          {driver.licenseType} License ({driver.licenseNo}) · Exp:{' '}
                          {driver.licenseExpiry}
                        </p>
                        {!check.eligible && (
                          <div className="mt-1.5 flex items-start gap-1.5 text-xs text-rose-700">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{check.reasons.join(' · ')}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Vehicle Selection Column */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-slate-500" />
                  <span>Select Free {trip.vehicleType}</span>
                </h4>
                <span className="text-xs text-slate-500 tabular-nums">
                  {displayedVehicles.length} shown
                </span>
              </div>

              {displayedVehicles.length === 0 ? (
                <div className="p-6 border border-dashed border-slate-300 rounded-lg text-center text-xs text-slate-500">
                  No free {trip.vehicleType} vehicles with capacity ≥ {trip.passengers} are
                  available in this window.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {displayedVehicles.map(({ vehicle, check }) => {
                    const isSelected = selectedVehicleId === vehicle.id;
                    return (
                      <button
                        key={vehicle.id}
                        type="button"
                        onClick={() => {
                          setSelectedVehicleId(vehicle.id);
                          setConflictError(null);
                        }}
                        className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                            : check.eligible
                              ? 'border-slate-200 bg-white hover:border-slate-300'
                              : 'border-rose-200 bg-rose-50/40 hover:bg-rose-50/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold font-mono text-slate-900">
                            {vehicle.regNo}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <StatusBadge status={vehicle.status} />
                            {isSelected && <Check className="w-4 h-4 text-slate-900" />}
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 tabular-nums">
                          {vehicle.type} · Capacity: {vehicle.capacity} seats
                        </p>
                        {!check.eligible && (
                          <div className="mt-1.5 flex items-start gap-1.5 text-xs text-rose-700">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{check.reasons.join(' · ')}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedDriverId || !selectedVehicleId}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isReassign ? 'Confirm Reassignment' : 'Assign Driver & Vehicle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
