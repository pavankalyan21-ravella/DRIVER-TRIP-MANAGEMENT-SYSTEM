import { AppDataset } from '../types';

/**
 * Helper to generate YYYY-MM-DD dates offset from the user's current local date
 * so seeded trips and schedules always appear live in "Today's Trips" and timeline views.
 */
export function getRelativeDate(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createSeedData(): AppDataset {
  const today = getRelativeDate(0);
  const tomorrow = getRelativeDate(1);
  const yesterday = getRelativeDate(-1);
  const twoDaysAgo = getRelativeDate(-2);
  const threeDaysAgo = getRelativeDate(-3);

  const futureExpiry1 = getRelativeDate(420);
  const futureExpiry2 = getRelativeDate(280);
  const futureExpiry3 = getRelativeDate(610);
  const futureExpiry4 = getRelativeDate(190);
  const futureExpiry5 = getRelativeDate(540);
  const expiredDate = getRelativeDate(-15); // Deliberately expired for rule demonstration

  const drivers = [
    {
      id: 'drv-1',
      name: 'Marcus Vance',
      phone: '+1 (555) 234-8811',
      licenseNo: 'DL-884210',
      licenseExpiry: futureExpiry1,
      licenseType: 'Car' as const,
      status: 'Available' as const,
    },
    {
      id: 'drv-2',
      name: 'Elena Rostova',
      phone: '+1 (555) 391-4420',
      licenseNo: 'DL-772904',
      licenseExpiry: futureExpiry2,
      licenseType: 'Van' as const,
      status: 'Available' as const,
    },
    {
      id: 'drv-3',
      name: 'David Okonkwo',
      phone: '+1 (555) 618-9034',
      licenseNo: 'DL-991452',
      licenseExpiry: futureExpiry3,
      licenseType: 'Bus' as const,
      status: 'Available' as const,
    },
    {
      id: 'drv-4',
      name: 'Sophia Chen',
      phone: '+1 (555) 482-1193',
      licenseNo: 'DL-663018',
      licenseExpiry: futureExpiry4,
      licenseType: 'Car' as const,
      status: 'Available' as const,
    },
    {
      id: 'drv-5',
      name: 'Carlos Mendez',
      phone: '+1 (555) 740-5529',
      licenseNo: 'DL-550192',
      licenseExpiry: futureExpiry5,
      licenseType: 'Van' as const,
      status: 'Available' as const,
    },
    {
      id: 'drv-6',
      name: 'Hannah Lindqvist',
      phone: '+1 (555) 812-3307',
      licenseNo: 'DL-449081',
      licenseExpiry: futureExpiry1,
      licenseType: 'Bus' as const,
      status: 'On Leave' as const,
    },
    {
      id: 'drv-7',
      name: 'Tariq Al-Mansoor',
      phone: '+1 (555) 904-6712',
      licenseNo: 'DL-338174',
      licenseExpiry: expiredDate, // Expired license blocks assignment
      licenseType: 'Car' as const,
      status: 'Available' as const,
    },
    {
      id: 'drv-8',
      name: 'Claire Beaumont',
      phone: '+1 (555) 329-7845',
      licenseNo: 'DL-227940',
      licenseExpiry: futureExpiry2,
      licenseType: 'Van' as const,
      status: 'Inactive' as const,
    },
  ];

  const vehicles = [
    {
      id: 'veh-1',
      regNo: 'FLT-1042',
      type: 'Sedan' as const,
      capacity: 4,
      status: 'Active' as const,
    },
    {
      id: 'veh-2',
      regNo: 'FLT-2088',
      type: 'SUV' as const,
      capacity: 6,
      status: 'Active' as const,
    },
    {
      id: 'veh-3',
      regNo: 'FLT-3015',
      type: 'Van' as const,
      capacity: 12,
      status: 'Active' as const,
    },
    {
      id: 'veh-4',
      regNo: 'FLT-3091',
      type: 'Van' as const,
      capacity: 14,
      status: 'Active' as const,
    },
    {
      id: 'veh-5',
      regNo: 'FLT-4050',
      type: 'Bus' as const,
      capacity: 36,
      status: 'Active' as const,
    },
    {
      id: 'veh-6',
      regNo: 'FLT-1120',
      type: 'Sedan' as const,
      capacity: 4,
      status: 'Maintenance' as const,
    },
  ];

  const users = [
    {
      id: 'usr-1',
      username: 'admin',
      phone: '9876500001',
      password: 'Admin@1234',
      role: 'Admin' as const,
      fullName: 'Evelyn Brooks',
    },
    {
      id: 'usr-2',
      username: 'dispatcher',
      phone: '9876500002',
      password: 'Disp@1234',
      role: 'Dispatcher' as const,
      fullName: 'Julian Mercer',
    },
    {
      id: 'usr-3',
      username: 'fleet',
      phone: '9876500003',
      password: 'Fleet@1234',
      role: 'Fleet Manager' as const,
      fullName: 'Nadia Patel',
    },
    {
      id: 'usr-4',
      username: 'driver1',
      phone: '5552348811',
      password: 'Drv1@1234',
      role: 'Driver' as const,
      fullName: 'Marcus Vance',
      driverId: 'drv-1',
    },
    {
      id: 'usr-5',
      username: 'driver2',
      phone: '5553914420',
      password: 'Drv2@1234',
      role: 'Driver' as const,
      fullName: 'Elena Rostova',
      driverId: 'drv-2',
    },
  ];

  const locations = [
    {
      id: 'loc-1',
      name: 'Airport Terminal 1',
      address: '100 Aviation Way, Departures Curb',
      zone: 'West Corridor',
    },
    {
      id: 'loc-2',
      name: 'Central Rail Station',
      address: '450 Union Plaza, Gate B',
      zone: 'Downtown',
    },
    {
      id: 'loc-3',
      name: 'Northside Tech Park',
      address: '1200 Innovation Blvd, Bldg 4',
      zone: 'North Hub',
    },
    {
      id: 'loc-4',
      name: 'Harbor Logistics Center',
      address: '88 Pier Road, Berth 6',
      zone: 'Port District',
    },
    {
      id: 'loc-5',
      name: 'Downtown Financial Plaza',
      address: '210 Market Street, Main Lobby',
      zone: 'Downtown',
    },
    {
      id: 'loc-6',
      name: 'Westside Medical Center',
      address: '740 Oakridge Ave, Outpatient Wing',
      zone: 'West Corridor',
    },
    {
      id: 'loc-7',
      name: 'Convention Center East',
      address: '500 Exhibition Drive, Hall C',
      zone: 'East District',
    },
    {
      id: 'loc-8',
      name: 'University Campus Gate',
      address: '300 College Parkway, South Gate',
      zone: 'Midtown',
    },
  ];

  const trips = [
    {
      id: 'TRP-1001',
      pickup: 'Airport Terminal 1',
      drop: 'Downtown Financial Plaza',
      date: today,
      startTime: '08:00',
      endTime: '09:30',
      vehicleType: 'Sedan' as const,
      passengers: 2,
      status: 'Completed' as const,
      notes: 'Executive arrival pickup',
    },
    {
      id: 'TRP-1002',
      pickup: 'Central Rail Station',
      drop: 'Northside Tech Park',
      date: today,
      startTime: '09:30',
      endTime: '11:30',
      vehicleType: 'Van' as const,
      passengers: 9,
      status: 'Started' as const,
      notes: 'Engineering team morning shuttle',
    },
    {
      id: 'TRP-1003',
      pickup: 'Northside Tech Park',
      drop: 'Convention Center East',
      date: today,
      startTime: '11:00',
      endTime: '13:00',
      vehicleType: 'SUV' as const,
      passengers: 4,
      status: 'Accepted' as const,
      notes: 'Keynote speakers transfer',
    },
    {
      id: 'TRP-1004',
      pickup: 'University Campus Gate',
      drop: 'Harbor Logistics Center',
      date: today,
      startTime: '13:30',
      endTime: '15:30',
      vehicleType: 'Bus' as const,
      passengers: 28,
      status: 'Assigned' as const,
      notes: 'Field study charter',
    },
    {
      id: 'TRP-1005',
      pickup: 'Westside Medical Center',
      drop: 'Airport Terminal 1',
      date: today,
      startTime: '14:00',
      endTime: '15:30',
      vehicleType: 'Sedan' as const,
      passengers: 2,
      status: 'Assigned' as const,
      notes: 'Visiting consultant drop-off',
    },
    {
      id: 'TRP-1006',
      pickup: 'Downtown Financial Plaza',
      drop: 'Airport Terminal 1',
      date: today,
      startTime: '16:00',
      endTime: '17:30',
      vehicleType: 'Van' as const,
      passengers: 7,
      status: 'Created' as const,
      notes: 'Awaiting driver assignment',
    },
    {
      id: 'TRP-1007',
      pickup: 'Convention Center East',
      drop: 'Central Rail Station',
      date: today,
      startTime: '17:30',
      endTime: '19:00',
      vehicleType: 'SUV' as const,
      passengers: 5,
      status: 'Created' as const,
      notes: 'Previously rejected — needs reassignment',
    },
    {
      id: 'TRP-1008',
      pickup: 'Harbor Logistics Center',
      drop: 'Northside Tech Park',
      date: tomorrow,
      startTime: '08:30',
      endTime: '10:30',
      vehicleType: 'Van' as const,
      passengers: 10,
      status: 'Assigned' as const,
      notes: 'Operations inspection team',
    },
    {
      id: 'TRP-1009',
      pickup: 'Airport Terminal 1',
      drop: 'University Campus Gate',
      date: tomorrow,
      startTime: '10:00',
      endTime: '12:00',
      vehicleType: 'Bus' as const,
      passengers: 32,
      status: 'Created' as const,
      notes: 'Delegation group transfer',
    },
    {
      id: 'TRP-1010',
      pickup: 'Central Rail Station',
      drop: 'Westside Medical Center',
      date: yesterday,
      startTime: '09:00',
      endTime: '10:30',
      vehicleType: 'Sedan' as const,
      passengers: 1,
      status: 'Completed' as const,
      notes: 'Completed on schedule',
    },
    {
      id: 'TRP-1011',
      pickup: 'Northside Tech Park',
      drop: 'Airport Terminal 1',
      date: twoDaysAgo,
      startTime: '15:00',
      endTime: '16:30',
      vehicleType: 'Van' as const,
      passengers: 8,
      status: 'Completed' as const,
      notes: 'Completed charter',
    },
    {
      id: 'TRP-1012',
      pickup: 'Downtown Financial Plaza',
      drop: 'Convention Center East',
      date: threeDaysAgo,
      startTime: '12:00',
      endTime: '13:30',
      vehicleType: 'SUV' as const,
      passengers: 3,
      status: 'Cancelled' as const,
      notes: 'Event rescheduled by client',
    },
  ];

  const assignments = [
    {
      id: 'ASN-101',
      tripId: 'TRP-1001',
      driverId: 'drv-1',
      vehicleId: 'veh-1',
      assignedAt: `${today}T07:00:00.000Z`,
      response: 'Accepted' as const,
    },
    {
      id: 'ASN-102',
      tripId: 'TRP-1002',
      driverId: 'drv-2',
      vehicleId: 'veh-3',
      assignedAt: `${today}T08:15:00.000Z`,
      response: 'Accepted' as const,
    },
    {
      id: 'ASN-103',
      tripId: 'TRP-1003',
      driverId: 'drv-4',
      vehicleId: 'veh-2',
      assignedAt: `${today}T09:45:00.000Z`,
      response: 'Accepted' as const,
    },
    {
      id: 'ASN-104',
      tripId: 'TRP-1004',
      driverId: 'drv-3',
      vehicleId: 'veh-5',
      assignedAt: `${today}T10:30:00.000Z`,
      response: 'Pending' as const,
    },
    {
      id: 'ASN-105',
      tripId: 'TRP-1005',
      driverId: 'drv-1',
      vehicleId: 'veh-1',
      assignedAt: `${today}T11:05:00.000Z`,
      response: 'Pending' as const,
    },
    {
      id: 'ASN-106',
      tripId: 'TRP-1007',
      driverId: 'drv-4',
      vehicleId: 'veh-2',
      assignedAt: `${today}T10:00:00.000Z`,
      response: 'Rejected' as const,
    },
    {
      id: 'ASN-107',
      tripId: 'TRP-1008',
      driverId: 'drv-2',
      vehicleId: 'veh-4',
      assignedAt: `${today}T11:20:00.000Z`,
      response: 'Pending' as const,
    },
    {
      id: 'ASN-108',
      tripId: 'TRP-1010',
      driverId: 'drv-1',
      vehicleId: 'veh-1',
      assignedAt: `${yesterday}T07:45:00.000Z`,
      response: 'Accepted' as const,
    },
    {
      id: 'ASN-109',
      tripId: 'TRP-1011',
      driverId: 'drv-5',
      vehicleId: 'veh-3',
      assignedAt: `${twoDaysAgo}T13:30:00.000Z`,
      response: 'Accepted' as const,
    },
  ];

  const notifications = [
    {
      id: 'NTF-1',
      recipientRole: 'Driver' as const,
      recipientDriverId: 'drv-1',
      tripId: 'TRP-1005',
      message: 'New trip TRP-1005 assigned: Westside Medical Center to Airport Terminal 1 (14:00–15:30).',
      createdAt: `${today}T11:05:00.000Z`,
      read: false,
      kind: 'assignment' as const,
    },
    {
      id: 'NTF-2',
      recipientRole: 'Driver' as const,
      recipientDriverId: 'drv-2',
      tripId: 'TRP-1008',
      message: 'New trip TRP-1008 assigned for tomorrow: Harbor Logistics Center to Northside Tech Park (08:30–10:30).',
      createdAt: `${today}T11:20:00.000Z`,
      read: false,
      kind: 'assignment' as const,
    },
    {
      id: 'NTF-3',
      recipientRole: 'Dispatcher' as const,
      tripId: 'TRP-1007',
      message: 'Sophia Chen rejected trip TRP-1007 (Convention Center East to Central Rail Station). Ready for reassignment.',
      createdAt: `${today}T10:12:00.000Z`,
      read: false,
      kind: 'rejected' as const,
    },
    {
      id: 'NTF-4',
      recipientRole: 'Dispatcher' as const,
      tripId: 'TRP-1003',
      message: 'Sophia Chen accepted trip TRP-1003 (Northside Tech Park to Convention Center East).',
      createdAt: `${today}T09:50:00.000Z`,
      read: true,
      kind: 'accepted' as const,
    },
  ];

  return {
    users,
    drivers,
    vehicles,
    trips,
    assignments,
    locations,
    notifications,
  };
}
