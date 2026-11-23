import React from 'react';
import { AssignmentResponse, DriverStatus, TripStatus, VehicleStatus } from '../../types';

type BadgeVariant =
  | TripStatus
  | DriverStatus
  | VehicleStatus
  | AssignmentResponse;

const STATUS_STYLES: Record<string, string> = {
  // Trip statuses
  Created: 'bg-slate-100 text-slate-700 border-slate-200',
  Assigned: 'bg-sky-50 text-sky-700 border-sky-200',
  Accepted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Started: 'bg-amber-50 text-amber-800 border-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-zinc-100 text-zinc-600 border-zinc-200',
  // Driver statuses
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Leave': 'bg-amber-50 text-amber-800 border-amber-200',
  Inactive: 'bg-rose-50 text-rose-700 border-rose-200',
  // Vehicle statuses
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Maintenance: 'bg-amber-50 text-amber-800 border-amber-200',
  // Assignment responses
  Pending: 'bg-sky-50 text-sky-700 border-sky-200',
};

interface StatusBadgeProps {
  status: BadgeVariant | string;
}

/**
 * Color-coded status indicator with explicit text label for accessibility.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const classes = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 ${classes}`}
    >
      {status}
    </span>
  );
};
