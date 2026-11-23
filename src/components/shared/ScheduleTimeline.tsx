import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, MapPin, Users, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getRelativeDate } from '../../data/seedData';
import { Trip } from '../../types';
import { getActiveAssignmentForTrip, timeToMinutes } from '../../utils/businessRules';
import { StatusBadge } from '../ui/StatusBadge';

const START_HOUR = 6; // 06:00
const END_HOUR = 22; // 22:00
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60;

const TRIP_BLOCK_STYLES: Record<string, string> = {
  Assigned: 'bg-sky-100 border-sky-300 text-sky-900',
  Accepted: 'bg-indigo-100 border-indigo-300 text-indigo-900',
  Started: 'bg-amber-100 border-amber-300 text-amber-900',
  Completed: 'bg-emerald-100 border-emerald-300 text-emerald-900',
  Cancelled: 'bg-zinc-100 border-zinc-300 text-zinc-600 line-through',
};

/**
 * Interactive daily calendar/timeline view showing all scheduled trips per driver across 06:00–22:00.
 */
export const ScheduleTimeline: React.FC = () => {
  const { dataset, currentUser } = useApp();
  const [selectedDate, setSelectedDate] = useState<string>(() => getRelativeDate(0));
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const shiftDate = (days: number) => {
    const d = new Date(`${selectedDate}T00:00:00`);
    d.setDate(d.getDate() + days);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    setSelectedDate(`${yyyy}-${mm}-${dd}`);
  };

  // If logged in as Driver, highlight their row first (or show full fleet schedule for coordination)
  const sortedDrivers = useMemo(() => {
    const list = [...dataset.drivers];
    if (currentUser?.role === 'Driver' && currentUser.driverId) {
      list.sort((a, b) =>
        a.id === currentUser.driverId ? -1 : b.id === currentUser.driverId ? 1 : 0
      );
    }
    return list;
  }, [dataset.drivers, currentUser]);

  const dayTrips = useMemo(
    () =>
      dataset.trips.filter(
        (t) => t.date === selectedDate && t.status !== 'Created' && t.status !== 'Cancelled'
      ),
    [dataset.trips, selectedDate]
  );

  const unassignedCount = useMemo(
    () => dataset.trips.filter((t) => t.date === selectedDate && t.status === 'Created').length,
    [dataset.trips, selectedDate]
  );

  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = START_HOUR; h <= END_HOUR; h += 2) {
      arr.push(h);
    }
    return arr;
  }, []);

  const getPositionStyle = (startTime: string, endTime: string) => {
    const startMin = Math.max(0, timeToMinutes(startTime) - START_HOUR * 60);
    const endMin = Math.min(TOTAL_MINUTES, timeToMinutes(endTime) - START_HOUR * 60);
    const duration = Math.max(30, endMin - startMin);
    const leftPct = (startMin / TOTAL_MINUTES) * 100;
    const widthPct = Math.min(100 - leftPct, (duration / TOTAL_MINUTES) * 100);
    return {
      left: `${leftPct}%`,
      width: `${widthPct}%`,
    };
  };

  const selectedAssignment = selectedTrip
    ? getActiveAssignmentForTrip(selectedTrip.id, dataset.assignments)
    : undefined;
  const selectedDriver = selectedAssignment
    ? dataset.drivers.find((d) => d.id === selectedAssignment.driverId)
    : undefined;
  const selectedVehicle = selectedAssignment
    ? dataset.vehicles.find((v) => v.id === selectedAssignment.vehicleId)
    : undefined;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Driver Allocation Schedule
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {dayTrips.length} assigned trips scheduled on {selectedDate}
            {unassignedCount > 0 ? ` · ${unassignedCount} unassigned request(s)` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => shiftDate(-1)}
            aria-label="Previous day"
            className="p-2 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="relative flex items-center">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
          <button
            type="button"
            onClick={() => shiftDate(1)}
            aria-label="Next day"
            className="p-2 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(getRelativeDate(0))}
            className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Today
          </button>
        </div>
      </div>

      {/* Horizontal Timeline Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[820px]">
            {/* Timeline Header Hours */}
            <div className="grid grid-cols-12 border-b border-slate-200 bg-slate-50">
              <div className="col-span-3 px-4 py-3 text-xs font-semibold text-slate-600 border-r border-slate-200">
                Driver
              </div>
              <div className="col-span-9 relative h-10 flex items-center">
                {hours.map((h) => {
                  const pct = (((h - START_HOUR) * 60) / TOTAL_MINUTES) * 100;
                  return (
                    <span
                      key={h}
                      style={{ left: `${pct}%` }}
                      className="absolute -translate-x-1/2 text-[11px] font-mono text-slate-500 tabular-nums"
                    >
                      {String(h).padStart(2, '0')}:00
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Driver Rows */}
            <div className="divide-y divide-slate-200">
              {sortedDrivers.map((driver) => {
                const driverTrips = dayTrips.filter((t) => {
                  const asn = getActiveAssignmentForTrip(t.id, dataset.assignments);
                  return asn?.driverId === driver.id;
                });

                const isSelf = currentUser?.driverId === driver.id;

                return (
                  <div
                    key={driver.id}
                    className={`grid grid-cols-12 items-center min-h-[64px] ${
                      isSelf ? 'bg-sky-50/40' : 'bg-white'
                    }`}
                  >
                    <div className="col-span-3 px-4 py-3 border-r border-slate-200 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {driver.name} {isSelf ? '(You)' : ''}
                        </p>
                        <StatusBadge status={driver.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {driver.licenseType} License · {driverTrips.length} trip(s)
                      </p>
                    </div>

                    <div className="col-span-9 relative h-16 px-2">
                      {/* Vertical grid guidelines */}
                      {hours.map((h) => {
                        const pct = (((h - START_HOUR) * 60) / TOTAL_MINUTES) * 100;
                        return (
                          <div
                            key={h}
                            style={{ left: `${pct}%` }}
                            className="absolute top-0 bottom-0 border-l border-slate-100 pointer-events-none"
                          />
                        );
                      })}

                      {driverTrips.length === 0 && (
                        <div className="h-full flex items-center justify-center text-xs text-slate-400">
                          No trips assigned
                        </div>
                      )}

                      {driverTrips.map((trip) => {
                        const pos = getPositionStyle(trip.startTime, trip.endTime);
                        const styleClass =
                          TRIP_BLOCK_STYLES[trip.status] ||
                          'bg-slate-100 border-slate-300 text-slate-900';

                        return (
                          <button
                            key={trip.id}
                            type="button"
                            onClick={() => setSelectedTrip(trip)}
                            style={pos}
                            title={`${trip.id}: ${trip.pickup} → ${trip.drop} (${trip.startTime}–${trip.endTime})`}
                            className={`absolute top-2 bottom-2 px-2.5 py-1 rounded-md border text-left overflow-hidden shadow-xs hover:brightness-95 transition cursor-pointer ${styleClass}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold font-mono truncate">
                                {trip.id}
                              </span>
                              <span className="text-[11px] font-mono tabular-nums shrink-0">
                                {trip.startTime}–{trip.endTime}
                              </span>
                            </div>
                            <p className="text-[11px] truncate opacity-90">
                              {trip.pickup} → {trip.drop}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 px-1">
        <span className="font-medium text-slate-700">Status Legend:</span>
        <StatusBadge status="Assigned" />
        <StatusBadge status="Accepted" />
        <StatusBadge status="Started" />
        <StatusBadge status="Completed" />
      </div>

      {/* Trip Details Quick Inspector Modal */}
      {selectedTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-sm font-bold text-slate-900">
                  {selectedTrip.id}
                </span>
                <StatusBadge status={selectedTrip.status} />
              </div>
              <button
                type="button"
                onClick={() => setSelectedTrip(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Route</p>
                  <p className="font-medium text-slate-900">
                    {selectedTrip.pickup} → {selectedTrip.drop}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Schedule</p>
                  <p className="font-medium text-slate-900 tabular-nums">
                    {selectedTrip.date} · {selectedTrip.startTime} – {selectedTrip.endTime}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Users className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Assignment</p>
                  <p className="font-medium text-slate-900">
                    Driver: {selectedDriver?.name || 'Unassigned'} · Vehicle:{' '}
                    {selectedVehicle ? `${selectedVehicle.regNo} (${selectedVehicle.type})` : 'None'}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Requested: {selectedTrip.vehicleType} · {selectedTrip.passengers} passenger(s)
                  </p>
                </div>
              </div>
              {selectedTrip.notes && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                  {selectedTrip.notes}
                </div>
              )}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTrip(null)}
                className="px-4 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
