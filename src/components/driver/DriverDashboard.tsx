import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  Play,
  Search,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getActiveAssignmentForTrip } from '../../utils/businessRules';
import { StatusBadge } from '../ui/StatusBadge';

interface DriverDashboardProps {
  mode: 'active' | 'history';
}

/**
 * Driver Workspace:
 * - Availability toggle (Available / On Leave)
 * - Active & Pending assignments with Accept / Reject / Start / Complete actions
 * - Searchable trip history (Completed, Cancelled, or Rejected)
 */
export const DriverDashboard: React.FC<DriverDashboardProps> = ({ mode }) => {
  const {
    dataset,
    currentUser,
    respondToAssignment,
    updateTripProgress,
    toggleDriverAvailability,
    requestConfirm,
  } = useApp();

  const [historySearch, setHistorySearch] = useState('');

  const driverProfile = dataset.drivers.find((d) => d.id === currentUser?.driverId);

  const driverTrips = useMemo(() => {
    if (!driverProfile) return [];

    // Active / current assignments (non-rejected)
    const activeEntries = dataset.trips
      .map((trip) => {
        const activeAsn = getActiveAssignmentForTrip(trip.id, dataset.assignments);
        if (!activeAsn || activeAsn.driverId !== driverProfile.id) return null;
        const vehicle = dataset.vehicles.find((v) => v.id === activeAsn.vehicleId);
        return { trip, assignment: activeAsn, vehicle, wasRejectedByMe: false };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    // Trips this driver rejected previously (for history record)
    const rejectedEntries = dataset.assignments
      .filter((a) => a.driverId === driverProfile.id && a.response === 'Rejected')
      .map((a) => {
        const trip = dataset.trips.find((t) => t.id === a.tripId);
        if (!trip) return null;
        const vehicle = dataset.vehicles.find((v) => v.id === a.vehicleId);
        return { trip, assignment: a, vehicle, wasRejectedByMe: true };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return [...activeEntries, ...rejectedEntries];
  }, [dataset.trips, dataset.assignments, dataset.vehicles, driverProfile]);

  const activeQueue = useMemo(
    () =>
      driverTrips
        .filter(
          (item) =>
            !item.wasRejectedByMe &&
            (item.trip.status === 'Assigned' ||
              item.trip.status === 'Accepted' ||
              item.trip.status === 'Started')
        )
        .sort((a, b) =>
          `${a.trip.date} ${a.trip.startTime}`.localeCompare(
            `${b.trip.date} ${b.trip.startTime}`
          )
        ),
    [driverTrips]
  );

  const historyList = useMemo(() => {
    const q = historySearch.toLowerCase().trim();
    return driverTrips
      .filter(
        (item) =>
          item.wasRejectedByMe ||
          item.trip.status === 'Completed' ||
          item.trip.status === 'Cancelled'
      )
      .filter((item) => {
        if (!q) return true;
        return (
          item.trip.id.toLowerCase().includes(q) ||
          item.trip.pickup.toLowerCase().includes(q) ||
          item.trip.drop.toLowerCase().includes(q) ||
          item.trip.date.includes(q)
        );
      })
      .sort((a, b) => b.trip.date.localeCompare(a.trip.date));
  }, [driverTrips, historySearch]);

  if (!driverProfile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-base font-semibold text-slate-900">Driver profile not linked</p>
        <p className="text-sm text-slate-600 mt-1">
          Ask an Admin to link your user account to a driver record.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Driver Profile & Availability Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-slate-900">{driverProfile.name}</h2>
            <StatusBadge status={driverProfile.status} />
          </div>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {driverProfile.licenseType} License ({driverProfile.licenseNo}) · Expires{' '}
            {driverProfile.licenseExpiry} · {driverProfile.phone}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600 mr-1">Availability:</span>
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => toggleDriverAvailability(driverProfile.id, 'Available')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                driverProfile.status === 'Available'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Available
            </button>
            <button
              type="button"
              onClick={() => toggleDriverAvailability(driverProfile.id, 'On Leave')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                driverProfile.status === 'On Leave'
                  ? 'bg-white text-amber-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              On Leave
            </button>
          </div>
        </div>
      </div>

      {/* Active Assigned Trips */}
      {mode === 'active' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              My Active & Pending Trips ({activeQueue.length})
            </h3>
          </div>

          {activeQueue.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No active trips assigned</p>
              <p className="text-xs text-slate-500 mt-1">
                New trip assignments from Dispatch will appear here with a notification alert.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeQueue.map(({ trip, vehicle }) => (
                <div
                  key={trip.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {trip.id}
                      </span>
                      <StatusBadge status={trip.status} />
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <span className="font-medium text-slate-900">
                          {trip.pickup} → {trip.drop}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {trip.date} · {trip.startTime} – {trip.endTime}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Vehicle:{' '}
                        <strong className="font-mono text-slate-900">
                          {vehicle?.regNo || '—'}
                        </strong>{' '}
                        ({trip.vehicleType} · {trip.passengers} pax)
                      </p>
                      {trip.notes && (
                        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                          {trip.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Driver State Action Controls */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    {trip.status === 'Assigned' && (
                      <>
                        <button
                          type="button"
                          onClick={() => respondToAssignment(trip.id, true)}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Accept Trip</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: `Reject Trip ${trip.id}?`,
                              message:
                                'Rejecting returns this trip to the dispatcher queue for reassignment.',
                              confirmLabel: 'Reject Trip',
                              tone: 'danger',
                              onConfirm: () => respondToAssignment(trip.id, false),
                            })
                          }
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}

                    {trip.status === 'Accepted' && (
                      <button
                        type="button"
                        onClick={() => updateTripProgress(trip.id, 'Started')}
                        className="w-full flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start Trip</span>
                      </button>
                    )}

                    {trip.status === 'Started' && (
                      <button
                        type="button"
                        onClick={() => updateTripProgress(trip.id, 'Completed')}
                        className="w-full flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Mark Completed</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Trip History Table (shown on History tab, and compact preview on Active tab) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:px-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">My Trip History</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {historyList.length} past or closed trip record(s)
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search trip history..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        {historyList.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No completed, cancelled, or rejected trips recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Trip ID</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Vehicle</th>
                  <th className="py-3 px-4">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {historyList.map(({ trip, vehicle, wasRejectedByMe }) => (
                  <tr key={`${trip.id}-${wasRejectedByMe ? 'rej' : 'hist'}`} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900">
                      {trip.id}
                    </td>
                    <td className="py-3 px-4 text-xs sm:text-sm text-slate-800">
                      {trip.pickup} → {trip.drop}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {trip.date} · {trip.startTime}–{trip.endTime}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">
                      {vehicle?.regNo || '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={wasRejectedByMe ? 'Rejected' : trip.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
