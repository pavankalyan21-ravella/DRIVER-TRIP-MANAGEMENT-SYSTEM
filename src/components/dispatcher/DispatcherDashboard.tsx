import React, { useMemo, useState } from 'react';
import {
  Ban,
  Calendar,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getRelativeDate } from '../../data/seedData';
import { Trip, TripStatus } from '../../types';
import {
  canCancelTrip,
  getActiveAssignmentForTrip,
  hasPriorRejection,
} from '../../utils/businessRules';
import { StatusBadge } from '../ui/StatusBadge';
import { AssignDriverModal } from './AssignDriverModal';
import { TripFormModal } from './TripFormModal';

interface DispatcherDashboardProps {
  mode: 'overview' | 'trips';
}

const ALL_TRIP_STATUSES: TripStatus[] = [
  'Created',
  'Assigned',
  'Accepted',
  'Started',
  'Completed',
  'Cancelled',
];

/**
 * Dispatcher Dashboard & Trip Management Workspace:
 * - Overview mode: KPI summary cards + actionable unassigned/rejected queue
 * - Trips mode: Searchable & filterable trip registry with Create, Edit, Cancel, Assign, and Reassign
 */
export const DispatcherDashboard: React.FC<DispatcherDashboardProps> = ({ mode }) => {
  const { dataset, cancelTrip, requestConfirm, setActivePage } = useApp();
  const today = getRelativeDate(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [driverFilter, setDriverFilter] = useState<string>('ALL');

  const [tripFormOpen, setTripFormOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [assigningTrip, setAssigningTrip] = useState<Trip | null>(null);

  // KPI computations
  const kpis = useMemo(() => {
    const todaysTrips = dataset.trips.filter((t) => t.date === today && t.status !== 'Cancelled');
    const unassignedTrips = dataset.trips.filter((t) => t.status === 'Created');
    const activeTrips = dataset.trips.filter(
      (t) => t.status === 'Assigned' || t.status === 'Accepted' || t.status === 'Started'
    );
    const availableDrivers = dataset.drivers.filter((d) => d.status === 'Available');
    return {
      todaysCount: todaysTrips.length,
      unassignedCount: unassignedTrips.length,
      activeCount: activeTrips.length,
      availableDriversCount: availableDrivers.length,
    };
  }, [dataset.trips, dataset.drivers, today]);

  // Filtered trips table
  const filteredTrips = useMemo(() => {
    return dataset.trips
      .filter((trip) => {
        if (dateFilter && trip.date !== dateFilter) return false;
        if (statusFilter !== 'ALL' && trip.status !== statusFilter) return false;

        const activeAsn = getActiveAssignmentForTrip(trip.id, dataset.assignments);
        if (driverFilter !== 'ALL') {
          if (driverFilter === 'UNASSIGNED') {
            if (activeAsn) return false;
          } else if (activeAsn?.driverId !== driverFilter) {
            return false;
          }
        }

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const driver = activeAsn
            ? dataset.drivers.find((d) => d.id === activeAsn.driverId)
            : undefined;
          const vehicle = activeAsn
            ? dataset.vehicles.find((v) => v.id === activeAsn.vehicleId)
            : undefined;
          const matches =
            trip.id.toLowerCase().includes(q) ||
            trip.pickup.toLowerCase().includes(q) ||
            trip.drop.toLowerCase().includes(q) ||
            (driver?.name.toLowerCase().includes(q) ?? false) ||
            (vehicle?.regNo.toLowerCase().includes(q) ?? false);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return a.startTime.localeCompare(b.startTime);
      });
  }, [
    dataset.trips,
    dataset.assignments,
    dataset.drivers,
    dataset.vehicles,
    dateFilter,
    statusFilter,
    driverFilter,
    searchQuery,
  ]);

  const urgentQueue = useMemo(
    () =>
      dataset.trips
        .filter((t) => t.status === 'Created')
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
    [dataset.trips]
  );

  const handleCancelClick = (trip: Trip) => {
    requestConfirm({
      title: `Cancel Trip ${trip.id}?`,
      message: `Cancelling ${trip.pickup} → ${trip.drop} (${trip.date} ${trip.startTime}–${trip.endTime}) will release any assigned driver and vehicle.`,
      confirmLabel: 'Cancel Trip',
      tone: 'danger',
      onConfirm: () => cancelTrip(trip.id),
    });
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards (shown prominently on Overview) */}
      {mode === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Today&apos;s Trips</p>
            <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
              {kpis.todaysCount}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">Scheduled for {today}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Unassigned Trips</p>
            <p className="text-3xl font-bold text-amber-700 mt-2 tabular-nums">
              {kpis.unassignedCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">Awaiting driver assignment</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Active Trips</p>
            <p className="text-3xl font-bold text-sky-700 mt-2 tabular-nums">
              {kpis.activeCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">Assigned, Accepted, or Started</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Available Drivers</p>
            <p className="text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
              {kpis.availableDriversCount}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Of {dataset.drivers.length} total drivers
            </p>
          </div>
        </div>
      )}

      {/* Actionable Unassigned / Reassignment Queue on Overview */}
      {mode === 'overview' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Unassigned & Reassignment Queue
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Trips in Created status or returned after driver rejection.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingTrip(null);
                  setTripFormOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Trip</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePage('dispatch-trips')}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                View All Trips
              </button>
            </div>
          </div>

          {urgentQueue.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All trip requests currently have driver assignments.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {urgentQueue.map((trip) => {
                const rejectedBefore = hasPriorRejection(trip.id, dataset.assignments);
                return (
                  <div
                    key={trip.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {trip.id}
                        </span>
                        <StatusBadge status={trip.status} />
                        {rejectedBefore && (
                          <span className="text-xs font-medium text-rose-700">
                            · Driver rejected — needs reassignment
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-900 mt-1">
                        {trip.pickup} → {trip.drop}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {trip.date} · {trip.startTime}–{trip.endTime} · {trip.vehicleType} (
                        {trip.passengers} pax)
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setAssigningTrip(trip)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{rejectedBefore ? 'Reassign Driver' : 'Assign Driver'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelClick(trip)}
                        className="px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 whitespace-nowrap cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Full Searchable & Filterable Trips Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:px-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {mode === 'overview' ? 'Recent & Upcoming Trips' : 'All Trip Requests'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Showing {filteredTrips.length} of {dataset.trips.length} trips
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, route, driver..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by date"
                className="pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg tabular-nums bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Statuses</option>
              {ALL_TRIP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={driverFilter}
              onChange={(e) => setDriverFilter(e.target.value)}
              aria-label="Filter by driver"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Drivers</option>
              <option value="UNASSIGNED">Unassigned Only</option>
              {dataset.drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            {(searchQuery || dateFilter || statusFilter !== 'ALL' || driverFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDateFilter('');
                  setStatusFilter('ALL');
                  setDriverFilter('ALL');
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Clear filters
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setEditingTrip(null);
                setTripFormOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Trip</span>
            </button>
          </div>
        </div>

        {filteredTrips.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">No trips match your filters</p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing active filters or create a new trip request.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Trip ID</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Date & Window</th>
                  <th className="py-3 px-4">Vehicle / Pax</th>
                  <th className="py-3 px-4">Assigned Resource</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredTrips.map((trip) => {
                  const activeAsn = getActiveAssignmentForTrip(trip.id, dataset.assignments);
                  const driver = activeAsn
                    ? dataset.drivers.find((d) => d.id === activeAsn.driverId)
                    : undefined;
                  const vehicle = activeAsn
                    ? dataset.vehicles.find((v) => v.id === activeAsn.vehicleId)
                    : undefined;
                  const rejectedBefore = hasPriorRejection(trip.id, dataset.assignments);
                  const canAssignOrReassign =
                    trip.status === 'Created' ||
                    trip.status === 'Assigned' ||
                    trip.status === 'Accepted';
                  const canEdit =
                    trip.status === 'Created' ||
                    trip.status === 'Assigned' ||
                    trip.status === 'Accepted';
                  const allowCancel = canCancelTrip(trip.status);

                  return (
                    <tr key={trip.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {trip.id}
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        <p className="font-medium text-slate-900 text-xs sm:text-sm">
                          {trip.pickup} → {trip.drop}
                        </p>
                        {trip.notes && (
                          <p className="text-xs text-slate-500 truncate max-w-[260px]">
                            {trip.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums text-xs text-slate-700">
                        <div className="font-medium text-slate-900">{trip.date}</div>
                        <div className="text-slate-500">
                          {trip.startTime} – {trip.endTime}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-700 tabular-nums">
                        <span className="font-medium text-slate-900">{trip.vehicleType}</span>
                        <span className="text-slate-400"> · </span>
                        <span>{trip.passengers} pax</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs">
                        {driver && vehicle ? (
                          <div>
                            <p className="font-medium text-slate-900">{driver.name}</p>
                            <p className="text-slate-500 font-mono">{vehicle.regNo}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            {rejectedBefore ? 'Rejected (Unassigned)' : 'Unassigned'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={trip.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canAssignOrReassign && (
                            <button
                              type="button"
                              onClick={() => setAssigningTrip(trip)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                            >
                              {trip.status === 'Created' ? (
                                <>
                                  <UserPlus className="w-3 h-3" />
                                  <span>{rejectedBefore ? 'Reassign' : 'Assign'}</span>
                                </>
                              ) : (
                                <>
                                  <RefreshCw className="w-3 h-3" />
                                  <span>Reassign</span>
                                </>
                              )}
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTrip(trip);
                                setTripFormOpen(true);
                              }}
                              title="Edit trip"
                              aria-label={`Edit ${trip.id}`}
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {allowCancel && (
                            <button
                              type="button"
                              onClick={() => handleCancelClick(trip)}
                              title="Cancel trip"
                              aria-label={`Cancel ${trip.id}`}
                              className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-md cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {tripFormOpen && (
        <TripFormModal
          trip={editingTrip}
          onClose={() => {
            setTripFormOpen(false);
            setEditingTrip(null);
          }}
        />
      )}

      {assigningTrip && (
        <AssignDriverModal
          trip={assigningTrip}
          onClose={() => setAssigningTrip(null)}
        />
      )}
    </div>
  );
};
