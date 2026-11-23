import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AppDataset,
  AppNotification,
  Assignment,
  Driver,
  DriverStatus,
  LicenseType,
  LocationItem,
  ToastMessage,
  Trip,
  User,
  UserRole,
  Vehicle,
} from '../types';
import {
  canCancelTrip,
  checkDriverEligibility,
  checkVehicleEligibility,
  getActiveAssignmentForTrip,
  getDefaultPageForRole,
  normalizePhone,
  validateMobileNumber,
  validateStrongPassword,
} from '../utils/businessRules';
import {
  loadDataset,
  loadSavedUserId,
  resetDataset,
  saveCurrentUserId,
  saveDataset,
} from '../utils/storage';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
}

export interface RegisterInput {
  fullName: string;
  phone: string;
  username?: string;
  password: string;
  role: UserRole;
  licenseNo?: string;
  licenseType?: LicenseType;
  licenseExpiry?: string;
}

interface AppContextValue {
  dataset: AppDataset;
  currentUser: User | null;
  activePage: string;
  setActivePage: (page: string) => void;
  login: (
    identifier: string,
    password: string
  ) => { ok: boolean; reason?: 'not_found' | 'wrong_password'; error?: string };
  registerUser: (input: RegisterInput) => { ok: boolean; error?: string };
  logout: () => void;
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  removeToast: (id: string) => void;
  confirmState: ConfirmOptions | null;
  requestConfirm: (options: ConfirmOptions) => void;
  closeConfirm: () => void;
  // Admin CRUD
  saveDriver: (driver: Omit<Driver, 'id'> & { id?: string }) => void;
  deleteDriver: (driverId: string) => void;
  saveVehicle: (vehicle: Omit<Vehicle, 'id'> & { id?: string }) => void;
  deleteVehicle: (vehicleId: string) => void;
  saveUser: (user: Omit<User, 'id'> & { id?: string }) => { ok: boolean; error?: string };
  deleteUser: (userId: string) => void;
  saveLocation: (location: Omit<LocationItem, 'id'> & { id?: string }) => void;
  deleteLocation: (locationId: string) => void;
  resetDemoData: () => void;
  // Dispatcher Actions
  saveTrip: (trip: Omit<Trip, 'id' | 'status'> & { id?: string }) => { ok: boolean; error?: string };
  cancelTrip: (tripId: string) => void;
  assignTrip: (
    tripId: string,
    driverId: string,
    vehicleId: string
  ) => { ok: boolean; error?: string };
  // Driver Actions
  respondToAssignment: (tripId: string, accept: boolean) => void;
  updateTripProgress: (tripId: string, nextStatus: 'Started' | 'Completed') => void;
  toggleDriverAvailability: (driverId: string, status: DriverStatus) => void;
  // Notifications
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getHashPage(): string | null {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return raw || null;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataset, setDataset] = useState<AppDataset>(() => loadDataset());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => loadSavedUserId());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);

  const currentUser = dataset.users.find((u) => u.id === currentUserId) || null;

  const [activePage, setActivePageState] = useState<string>(() => {
    const hash = getHashPage();
    if (hash) return hash;
    const savedId = loadSavedUserId();
    const initialData = loadDataset();
    const foundUser = initialData.users.find((u) => u.id === savedId);
    return foundUser ? getDefaultPageForRole(foundUser.role) : 'dispatch-dashboard';
  });

  // Sync URL hash changes (supports testing direct role-route access control)
  useEffect(() => {
    const onHashChange = () => {
      const hash = getHashPage();
      if (hash) {
        setActivePageState(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setActivePage = useCallback((page: string) => {
    setActivePageState(page);
    window.location.hash = page;
  }, []);

  // Persist dataset changes to localStorage
  useEffect(() => {
    saveDataset(dataset);
  }, [dataset]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const requestConfirm = useCallback((options: ConfirmOptions) => {
    setConfirmState(options);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  const login = useCallback(
    (identifier: string, password: string) => {
      const trimmed = identifier.trim();
      const normalizedInputPhone = normalizePhone(trimmed);

      const matchedUser = dataset.users.find((u) => {
        if (u.username.toLowerCase() === trimmed.toLowerCase()) return true;
        if (normalizedInputPhone.length >= 7 && u.phone) {
          return normalizePhone(u.phone) === normalizedInputPhone;
        }
        return false;
      });

      if (!matchedUser) {
        return {
          ok: false,
          reason: 'not_found' as const,
          error:
            'No existing account found for this username or mobile number. Please sign up below.',
        };
      }

      if (matchedUser.password !== password) {
        return {
          ok: false,
          reason: 'wrong_password' as const,
          error: 'Incorrect password. Please verify your password and try again.',
        };
      }

      setCurrentUserId(matchedUser.id);
      saveCurrentUserId(matchedUser.id);
      const defaultPage = getDefaultPageForRole(matchedUser.role);
      setActivePage(defaultPage);
      addToast('success', `Signed in as ${matchedUser.fullName}`, `Role: ${matchedUser.role}`);
      return { ok: true };
    },
    [dataset.users, setActivePage, addToast]
  );

  const registerUser = useCallback(
    (input: RegisterInput) => {
      if (!input.fullName.trim()) {
        return { ok: false, error: 'Full name is required.' };
      }

      const phoneCheck = validateMobileNumber(input.phone);
      if (!phoneCheck.valid) {
        return { ok: false, error: phoneCheck.error || 'Invalid mobile number.' };
      }

      const duplicatePhone = dataset.users.find(
        (u) => u.phone && normalizePhone(u.phone) === phoneCheck.normalized
      );
      if (duplicatePhone) {
        return {
          ok: false,
          error: 'An account with this mobile number already exists. Please sign in instead.',
        };
      }

      const pwCheck = validateStrongPassword(input.password);
      if (!pwCheck.valid) {
        return { ok: false, error: pwCheck.error || 'Password does not meet security rules.' };
      }

      // Use supplied username or auto-derive a clean unique username
      const baseUsername =
        input.username && input.username.trim()
          ? input.username.trim().toLowerCase().replace(/\s+/g, '')
          : `${input.role.toLowerCase().replace(/\s+/g, '')}_${phoneCheck.normalized.slice(-4)}`;

      const duplicateUsername = dataset.users.find(
        (u) => u.username.toLowerCase() === baseUsername.toLowerCase()
      );
      if (duplicateUsername) {
        return {
          ok: false,
          error: `Username "${baseUsername}" is already taken. Choose another username.`,
        };
      }

      if (input.role === 'Driver') {
        if (!input.licenseNo?.trim() || !input.licenseExpiry) {
          return {
            ok: false,
            error: 'License number and expiry date are required for Driver sign-up.',
          };
        }
      }

      const newUserId = `usr-${Date.now()}`;
      let createdDriver: Driver | undefined;

      if (input.role === 'Driver') {
        createdDriver = {
          id: `drv-${Date.now()}`,
          name: input.fullName.trim(),
          phone: input.phone.trim(),
          licenseNo: input.licenseNo!.trim().toUpperCase(),
          licenseExpiry: input.licenseExpiry!,
          licenseType: input.licenseType || 'Car',
          status: 'Available',
        };
      }

      const newUser: User = {
        id: newUserId,
        username: baseUsername,
        phone: phoneCheck.normalized,
        password: input.password,
        role: input.role,
        fullName: input.fullName.trim(),
        driverId: createdDriver?.id,
      };

      setDataset((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        drivers: createdDriver ? [createdDriver, ...prev.drivers] : prev.drivers,
      }));

      setCurrentUserId(newUser.id);
      saveCurrentUserId(newUser.id);
      setActivePage(getDefaultPageForRole(newUser.role));
      addToast(
        'success',
        `Welcome, ${newUser.fullName}`,
        `${newUser.role} account created and signed in.`
      );
      return { ok: true };
    },
    [dataset.users, setActivePage, addToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    saveCurrentUserId(null);
    window.location.hash = '';
    addToast('info', 'Signed out', 'Your session has been closed.');
  }, [addToast]);

  // Admin: Drivers CRUD
  const saveDriver = useCallback(
    (driverInput: Omit<Driver, 'id'> & { id?: string }) => {
      setDataset((prev) => {
        if (driverInput.id) {
          return {
            ...prev,
            drivers: prev.drivers.map((d) =>
              d.id === driverInput.id ? { ...driverInput, id: driverInput.id } : d
            ),
          };
        }
        const newDriver: Driver = {
          ...driverInput,
          id: `drv-${Date.now()}`,
        };
        return { ...prev, drivers: [newDriver, ...prev.drivers] };
      });
      addToast(
        'success',
        driverInput.id ? 'Driver updated' : 'Driver added',
        driverInput.name
      );
    },
    [addToast]
  );

  const deleteDriver = useCallback(
    (driverId: string) => {
      const hasCommittedTrip = dataset.assignments.some((a) => {
        if (a.driverId !== driverId || a.response === 'Rejected') return false;
        const trip = dataset.trips.find((t) => t.id === a.tripId);
        return trip && (trip.status === 'Assigned' || trip.status === 'Accepted' || trip.status === 'Started');
      });

      if (hasCommittedTrip) {
        addToast(
          'error',
          'Cannot delete driver',
          'This driver is currently assigned to an active or upcoming trip.'
        );
        return;
      }

      setDataset((prev) => ({
        ...prev,
        drivers: prev.drivers.filter((d) => d.id !== driverId),
      }));
      addToast('success', 'Driver removed');
    },
    [dataset.assignments, dataset.trips, addToast]
  );

  // Admin: Vehicles CRUD
  const saveVehicle = useCallback(
    (vehicleInput: Omit<Vehicle, 'id'> & { id?: string }) => {
      setDataset((prev) => {
        if (vehicleInput.id) {
          return {
            ...prev,
            vehicles: prev.vehicles.map((v) =>
              v.id === vehicleInput.id ? { ...vehicleInput, id: vehicleInput.id } : v
            ),
          };
        }
        const newVehicle: Vehicle = {
          ...vehicleInput,
          id: `veh-${Date.now()}`,
        };
        return { ...prev, vehicles: [newVehicle, ...prev.vehicles] };
      });
      addToast(
        'success',
        vehicleInput.id ? 'Vehicle updated' : 'Vehicle added',
        vehicleInput.regNo
      );
    },
    [addToast]
  );

  const deleteVehicle = useCallback(
    (vehicleId: string) => {
      const hasCommittedTrip = dataset.assignments.some((a) => {
        if (a.vehicleId !== vehicleId || a.response === 'Rejected') return false;
        const trip = dataset.trips.find((t) => t.id === a.tripId);
        return trip && (trip.status === 'Assigned' || trip.status === 'Accepted' || trip.status === 'Started');
      });

      if (hasCommittedTrip) {
        addToast(
          'error',
          'Cannot delete vehicle',
          'This vehicle is assigned to an active or upcoming trip.'
        );
        return;
      }

      setDataset((prev) => ({
        ...prev,
        vehicles: prev.vehicles.filter((v) => v.id !== vehicleId),
      }));
      addToast('success', 'Vehicle removed');
    },
    [dataset.assignments, dataset.trips, addToast]
  );

  // Admin: Users CRUD
  const saveUser = useCallback(
    (userInput: Omit<User, 'id'> & { id?: string }) => {
      const duplicate = dataset.users.find(
        (u) =>
          u.username.toLowerCase() === userInput.username.trim().toLowerCase() &&
          u.id !== userInput.id
      );
      if (duplicate) {
        return { ok: false, error: `Username "${userInput.username}" already exists.` };
      }

      let normalizedPhone: string | undefined = userInput.phone;
      if (userInput.phone && userInput.phone.trim()) {
        const phoneCheck = validateMobileNumber(userInput.phone);
        if (!phoneCheck.valid) {
          return { ok: false, error: phoneCheck.error || 'Invalid mobile number.' };
        }
        const dupPhone = dataset.users.find(
          (u) =>
            u.phone &&
            normalizePhone(u.phone) === phoneCheck.normalized &&
            u.id !== userInput.id
        );
        if (dupPhone) {
          return { ok: false, error: 'Another account already uses this mobile number.' };
        }
        normalizedPhone = phoneCheck.normalized;
      }

      const pwCheck = validateStrongPassword(userInput.password);
      if (!pwCheck.valid) {
        return { ok: false, error: pwCheck.error || 'Password is not strong enough.' };
      }

      setDataset((prev) => {
        const nextRecord = { ...userInput, phone: normalizedPhone };
        if (userInput.id) {
          return {
            ...prev,
            users: prev.users.map((u) =>
              u.id === userInput.id ? { ...nextRecord, id: userInput.id } : u
            ),
          };
        }
        const newUser: User = {
          ...nextRecord,
          id: `usr-${Date.now()}`,
        };
        return { ...prev, users: [newUser, ...prev.users] };
      });
      addToast('success', userInput.id ? 'User updated' : 'User created', userInput.username);
      return { ok: true };
    },
    [dataset.users, addToast]
  );

  const deleteUser = useCallback(
    (userId: string) => {
      if (currentUser?.id === userId) {
        addToast('error', 'Action blocked', 'You cannot delete the currently signed-in account.');
        return;
      }
      setDataset((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
      }));
      addToast('success', 'User deleted');
    },
    [currentUser, addToast]
  );

  // Admin: Locations CRUD
  const saveLocation = useCallback(
    (locInput: Omit<LocationItem, 'id'> & { id?: string }) => {
      setDataset((prev) => {
        if (locInput.id) {
          return {
            ...prev,
            locations: prev.locations.map((l) =>
              l.id === locInput.id ? { ...locInput, id: locInput.id } : l
            ),
          };
        }
        const newLoc: LocationItem = { ...locInput, id: `loc-${Date.now()}` };
        return { ...prev, locations: [newLoc, ...prev.locations] };
      });
      addToast('success', locInput.id ? 'Location updated' : 'Location added', locInput.name);
    },
    [addToast]
  );

  const deleteLocation = useCallback(
    (locationId: string) => {
      setDataset((prev) => ({
        ...prev,
        locations: prev.locations.filter((l) => l.id !== locationId),
      }));
      addToast('success', 'Location removed');
    },
    [addToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetDataset();
    setDataset(fresh);
    // Keep current user signed in if they still exist in fresh seed data
    if (currentUser) {
      const matchingFresh = fresh.users.find((u) => u.username === currentUser.username);
      if (matchingFresh) {
        setCurrentUserId(matchingFresh.id);
        saveCurrentUserId(matchingFresh.id);
      } else {
        setCurrentUserId(null);
        saveCurrentUserId(null);
      }
    }
    addToast('info', 'Demo data reset', 'All drivers, vehicles, trips, and logs restored to defaults.');
  }, [currentUser, addToast]);

  // Dispatcher: Create / Edit Trip
  const saveTrip = useCallback(
    (tripInput: Omit<Trip, 'id' | 'status'> & { id?: string }) => {
      if (tripInput.pickup.trim().toLowerCase() === tripInput.drop.trim().toLowerCase()) {
        return { ok: false, error: 'Pickup and drop-off locations must be different.' };
      }
      if (tripInput.startTime >= tripInput.endTime) {
        return { ok: false, error: 'End time must be later than start time.' };
      }
      if (tripInput.passengers < 1) {
        return { ok: false, error: 'Passenger count must be at least 1.' };
      }

      if (tripInput.id) {
        const existing = dataset.trips.find((t) => t.id === tripInput.id);
        if (!existing) return { ok: false, error: 'Trip not found.' };

        // Check if editing time/vehicleType invalidates an existing active assignment
        const activeAssign = getActiveAssignmentForTrip(existing.id, dataset.assignments);
        if (activeAssign) {
          const updatedCandidate: Trip = { ...existing, ...tripInput };
          const driver = dataset.drivers.find((d) => d.id === activeAssign.driverId);
          const vehicle = dataset.vehicles.find((v) => v.id === activeAssign.vehicleId);
          if (driver) {
            const drvCheck = checkDriverEligibility(
              driver,
              updatedCandidate,
              dataset.trips,
              dataset.assignments
            );
            if (!drvCheck.eligible) {
              return {
                ok: false,
                error: `Updated schedule conflicts with assigned driver ${driver.name}: ${drvCheck.reasons[0]}`,
              };
            }
          }
          if (vehicle) {
            const vehCheck = checkVehicleEligibility(
              vehicle,
              updatedCandidate,
              dataset.trips,
              dataset.assignments
            );
            if (!vehCheck.eligible) {
              return {
                ok: false,
                error: `Updated trip conflicts with assigned vehicle ${vehicle.regNo}: ${vehCheck.reasons[0]}`,
              };
            }
          }
        }

        setDataset((prev) => ({
          ...prev,
          trips: prev.trips.map((t) =>
            t.id === tripInput.id ? { ...t, ...tripInput, id: tripInput.id! } : t
          ),
        }));
        addToast('success', 'Trip updated', `${tripInput.id} saved.`);
        return { ok: true };
      }

      const maxNum = dataset.trips.reduce((max, t) => {
        const parsed = parseInt(t.id.replace('TRP-', ''), 10);
        return Number.isNaN(parsed) ? max : Math.max(max, parsed);
      }, 1000);
      const newId = `TRP-${maxNum + 1}`;
      const newTrip: Trip = {
        ...tripInput,
        id: newId,
        status: 'Created',
      };

      setDataset((prev) => ({
        ...prev,
        trips: [newTrip, ...prev.trips],
      }));
      addToast('success', 'Trip request created', `${newId} is ready for driver assignment.`);
      return { ok: true };
    },
    [dataset.trips, dataset.assignments, dataset.drivers, dataset.vehicles, addToast]
  );

  // Dispatcher: Cancel Trip (only before Started)
  const cancelTrip = useCallback(
    (tripId: string) => {
      const trip = dataset.trips.find((t) => t.id === tripId);
      if (!trip) return;
      if (!canCancelTrip(trip.status)) {
        addToast(
          'error',
          'Cannot cancel trip',
          `Trips in "${trip.status}" stage cannot be cancelled.`
        );
        return;
      }

      setDataset((prev) => ({
        ...prev,
        trips: prev.trips.map((t) => (t.id === tripId ? { ...t, status: 'Cancelled' } : t)),
      }));
      addToast('info', 'Trip cancelled', `${tripId} has been cancelled and resources freed.`);
    },
    [dataset.trips, addToast]
  );

  // Dispatcher: Assign / Reassign Driver & Vehicle with strict conflict checking
  const assignTrip = useCallback(
    (tripId: string, driverId: string, vehicleId: string) => {
      const trip = dataset.trips.find((t) => t.id === tripId);
      const driver = dataset.drivers.find((d) => d.id === driverId);
      const vehicle = dataset.vehicles.find((v) => v.id === vehicleId);

      if (!trip || !driver || !vehicle) {
        return { ok: false, error: 'Selected trip, driver, or vehicle could not be found.' };
      }

      if (trip.status === 'Started' || trip.status === 'Completed' || trip.status === 'Cancelled') {
        return {
          ok: false,
          error: `Cannot assign a trip that is already "${trip.status}".`,
        };
      }

      const driverCheck = checkDriverEligibility(
        driver,
        trip,
        dataset.trips,
        dataset.assignments
      );
      if (!driverCheck.eligible) {
        return {
          ok: false,
          error: `Driver conflict for ${driver.name}: ${driverCheck.reasons.join(' · ')}`,
        };
      }

      const vehicleCheck = checkVehicleEligibility(
        vehicle,
        trip,
        dataset.trips,
        dataset.assignments
      );
      if (!vehicleCheck.eligible) {
        return {
          ok: false,
          error: `Vehicle conflict for ${vehicle.regNo}: ${vehicleCheck.reasons.join(' · ')}`,
        };
      }

      const newAssignment: Assignment = {
        id: `ASN-${Date.now()}`,
        tripId: trip.id,
        driverId: driver.id,
        vehicleId: vehicle.id,
        assignedAt: new Date().toISOString(),
        response: 'Pending',
      };

      const notification: AppNotification = {
        id: `NTF-${Date.now()}`,
        recipientRole: 'Driver',
        recipientDriverId: driver.id,
        tripId: trip.id,
        message: `New trip ${trip.id} assigned: ${trip.pickup} to ${trip.drop} on ${trip.date} (${trip.startTime}–${trip.endTime}) with ${vehicle.regNo}.`,
        createdAt: new Date().toISOString(),
        read: false,
        kind: 'assignment',
      };

      setDataset((prev) => {
        // Supersede any previous non-rejected assignment on reassignment
        const updatedAssignments = prev.assignments.map((a) =>
          a.tripId === trip.id && a.response !== 'Rejected'
            ? { ...a, response: 'Rejected' as const }
            : a
        );
        return {
          ...prev,
          trips: prev.trips.map((t) => (t.id === trip.id ? { ...t, status: 'Assigned' } : t)),
          assignments: [...updatedAssignments, newAssignment],
          notifications: [notification, ...prev.notifications],
        };
      });

      addToast(
        'success',
        'Driver assigned',
        `${driver.name} (${vehicle.regNo}) assigned to ${trip.id}.`
      );
      return { ok: true };
    },
    [dataset.trips, dataset.drivers, dataset.vehicles, dataset.assignments, addToast]
  );

  // Driver: Accept or Reject Assignment
  const respondToAssignment = useCallback(
    (tripId: string, accept: boolean) => {
      const trip = dataset.trips.find((t) => t.id === tripId);
      const activeAssign = getActiveAssignmentForTrip(tripId, dataset.assignments);
      if (!trip || !activeAssign) return;

      const driver = dataset.drivers.find((d) => d.id === activeAssign.driverId);
      const driverName = driver?.name || 'Driver';

      const notification: AppNotification = {
        id: `NTF-${Date.now()}`,
        recipientRole: 'Dispatcher',
        tripId: trip.id,
        message: accept
          ? `${driverName} accepted trip ${trip.id} (${trip.pickup} to ${trip.drop}).`
          : `${driverName} rejected trip ${trip.id} (${trip.pickup} to ${trip.drop}). Returned to Created for reassignment.`,
        createdAt: new Date().toISOString(),
        read: false,
        kind: accept ? 'accepted' : 'rejected',
      };

      setDataset((prev) => ({
        ...prev,
        trips: prev.trips.map((t) =>
          t.id === tripId ? { ...t, status: accept ? 'Accepted' : 'Created' } : t
        ),
        assignments: prev.assignments.map((a) =>
          a.id === activeAssign.id ? { ...a, response: accept ? 'Accepted' : 'Rejected' } : a
        ),
        notifications: [notification, ...prev.notifications],
      }));

      addToast(
        accept ? 'success' : 'info',
        accept ? 'Trip accepted' : 'Trip rejected',
        accept
          ? `${tripId} is confirmed. You can start the trip at ${trip.startTime}.`
          : `${tripId} has been returned to the dispatcher queue.`
      );
    },
    [dataset.trips, dataset.assignments, dataset.drivers, addToast]
  );

  // Driver: Start or Complete Trip
  const updateTripProgress = useCallback(
    (tripId: string, nextStatus: 'Started' | 'Completed') => {
      const trip = dataset.trips.find((t) => t.id === tripId);
      if (!trip) return;

      if (nextStatus === 'Started' && trip.status !== 'Accepted') {
        addToast('error', 'Invalid transition', 'Only an accepted trip can be started.');
        return;
      }
      if (nextStatus === 'Completed' && trip.status !== 'Started') {
        addToast('error', 'Invalid transition', 'Only a started trip can be marked completed.');
        return;
      }

      setDataset((prev) => ({
        ...prev,
        trips: prev.trips.map((t) => (t.id === tripId ? { ...t, status: nextStatus } : t)),
      }));

      addToast(
        'success',
        nextStatus === 'Started' ? 'Trip started' : 'Trip completed',
        `${tripId} status updated to ${nextStatus}.`
      );
    },
    [dataset.trips, addToast]
  );

  // Driver: Toggle Availability (Available / On Leave)
  const toggleDriverAvailability = useCallback(
    (driverId: string, status: DriverStatus) => {
      setDataset((prev) => ({
        ...prev,
        drivers: prev.drivers.map((d) => (d.id === driverId ? { ...d, status } : d)),
      }));
      addToast('success', 'Availability updated', `Your status is now "${status}".`);
    },
    [addToast]
  );

  // Notifications
  const markNotificationRead = useCallback((notificationId: string) => {
    setDataset((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setDataset((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => {
        if (currentUser.role === 'Dispatcher' && n.recipientRole === 'Dispatcher') {
          return { ...n, read: true };
        }
        if (
          currentUser.role === 'Driver' &&
          n.recipientRole === 'Driver' &&
          n.recipientDriverId === currentUser.driverId
        ) {
          return { ...n, read: true };
        }
        return n;
      }),
    }));
  }, [currentUser]);

  return (
    <AppContext.Provider
      value={{
        dataset,
        currentUser,
        activePage,
        setActivePage,
        login,
        registerUser,
        logout,
        toasts,
        addToast,
        removeToast,
        confirmState,
        requestConfirm,
        closeConfirm,
        saveDriver,
        deleteDriver,
        saveVehicle,
        deleteVehicle,
        saveUser,
        deleteUser,
        saveLocation,
        deleteLocation,
        resetDemoData,
        saveTrip,
        cancelTrip,
        assignTrip,
        respondToAssignment,
        updateTripProgress,
        toggleDriverAvailability,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
