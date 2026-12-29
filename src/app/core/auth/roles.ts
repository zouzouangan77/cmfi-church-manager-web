/**
 * Keycloak realm roles and module access rules.
 * Mirrors the role and permission matrix enforced server-side by church-bff.
 * The frontend only hides what the user cannot use: real security stays in the BFF.
 */
export const Role = {
    ADMIN: 'ADMIN_GENERAL',
    MISSIONARY: 'COUNTRY_MISSIONARY',
    PASTOR: 'PASTORAL_COUPLE',
    SECRETARY: 'CITY_SECRETARY',
    ASSEMBLY: 'ASSEMBLY_LEADER',
    REPORTER: 'ASSEMBLY_REPORTER',
    TREASURER: 'TREASURER',
    MINISTRY: 'MINISTRY_LEADER',
    EVENTS: 'EVENT_COORDINATOR',
    MEMBER: 'MEMBER'
} as const;

export type RoleName = (typeof Role)[keyof typeof Role];

export const ROLE_LABELS: Record<string, string> = {
    [Role.ADMIN]: 'Admin Général',
    [Role.MISSIONARY]: 'Missionnaire Pays',
    [Role.PASTOR]: 'Dirigeant de localité',
    [Role.SECRETARY]: 'Secrétaire de localité',
    [Role.ASSEMBLY]: 'Resp. d\'assemblée',
    [Role.REPORTER]: 'Rapporteur d\'assemblée',
    [Role.TREASURER]: 'Trésorier',
    [Role.MINISTRY]: 'Resp. de ministère',
    [Role.EVENTS]: 'Coord. événements',
    [Role.MEMBER]: 'Membre'
};

const { ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, TREASURER, MINISTRY, EVENTS, MEMBER } = Role;

/** Roles allowed per route path. A route absent from this map is open to any authenticated user. */
export const ROUTE_ROLES: Record<string, RoleName[]> = {
    organizations: [ADMIN, MISSIONARY],
    leaderships: [ADMIN, MISSIONARY],
    users: [ADMIN, MISSIONARY, PASTOR],
    assemblies: [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER],
    'assemblies/new': [PASTOR],
    members: [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MINISTRY, MEMBER],
    'members/new': [PASTOR, SECRETARY, ASSEMBLY],
    'members/:id/edit': [PASTOR, SECRETARY, ASSEMBLY],
    ministries: [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, MINISTRY],
    activities: [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER],
    'activities/new': [PASTOR, SECRETARY, ASSEMBLY, REPORTER],
    'pastoral-care': [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY],
    prayer: [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MEMBER],
    'prayer/new': [PASTOR, SECRETARY, ASSEMBLY, REPORTER, MEMBER],
    'prayer-slots': [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MEMBER],
    events: [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MINISTRY, EVENTS, MEMBER],
    'events/new': [ADMIN, MISSIONARY, PASTOR, SECRETARY, EVENTS],
    evangelism: [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MINISTRY],
    'evangelism/campaigns': [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MINISTRY],
    finance: [MISSIONARY, PASTOR, TREASURER],
    'finance/new': [PASTOR, ASSEMBLY, TREASURER],
    reports: [MISSIONARY, PASTOR, TREASURER],
    uikit: [ADMIN],
    documentation: [ADMIN],
    pages: [ADMIN]
};
