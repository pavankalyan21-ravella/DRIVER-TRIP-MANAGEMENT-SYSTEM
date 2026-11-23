import {
  Assignment,
  Driver,
  LicenseType,
  Trip,
  TripStatus,
  UserRole,
  Vehicle,
  VehicleType,
} from '../types';

/**
 * Convert HH:mm time string into minutes since midnight for accurate overlap checks.
 */
export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

/**
 * Check if two time windows on the same date overlap.
 * Boundary-touching intervals (e.g., 09:00-10:00 and 10:00-11:00) do NOT conflict.
 */
export function doTimeWindowsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = timeToMinutes(startA);
  const a2 = timeToMinutes(endA);
  const b1 = timeToMinutes(startB);
  const b2 = timeToMinutes(endB);
  return a1 < b2 && b1 < a2;
}

/**
 * Check whether a driver's license type allows operating the requested vehicle type.
 */
export function doesLicenseMatchVehicle(
  licenseType: LicenseType,
  vehicleType: VehicleType
): boolean {
  if (licenseType === 'Car') {
    return vehicleType === 'Sedan' || vehicleType === 'SUV';
  }
  if (licenseType === 'Van') {
    return vehicleType === 'Van';
  }
  if (licenseType === 'Bus') {
    return vehicleType === 'Bus';
  }
  return false;
}

/**
 * Check whether a driver's license is valid on the trip's date (or today if unspecified).
 */
export function isLicenseValid(licenseExpiry: string, referenceDate?: string): boolean {
  const compareDate = referenceDate || new Date().toISOString().slice(0, 10);
  return licenseExpiry >= compareDate;
}

/**
 * Trip statuses that actively occupy a driver and vehicle slot.
 */
const COMMITTED_STATUSES: TripStatus[] = ['Assigned', 'Accepted', 'Started', 'Completed'];

/**
 * Return the latest active (non-rejected) assignment for a trip, or the most recent assignment.
 */
export function getActiveAssignmentForTrip(
  tripId: string,
  assignments: Assignment[]
): Assignment | undefined {
  const matches = assignments.filter((a) => a.tripId === tripId && a.response !== 'Rejected');
  return matches.length > 0 ? matches[matches.length - 1] : undefined;
}

export function getLatestAssignmentForTrip(
  tripId: string,
  assignments: Assignment[]
): Assignment | undefined {
  const matches = assignments.filter((a) => a.tripId === tripId);
  return matches.length > 0 ? matches[matches.length - 1] : undefined;
}

export function hasPriorRejection(tripId: string, assignments: Assignment[]): boolean {
  return assignments.some((a) => a.tripId === tripId && a.response === 'Rejected');
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
  conflictingTrip?: Trip;
}

/**
 * Evaluate driver eligibility for a specific trip according to all business rules:
 * 1. Driver status must be Available
 * 2. License must not be expired
 * 3. License type must match the requested vehicle type
 * 4. Driver must have no overlapping committed trip on the same date/time window
 */
