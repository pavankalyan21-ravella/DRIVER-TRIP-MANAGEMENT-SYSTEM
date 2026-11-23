export type UserRole = 'Admin' | 'Dispatcher' | 'Fleet Manager' | 'Driver';

export type LicenseType = 'Car' | 'Van' | 'Bus';
export type DriverStatus = 'Available' | 'On Leave' | 'Inactive';

export type VehicleType = 'Sedan' | 'SUV' | 'Van' | 'Bus';
export type VehicleStatus = 'Active' | 'Maintenance';

export type TripStatus =
  | 'Created'
  | 'Assigned'
  | 'Accepted'
  | 'Rejected'
  | 'Started'
  | 'Completed'
  | 'Cancelled';

export type AssignmentResponse = 'Pending' | 'Accepted' | 'Rejected';

export interface User {
  id: string;
  username: string;
  phone?: string;
  password: string;
  role: UserRole;
  fullName: string;
  driverId?: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseNo: string;
  licenseExpiry: string; // YYYY-MM-DD
  licenseType: LicenseType;
  status: DriverStatus;
}

export interface Vehicle {
  id: string;
  regNo: string;
  type: VehicleType;
  capacity: number;
  status: VehicleStatus;
}

export interface Trip {
  id: string;
  pickup: string;
  drop: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  vehicleType: VehicleType;
  passengers: number;
  status: TripStatus;
  notes?: string;
}

export interface Assignment {
  id: string;
  tripId: string;
  driverId: string;
  vehicleId: string;
  assignedAt: string; // ISO timestamp
  response: AssignmentResponse;
}

export interface LocationItem {
  id: string;
  name: string;
  address: string;
  zone: string;
}

export interface AppNotification {
  id: string;
  recipientRole: 'Driver' | 'Dispatcher';
  recipientDriverId?: string;
  tripId: string;
  message: string;
  createdAt: string;
  read: boolean;
  kind: 'assignment' | 'accepted' | 'rejected';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export type PageId =
  | 'dispatch-dashboard'
  | 'dispatch-trips'
  | 'schedule-timeline'
  | 'admin-drivers'
  | 'admin-vehicles'
  | 'admin-users'
  | 'admin-locations'
  | 'driver-dashboard'
  | 'driver-history'
  | 'fleet-reports'
  | 'fleet-trips';

export interface AppDataset {
  users: User[];
  drivers: Driver[];
  vehicles: Vehicle[];
  trips: Trip[];
  assignments: Assignment[];
  locations: LocationItem[];
  notifications: AppNotification[];
}
