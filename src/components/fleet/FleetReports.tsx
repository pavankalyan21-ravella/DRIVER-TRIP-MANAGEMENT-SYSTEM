import React, { useMemo, useState } from 'react';
import { Calendar, Download, Search } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { getRelativeDate } from '../../data/seedData';
import { downloadCsv, getActiveAssignmentForTrip } from '../../utils/businessRules';
import { StatusBadge } from '../ui/StatusBadge';

interface FleetReportsProps {
  mode: 'analytics' | 'logs';
}

const STATUS_COLORS: Record<string, string> = {
  Created: '#64748b',
  Assigned: '#0284c7',
  Accepted: '#4f46e5',
  Started: '#d97706',
  Completed: '#16a34a',
  Cancelled: '#dc2626',
  Rejected: '#e11d48',
};

/**
 * Fleet Manager Analytics & Reporting:
 * - Date-range filter
 * - Trips by status (PieChart)
 * - Driver utilization (BarChart + detailed metrics table with completion rate %)
 * - Vehicle utilization & Delayed/Cancelled trips log
 * - CSV export
 */
export const FleetReports: React.FC<FleetReportsProps> = ({ mode }) => {
  const { dataset, addToast } = useApp();

  const [startDate, setStartDate] = useState<string>(() => getRelativeDate(-14));
  const [endDate, setEndDate] = useState<string>(() => getRelativeDate(14));
  const [logSearch, setLogSearch] = useState('');

  // Trips filtered by date range
  const tripsInRange = useMemo(() => {
    return dataset.trips.filter((t) => {
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;
      return true;
    });
  }, [dataset.trips, startDate, endDate]);

  // 1. Trips by Status distribution
  const statusPieData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of tripsInRange) {
      counts[t.status] = (counts[t.status] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: STATUS_COLORS[name] || '#475569',
    }));
  }, [tripsInRange]);

  // 2. Driver Utilization metrics (assigned, completed, rejected/cancelled, completion rate %)
  const driverUtilization = useMemo(() => {
    const tripIdsInRange = new Set(tripsInRange.map((t) => t.id));

    return dataset.drivers.map((drv) => {
      const drvAssignments = dataset.assignments.filter(
        (a) => a.driverId === drv.id && tripIdsInRange.has(a.tripId)
      );

      let completed = 0;
      let rejectedOrCancelled = 0;
      let activeOrAssigned = 0;

      for (const asn of drvAssignments) {
        const trip = tripsInRange.find((t) => t.id === asn.tripId);
        if (!trip) continue;
        if (asn.response === 'Rejected' || trip.status === 'Cancelled') {
          rejectedOrCancelled += 1;
        } else if (trip.status === 'Completed') {
          completed += 1;
        } else {
          activeOrAssigned += 1;
        }
      }

      const assignedTotal = drvAssignments.length;
      const completionRate =
        assignedTotal > 0 ? Math.round((completed / assignedTotal) * 100) : 0;

      return {
        id: drv.id,
        name: drv.name,
        shortName: drv.name.split(' ')[0],
        licenseType: drv.licenseType,
        status: drv.status,
        assigned: assignedTotal,
        completed,
        rejectedCancelled: rejectedOrCancelled,
        active: activeOrAssigned,
        completionRate,
      };
    });
  }, [dataset.drivers, dataset.assignments, tripsInRange]);

  // 3. Vehicle Utilization
  const vehicleUtilization = useMemo(() => {
    return dataset.vehicles.map((veh) => {
      let tripsCount = 0;
      let completedCount = 0;

      for (const trip of tripsInRange) {
        const activeAsn = getActiveAssignmentForTrip(trip.id, dataset.assignments);
        if (activeAsn && activeAsn.vehicleId === veh.id && trip.status !== 'Cancelled') {
          tripsCount += 1;
          if (trip.status === 'Completed') completedCount += 1;
        }
      }

      return {
        ...veh,
        tripsCount,
        completedCount,
      };
    });
  }, [dataset.vehicles, dataset.assignments, tripsInRange]);

  // 4. Delayed / Cancelled / Rejected trips list
  const exceptionTrips = useMemo(() => {
    const today = getRelativeDate(0);
    return tripsInRange.filter((t) => {
      const hasRejection = dataset.assignments.some(
        (a) => a.tripId === t.id && a.response === 'Rejected'
      );
      const isDelayedPast =
        t.date < today &&
        (t.status === 'Created' || t.status === 'Assigned' || t.status === 'Accepted');
      return t.status === 'Cancelled' || hasRejection || isDelayedPast;
    });
  }, [tripsInRange, dataset.assignments]);

  // Overall KPIs
  const summaryKpis = useMemo(() => {
    const total = tripsInRange.length;
    const completed = tripsInRange.filter((t) => t.status === 'Completed').length;
    const cancelled = tripsInRange.filter((t) => t.status === 'Cancelled').length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const activeVehicles = dataset.vehicles.filter((v) => v.status === 'Active').length;
    return { total, completed, cancelled, completionPct, activeVehicles };
  }, [tripsInRange, dataset.vehicles]);

  const handleExportCsv = () => {
    const headers = [
      'Trip ID',
      'Date',
      'Start Time',
      'End Time',
      'Pickup',
      'Drop',
      'Vehicle Type',
      'Passengers',
      'Status',
      'Assigned Driver',
      'Vehicle RegNo',
    ];
    const rows = tripsInRange.map((t) => {
      const asn = getActiveAssignmentForTrip(t.id, dataset.assignments);
      const drv = asn ? dataset.drivers.find((d) => d.id === asn.driverId) : undefined;
      const veh = asn ? dataset.vehicles.find((v) => v.id === asn.vehicleId) : undefined;
      return [
        t.id,
        t.date,
        t.startTime,
        t.endTime,
        t.pickup,
        t.drop,
        t.vehicleType,
        t.passengers,
        t.status,
        drv?.name || 'Unassigned',
        veh?.regNo || 'None',
      ];
    });
    downloadCsv(`fleet-report-${startDate}-to-${endDate}.csv`, headers, rows);
    addToast('success', 'CSV exported', `${rows.length} trip record(s) downloaded.`);
  };

  const filteredLogs = useMemo(() => {
    const q = logSearch.toLowerCase().trim();
    return tripsInRange.filter((t) => {
      if (!q) return true;
      const asn = getActiveAssignmentForTrip(t.id, dataset.assignments);
      const drv = asn ? dataset.drivers.find((d) => d.id === asn.driverId) : undefined;
      return (
        t.id.toLowerCase().includes(q) ||
        t.pickup.toLowerCase().includes(q) ||
        t.drop.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        (drv?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [tripsInRange, dataset.assignments, dataset.drivers, logSearch]);

  return (
    <div className="space-y-6">
      {/* Date-Range Filter & Export Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>Date Range:</span>
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg tabular-nums bg-white"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg tabular-nums bg-white"
          />
          <button
            type="button"
            onClick={() => {
              setStartDate(getRelativeDate(-14));
              setEndDate(getRelativeDate(14));
            }}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Reset range
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {mode === 'analytics' && (
        <>
          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Trips in Range</p>
              <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                {summaryKpis.total}
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {summaryKpis.completed} completed
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Completion Rate</p>
              <p className="text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
                {summaryKpis.completionPct}%
              </p>
              <p className="text-xs text-slate-500 mt-1">Completed vs total scheduled</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Active Fleet Vehicles</p>
              <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                {summaryKpis.activeVehicles} / {dataset.vehicles.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Operational readiness</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Delayed / Cancelled / Rejected</p>
              <p className="text-3xl font-bold text-rose-700 mt-2 tabular-nums">
                {exceptionTrips.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {summaryKpis.cancelled} cancelled in period
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bar Chart: Driver Utilization */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Driver Utilization Breakdown
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Assigned, completed, and rejected/cancelled trips per driver.
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={driverUtilization} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="shortName" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="assigned" name="Assigned" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#16a34a" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="rejectedCancelled"
                      name="Rejected/Cancelled"
                      fill="#e11d48"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie Chart: Trips by Status */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-slate-900">Trips by Status</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Distribution across all workflow stages in selected date range.
                </p>
              </div>
              {statusPieData.length === 0 ? (
                <div className="h-72 flex items-center justify-center text-sm text-slate-500">
                  No trips in selected date range.
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={2}
                      >
                        {statusPieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Driver Completion Rate Table & Vehicle Utilization */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="text-base font-semibold text-slate-900">
                  Driver Performance & Completion Rate
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Driver</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Assigned</th>
                      <th className="py-2.5 px-4 text-right">Completed</th>
                      <th className="py-2.5 px-4 text-right">Rej / Canc</th>
                      <th className="py-2.5 px-4 text-right">Completion %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {driverUtilization.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-medium text-slate-900">{row.name}</td>
                        <td className="py-2.5 px-4">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{row.assigned}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums font-medium text-emerald-700">
                          {row.completed}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-rose-700">
                          {row.rejectedCancelled}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-slate-900">
                          {row.completionRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h3 className="text-base font-semibold text-slate-900">Vehicle Utilization</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Vehicle</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Trips</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {vehicleUtilization.map((veh) => (
                      <tr key={veh.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                          {veh.regNo}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{veh.type}</td>
                        <td className="py-2.5 px-4">
                          <StatusBadge status={veh.status} />
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-slate-900">
                          {veh.tripsCount} ({veh.completedCount} done)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Delayed / Cancelled / Rejected Trips Section */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                Delayed, Cancelled & Previously Rejected Trips ({exceptionTrips.length})
              </h3>
            </div>
            {exceptionTrips.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No delayed, cancelled, or rejected trips in this date range.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Trip ID</th>
                      <th className="py-2.5 px-4">Route</th>
                      <th className="py-2.5 px-4">Date & Time</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {exceptionTrips.map((trip) => (
                      <tr key={trip.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                          {trip.id}
                        </td>
                        <td className="py-2.5 px-4 text-slate-800">
                          {trip.pickup} → {trip.drop}
                        </td>
                        <td className="py-2.5 px-4 tabular-nums text-slate-600">
                          {trip.date} · {trip.startTime}–{trip.endTime}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusBadge status={trip.status} />
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {trip.notes || 'Exception logged in workflow'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Full Audit Log Mode */}
      {mode === 'logs' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 sm:px-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Trip Audit Log ({filteredLogs.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Complete read-only trip record for compliance and CSV export.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search trip logs..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Trip ID</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4">Vehicle</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredLogs.map((trip) => {
                  const asn = getActiveAssignmentForTrip(trip.id, dataset.assignments);
                  const drv = asn ? dataset.drivers.find((d) => d.id === asn.driverId) : undefined;
                  const veh = asn
                    ? dataset.vehicles.find((v) => v.id === asn.vehicleId)
                    : undefined;
                  return (
                    <tr key={trip.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {trip.id}
                      </td>
                      <td className="py-3 px-4 text-slate-800">
                        {trip.pickup} → {trip.drop}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-600">
                        {trip.date} · {trip.startTime}–{trip.endTime}
                      </td>
                      <td className="py-3 px-4 text-slate-800">{drv?.name || 'Unassigned'}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{veh?.regNo || '—'}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={trip.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