export function checkDriverEligibility(
  driver: Driver,
  trip: Trip,
  trips: Trip[],
  assignments: Assignment[]
): EligibilityResult {
  const reasons: string[] = [];

  if (driver.status !== 'Available') {
    reasons.push(`Driver status is "${driver.status}" (must be Available)`);
  }

  if (!isLicenseValid(driver.licenseExpiry, trip.date)) {
    reasons.push(`License ${driver.licenseNo} expired on ${driver.licenseExpiry}`);
  }

  if (!doesLicenseMatchVehicle(driver.licenseType, trip.vehicleType)) {
    reasons.push(
      `License type "${driver.licenseType}" cannot operate a ${trip.vehicleType}`
    );
  }

  // Check overlapping committed trips for this driver
  let conflictingTrip: Trip | undefined;
  for (const otherTrip of trips) {
    if (otherTrip.id === trip.id) continue;
    if (otherTrip.date !== trip.date) continue;
    if (!COMMITTED_STATUSES.includes(otherTrip.status)) continue;

    const activeAssignment = getActiveAssignmentForTrip(otherTrip.id, assignments);
    if (!activeAssignment || activeAssignment.driverId !== driver.id) continue;

    if (
      doTimeWindowsOverlap(
        trip.startTime,
        trip.endTime,
        otherTrip.startTime,
        otherTrip.endTime
      )
    ) {
      conflictingTrip = otherTrip;
      reasons.push(
        `Overlaps with ${otherTrip.id} (${otherTrip.startTime}–${otherTrip.endTime})`
      );
      break;
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    conflictingTrip,
  };
}

/**
 * Evaluate vehicle availability and compatibility for a specific trip:
 * 1. Vehicle status must be Active
 * 2. Vehicle type must match the trip's requested vehicleType
 * 3. Vehicle capacity must accommodate trip passengers
 * 4. Vehicle must have no overlapping committed trip on the same date/time window
 */
export function checkVehicleEligibility(
  vehicle: Vehicle,
  trip: Trip,
  trips: Trip[],
  assignments: Assignment[]
): EligibilityResult {
  const reasons: string[] = [];

  if (vehicle.status !== 'Active') {
    reasons.push(`Vehicle ${vehicle.regNo} is in "${vehicle.status}"`);
  }

  if (vehicle.type !== trip.vehicleType) {
    reasons.push(`Vehicle is ${vehicle.type}, trip requires ${trip.vehicleType}`);
  }

  if (vehicle.capacity < trip.passengers) {
    reasons.push(
      `Capacity (${vehicle.capacity}) is below ${trip.passengers} passengers`
    );
  }

  let conflictingTrip: Trip | undefined;
  for (const otherTrip of trips) {
    if (otherTrip.id === trip.id) continue;
    if (otherTrip.date !== trip.date) continue;
    if (!COMMITTED_STATUSES.includes(otherTrip.status)) continue;

    const activeAssignment = getActiveAssignmentForTrip(otherTrip.id, assignments);
    if (!activeAssignment || activeAssignment.vehicleId !== vehicle.id) continue;

    if (
      doTimeWindowsOverlap(
        trip.startTime,
        trip.endTime,
        otherTrip.startTime,
        otherTrip.endTime
      )
    ) {
      conflictingTrip = otherTrip;
      reasons.push(
        `Vehicle booked on ${otherTrip.id} (${otherTrip.startTime}–${otherTrip.endTime})`
      );
      break;
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    conflictingTrip,
  };
}

/**
 * Check if a trip can still be cancelled (only before it starts).
 */
export function canCancelTrip(status: TripStatus): boolean {
  return status === 'Created' || status === 'Assigned' || status === 'Accepted';
}

/**
 * Determine which pages a user role is permitted to access.
 */
export function getAllowedPagesForRole(role: UserRole): string[] {
  switch (role) {
    case 'Admin':
      return [
        'admin-drivers',
        'admin-vehicles',
        'admin-users',
        'admin-locations',
        'schedule-timeline',
      ];
    case 'Dispatcher':
      return ['dispatch-dashboard', 'dispatch-trips', 'schedule-timeline'];
    case 'Fleet Manager':
      return ['fleet-reports', 'fleet-trips', 'schedule-timeline'];
    case 'Driver':
      return ['driver-dashboard', 'driver-history', 'schedule-timeline'];
  }
}

export function getDefaultPageForRole(role: UserRole): string {
  switch (role) {
    case 'Admin':
      return 'admin-drivers';
    case 'Dispatcher':
      return 'dispatch-dashboard';
    case 'Fleet Manager':
      return 'fleet-reports';
    case 'Driver':
      return 'driver-dashboard';
  }
}

/**
 * Export an array of objects to a downloadable CSV file.
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (value: string | number) => {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Strip formatting characters from a phone number for consistent comparison.
 */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Validate mobile number format (10 to 15 digits).
 */
export function validateMobileNumber(phone: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = normalizePhone(phone);
  if (normalized.length < 10 || normalized.length > 15) {
    return {
      valid: false,
      normalized,
      error: 'Enter a valid mobile number (10–15 digits).',
    };
  }
  return { valid: true, normalized };
}

export interface PasswordValidationResult {
  valid: boolean;
  digitCount: number;
  letterCount: number;
  specialCount: number;
  hasFourDigits: boolean;
  hasTwoLetters: boolean;
  hasSpecialChar: boolean;
  error?: string;
}

/**
 * Enforce strong password policy:
 * - At least 4 digits (0-9)
 * - At least 2 letters (a-z, A-Z)
 * - At least 1 special character
 */
export function validateStrongPassword(password: string): PasswordValidationResult {
  const digitCount = (password.match(/\d/g) || []).length;
  const letterCount = (password.match(/[a-zA-Z]/g) || []).length;
  const specialCount = (password.match(/[^a-zA-Z0-9\s]/g) || []).length;

  const hasFourDigits = digitCount >= 4;
  const hasTwoLetters = letterCount >= 2;
  const hasSpecialChar = specialCount >= 1;
  const valid = hasFourDigits && hasTwoLetters && hasSpecialChar;

  let error: string | undefined;
  if (!valid) {
    const missing: string[] = [];
    if (!hasFourDigits) missing.push('at least 4 digits');
    if (!hasTwoLetters) missing.push('at least 2 letters');
    if (!hasSpecialChar) missing.push('at least 1 special character');
    error = `Password must contain ${missing.join(', ')}.`;
  }

  return {
    valid,
    digitCount,
    letterCount,
    specialCount,
    hasFourDigits,
    hasTwoLetters,
    hasSpecialChar,
    error,
  };
}
