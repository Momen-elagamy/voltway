import {
  IconAudit,
  IconBooking,
  IconCharger,
  IconDashboard,
  IconLive,
  IconMaintenance,
  IconMap,
  IconNotification,
  IconPayment,
  IconPayout,
  IconPricing,
  IconReport,
  IconReview,
  IconRevenue,
  IconSchedule,
  IconSession,
  IconSettings,
  IconShield,
  IconStaff,
  IconStation,
  IconUser,
  IconVehicle,
} from '../components/icons';

export const ROLE_HOME_PATHS = {
  admin: '/admin',
  station_owner: '/owner',
  customer: '/dashboard',
};

export const ROLE_LABELS = {
  admin: 'Administrator',
  station_owner: 'Station Owner',
  customer: 'Driver',
};

export const ROLE_NAV_SECTIONS = {
  admin: [
    {
      label: 'Overview',
      items: [
        { to: '/admin', icon: IconDashboard, label: 'Dashboard', end: true },
      ],
    },
    {
      label: 'Management',
      items: [
        { to: '/admin/users', icon: IconUser, label: 'Users' },
        { to: '/admin/owners', icon: IconStaff, label: 'Station Owners', end: true },
        { to: '/admin/owners/applications', icon: IconShield, label: 'Owner Applications' },
        { to: '/admin/stations', icon: IconStation, label: 'Stations' },
        { to: '/admin/chargers', icon: IconCharger, label: 'Chargers' },
      ],
    },
    {
      label: 'Operations',
      items: [
        { to: '/admin/operations', icon: IconLive, label: 'Operations Center' },
        { to: '/admin/network', icon: IconMap, label: 'Network Map' },
        { to: '/admin/bookings', icon: IconBooking, label: 'Bookings' },
        { to: '/admin/sessions', icon: IconSession, label: 'Sessions' },
        { to: '/admin/payments', icon: IconPayment, label: 'Payments' },
        { to: '/admin/payouts', icon: IconPayout, label: 'Payouts' },
      ],
    },
    {
      label: 'Support',
      items: [
        { to: '/admin/disputes', icon: IconShield, label: 'Disputes' },
        { to: '/admin/maintenance', icon: IconMaintenance, label: 'Maintenance' },
        { to: '/admin/reviews', icon: IconReview, label: 'Reviews' },
      ],
    },
    {
      label: 'System',
      items: [
        { to: '/admin/reports', icon: IconReport, label: 'Reports' },
        { to: '/admin/audit-logs', icon: IconAudit, label: 'Audit Logs' },
        { to: '/admin/notifications', icon: IconNotification, label: 'Notifications', end: true },
        { to: '/admin/settings', icon: IconSettings, label: 'Settings', end: true },
        { to: '/admin/profile', icon: IconUser, label: 'My Profile' },
      ],
    },
  ],
  station_owner: [
    {
      label: 'Overview',
      items: [
        { to: '/owner', icon: IconDashboard, label: 'Dashboard', end: true },
        { to: '/owner/support', icon: IconShield, label: 'Support' },
      ],
    },
    {
      label: 'Management',
      items: [
        { to: '/owner/stations', icon: IconStation, label: 'Stations' },
        { to: '/owner/live', icon: IconLive, label: 'Live Operations' },
        { to: '/owner/bookings', icon: IconBooking, label: 'Bookings' },
        { to: '/owner/sessions', icon: IconSession, label: 'Charging Sessions' },
        { to: '/owner/staff', icon: IconStaff, label: 'Staff' },
      ],
    },
    {
      label: 'Finance',
      items: [
        { to: '/owner/pricing', icon: IconPricing, label: 'Pricing' },
        { to: '/owner/schedule', icon: IconSchedule, label: 'Schedule' },
        { to: '/owner/revenue', icon: IconRevenue, label: 'Revenue' },
        { to: '/owner/payouts', icon: IconPayout, label: 'Payouts' },
      ],
    },
    {
      label: 'Operations',
      items: [
        { to: '/owner/maintenance', icon: IconMaintenance, label: 'Maintenance' },
        { to: '/owner/reviews', icon: IconReview, label: 'Reviews' },
        { to: '/owner/reports', icon: IconReport, label: 'Reports' },
        { to: '/owner/profile', icon: IconUser, label: 'My Profile' },
      ],
    },
  ],
  customer: [
    {
      label: 'Driver',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: IconDashboard, end: true },
        { to: '/stations', label: 'Stations', icon: IconStation },
        { to: '/stations/map', label: 'Map', icon: IconMap },
        { to: '/vehicles', label: 'Vehicles', icon: IconVehicle },
        { to: '/bookings', label: 'Bookings', icon: IconBooking },
        { to: '/sessions', label: 'Sessions', icon: IconSession },
        { to: '/payments', label: 'Payments', icon: IconPayment },
        { to: '/notifications', label: 'Notifications', icon: IconNotification, end: true },
        { to: '/reviews', label: 'Reviews', icon: IconReview },
        { to: '/support', label: 'Support', icon: IconShield },
      ],
    },
  ],
};

export const getHomePathForRole = (role) => ROLE_HOME_PATHS[role] || '/';

export const getRoleLabel = (role) => ROLE_LABELS[role] || 'User';

export const getNavSectionsForRole = (role) => ROLE_NAV_SECTIONS[role] || ROLE_NAV_SECTIONS.customer;

export const getNavItemsForRole = (role) => getNavSectionsForRole(role).flatMap((section) => section.items);
