import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  Driver,
  DriverStatus,
  LicenseType,
  LocationItem,
  User,
  UserRole,
  Vehicle,
  VehicleStatus,
  VehicleType,
} from '../../types';
import { isLicenseValid } from '../../utils/businessRules';
import { StatusBadge } from '../ui/StatusBadge';

interface AdminDashboardProps {
  section: 'drivers' | 'vehicles' | 'users' | 'locations';
}

/**
 * Admin workspace supporting full CRUD for Drivers, Vehicles, Users, Locations, and Demo Data Reset.
 */
export const AdminDashboard: React.FC<AdminDashboardProps> = ({ section }) => {
  const {
    dataset,
    saveDriver,
    deleteDriver,
    saveVehicle,
    deleteVehicle,
    saveUser,
    deleteUser,
    saveLocation,
    deleteLocation,
    resetDemoData,
    requestConfirm,
  } = useApp();

  const [search, setSearch] = useState('');

  // Modal states
  const [driverModal, setDriverModal] = useState<{ open: boolean; item?: Driver }>({
    open: false,
  });
  const [vehicleModal, setVehicleModal] = useState<{ open: boolean; item?: Vehicle }>({
    open: false,
  });
  const [userModal, setUserModal] = useState<{ open: boolean; item?: User }>({
    open: false,
  });
  const [locationModal, setLocationModal] = useState<{ open: boolean; item?: LocationItem }>({
    open: false,
  });

  const filteredDrivers = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return dataset.drivers;
    return dataset.drivers.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.licenseNo.toLowerCase().includes(q) ||
        d.licenseType.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q)
    );
  }, [dataset.drivers, search]);

  const filteredVehicles = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return dataset.vehicles;
    return dataset.vehicles.filter(
      (v) =>
        v.regNo.toLowerCase().includes(q) ||
        v.type.toLowerCase().includes(q) ||
        v.status.toLowerCase().includes(q)
    );
  }, [dataset.vehicles, search]);

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return dataset.users;
    return dataset.users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [dataset.users, search]);

  const filteredLocations = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return dataset.locations;
    return dataset.locations.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.address.toLowerCase().includes(q) ||
        l.zone.toLowerCase().includes(q)
    );
  }, [dataset.locations, search]);

  const handleResetDemo = () => {
    requestConfirm({
      title: 'Reset all demo data?',
      message:
        'This restores the initial 8 drivers, 6 vehicles, 12 trips, users, locations, and notifications in localStorage. Any custom changes will be lost.',
      confirmLabel: 'Reset Demo Data',
      tone: 'danger',
      onConfirm: resetDemoData,
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${section}...`}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {section === 'locations' && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset demo data</span>
            </button>
          )}

          {section === 'drivers' && (
            <button
              type="button"
              onClick={() => setDriverModal({ open: true })}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Driver</span>
            </button>
          )}
          {section === 'vehicles' && (
            <button
              type="button"
              onClick={() => setVehicleModal({ open: true })}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Vehicle</span>
            </button>
          )}
          {section === 'users' && (
            <button
              type="button"
              onClick={() => setUserModal({ open: true })}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add User</span>
            </button>
          )}
          {section === 'locations' && (
            <button
              type="button"
              onClick={() => setLocationModal({ open: true })}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Location</span>
            </button>
          )}
        </div>
      </div>

      {/* DRIVERS TABLE */}
      {section === 'drivers' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Driver Name</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">License No.</th>
                  <th className="py-3 px-4">License Type</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredDrivers.map((drv) => {
                  const expired = !isLicenseValid(drv.licenseExpiry);
                  return (
                    <tr key={drv.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {drv.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {drv.phone}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                        {drv.licenseNo}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                        {drv.licenseType}
                      </td>
                      <td className="py-3 px-4 text-xs tabular-nums whitespace-nowrap">
                        <span className={expired ? 'text-rose-700 font-semibold' : 'text-slate-700'}>
                          {drv.licenseExpiry} {expired ? '(Expired)' : ''}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={drv.status} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDriverModal({ open: true, item: drv })}
                            aria-label={`Edit ${drv.name}`}
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: `Delete driver ${drv.name}?`,
                                message:
                                  'This removes the driver from the active directory. Drivers on active trips cannot be removed.',
                                confirmLabel: 'Delete Driver',
                                tone: 'danger',
                                onConfirm: () => deleteDriver(drv.id),
                              })
                            }
                            aria-label={`Delete ${drv.name}`}
                            className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredDrivers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      No drivers match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VEHICLES TABLE */}
      {section === 'vehicles' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Registration No.</th>
                  <th className="py-3 px-4">Vehicle Type</th>
                  <th className="py-3 px-4">Capacity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredVehicles.map((veh) => (
                  <tr key={veh.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900">
                      {veh.regNo}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-800">{veh.type}</td>
                    <td className="py-3 px-4 text-xs text-slate-700 tabular-nums">
                      {veh.capacity} seats
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={veh.status} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setVehicleModal({ open: true, item: veh })}
                          aria-label={`Edit ${veh.regNo}`}
                          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: `Delete vehicle ${veh.regNo}?`,
                              message:
                                'Vehicles assigned to active trips cannot be removed.',
                              confirmLabel: 'Delete Vehicle',
                              tone: 'danger',
                              onConfirm: () => deleteVehicle(veh.id),
                            })
                          }
                          aria-label={`Delete ${veh.regNo}`}
                          className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredVehicles.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                      No vehicles match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS TABLE */}
      {section === 'users' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Mobile Number</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Linked Driver Profile</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredUsers.map((usr) => {
                  const linkedDriver = usr.driverId
                    ? dataset.drivers.find((d) => d.id === usr.driverId)
                    : undefined;
                  return (
                    <tr key={usr.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-medium text-slate-900">{usr.fullName}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">
                        {usr.username}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                        {usr.phone || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-800">{usr.role}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {linkedDriver ? linkedDriver.name : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setUserModal({ open: true, item: usr })}
                            aria-label={`Edit ${usr.username}`}
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: `Delete user "${usr.username}"?`,
                                message: 'This user account will no longer be able to sign in.',
                                confirmLabel: 'Delete User',
                                tone: 'danger',
                                onConfirm: () => deleteUser(usr.id),
                              })
                            }
                            aria-label={`Delete ${usr.username}`}
                            className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LOCATIONS TABLE + RESET DEMO SECTION */}
      {section === 'locations' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Location Name</th>
                    <th className="py-3 px-4">Street Address</th>
                    <th className="py-3 px-4">Dispatch Zone</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredLocations.map((loc) => (
                    <tr key={loc.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-medium text-slate-900">{loc.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{loc.address}</td>
                      <td className="py-3 px-4 text-xs text-slate-700">{loc.zone}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setLocationModal({ open: true, item: loc })}
                            aria-label={`Edit ${loc.name}`}
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: `Remove location "${loc.name}"?`,
                                message:
                                  'This removes the location from dispatcher quick-pick suggestions.',
                                confirmLabel: 'Remove Location',
                                tone: 'danger',
                                onConfirm: () => deleteLocation(loc.id),
                              })
                            }
                            aria-label={`Delete ${loc.name}`}
                            className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredLocations.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-sm text-slate-500">
                        No locations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Driver Form Modal */}
      {driverModal.open && (
        <DriverFormModal
          driver={driverModal.item}
          onClose={() => setDriverModal({ open: false })}
          onSave={(d) => {
            saveDriver(d);
            setDriverModal({ open: false });
          }}
        />
      )}

      {/* Vehicle Form Modal */}
      {vehicleModal.open && (
        <VehicleFormModal
          vehicle={vehicleModal.item}
          onClose={() => setVehicleModal({ open: false })}
          onSave={(v) => {
            saveVehicle(v);
            setVehicleModal({ open: false });
          }}
        />
      )}

      {/* User Form Modal */}
      {userModal.open && (
        <UserFormModal
          user={userModal.item}
          drivers={dataset.drivers}
          onClose={() => setUserModal({ open: false })}
          onSave={saveUser}
        />
      )}

      {/* Location Form Modal */}
      {locationModal.open && (
        <LocationFormModal
          location={locationModal.item}
          onClose={() => setLocationModal({ open: false })}
          onSave={(l) => {
            saveLocation(l);
            setLocationModal({ open: false });
          }}
        />
      )}
    </div>
  );
};

/* ---------- Sub-modals for Admin CRUD ---------- */

const DriverFormModal: React.FC<{
  driver?: Driver;
  onClose: () => void;
  onSave: (d: Omit<Driver, 'id'> & { id?: string }) => void;
}> = ({ driver, onClose, onSave }) => {
  const [name, setName] = useState(driver?.name || '');
  const [phone, setPhone] = useState(driver?.phone || '');
  const [licenseNo, setLicenseNo] = useState(driver?.licenseNo || '');
  const [licenseExpiry, setLicenseExpiry] = useState(driver?.licenseExpiry || '2027-12-31');
  const [licenseType, setLicenseType] = useState<LicenseType>(driver?.licenseType || 'Car');
  const [status, setStatus] = useState<DriverStatus>(driver?.status || 'Available');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !licenseNo.trim() || !licenseExpiry) {
      setError('All driver fields are required.');
      return;
    }
    onSave({
      id: driver?.id,
      name: name.trim(),
      phone: phone.trim(),
      licenseNo: licenseNo.trim(),
      licenseExpiry,
      licenseType,
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            {driver ? 'Edit Driver' : 'Add Driver'}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">License No.</label>
              <input
                type="text"
                value={licenseNo}
                onChange={(e) => setLicenseNo(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                License Expiry
              </label>
              <input
                type="date"
                value={licenseExpiry}
                onChange={(e) => setLicenseExpiry(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                License Type
              </label>
              <select
                value={licenseType}
                onChange={(e) => setLicenseType(e.target.value as LicenseType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Car">Car (Sedan/SUV)</option>
                <option value="Van">Van</option>
                <option value="Bus">Bus</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DriverStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Available">Available</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Save Driver
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const VehicleFormModal: React.FC<{
  vehicle?: Vehicle;
  onClose: () => void;
  onSave: (v: Omit<Vehicle, 'id'> & { id?: string }) => void;
}> = ({ vehicle, onClose, onSave }) => {
  const [regNo, setRegNo] = useState(vehicle?.regNo || '');
  const [type, setType] = useState<VehicleType>(vehicle?.type || 'Sedan');
  const [capacity, setCapacity] = useState<number>(vehicle?.capacity || 4);
  const [status, setStatus] = useState<VehicleStatus>(vehicle?.status || 'Active');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regNo.trim() || capacity < 1) {
      setError('Registration number and valid capacity are required.');
      return;
    }
    onSave({
      id: vehicle?.id,
      regNo: regNo.trim().toUpperCase(),
      type,
      capacity,
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            {vehicle ? 'Edit Vehicle' : 'Add Vehicle'}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Registration Number
            </label>
            <input
              type="text"
              value={regNo}
              onChange={(e) => setRegNo(e.target.value)}
              placeholder="e.g. FLT-5010"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as VehicleType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Van">Van</option>
                <option value="Bus">Bus</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Capacity</label>
              <input
                type="number"
                min={1}
                max={80}
                value={capacity}
                onChange={(e) => setCapacity(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as VehicleStatus)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Active">Active</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Save Vehicle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const UserFormModal: React.FC<{
  user?: User;
  drivers: Driver[];
  onClose: () => void;
  onSave: (u: Omit<User, 'id'> & { id?: string }) => { ok: boolean; error?: string };
}> = ({ user, drivers, onClose, onSave }) => {
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [password, setPassword] = useState(user?.password || '');
  const [role, setRole] = useState<UserRole>(user?.role || 'Dispatcher');
  const [driverId, setDriverId] = useState(user?.driverId || drivers[0]?.id || '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim() || !phone.trim() || !password) {
      setError('Full name, username, mobile number, and strong password are required.');
      return;
    }
    const res = onSave({
      id: user?.id,
      fullName: fullName.trim(),
      username: username.trim(),
      phone: phone.trim(),
      password,
      role,
      driverId: role === 'Driver' ? driverId : undefined,
    });
    if (!res.ok) {
      setError(res.error || 'Could not save user.');
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            {user ? 'Edit User Account' : 'Add User Account'}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10–15 digits"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password (4+ digits, 2+ letters, 1+ symbol)
              </label>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="e.g. User@1234"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Admin">Admin</option>
              <option value="Dispatcher">Dispatcher</option>
              <option value="Fleet Manager">Fleet Manager</option>
              <option value="Driver">Driver</option>
            </select>
          </div>
          {role === 'Driver' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Linked Driver Profile
              </label>
              <select
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.licenseType})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Save User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const LocationFormModal: React.FC<{
  location?: LocationItem;
  onClose: () => void;
  onSave: (l: Omit<LocationItem, 'id'> & { id?: string }) => void;
}> = ({ location, onClose, onSave }) => {
  const [name, setName] = useState(location?.name || '');
  const [address, setAddress] = useState(location?.address || '');
  const [zone, setZone] = useState(location?.zone || '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim() || !zone.trim()) {
      setError('Location name, address, and zone are required.');
      return;
    }
    onSave({
      id: location?.id,
      name: name.trim(),
      address: address.trim(),
      zone: zone.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            {location ? 'Edit Location' : 'Add Location'}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Location Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. South Cargo Terminal"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Dispatch Zone</label>
            <input
              type="text"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="e.g. Downtown"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Save Location
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
