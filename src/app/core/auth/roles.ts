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

const { ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, TREASURER, MINISTRY, EVENTS, MEMBER } = Role;

/** Roles allowed per route path. A route absent from this map is open to any authenticated user. */
export const ROUTE_ROLES: Record<string, RoleName[]> = {
    organizations: [ADMIN, MISSIONARY],
    leaderships: [ADMIN, MISSIONARY],
    users: [ADMIN, MISSIONARY, PASTOR],
    assemblies: [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER],
    'assemblies/new': [ADMIN, PASTOR],
    members: [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MINISTRY, MEMBER],
    'members/new': [ADMIN, PASTOR, SECRETARY, ASSEMBLY],
    'members/:id/edit': [ADMIN, PASTOR, SECRETARY, ASSEMBLY],
    ministries: [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, MINISTRY],
    activities: [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER],
    'activities/new': [PASTOR, SECRETARY, ASSEMBLY, REPORTER],
    'pastoral-care': [MISSIONARY, PASTOR, SECRETARY, ASSEMBLY],
    prayer: [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MEMBER],
    'prayer/new': [PASTOR, SECRETARY, ASSEMBLY, REPORTER, MEMBER],
    'prayer-slots': [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MEMBER],
    events: [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MINISTRY, EVENTS, MEMBER],
    'events/new': [ADMIN, MISSIONARY, PASTOR, SECRETARY, EVENTS],
    evangelism: [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MINISTRY],
    'evangelism/campaigns': [ADMIN, MISSIONARY, PASTOR, SECRETARY, ASSEMBLY, REPORTER, MINISTRY],
    finance: [ADMIN, MISSIONARY, PASTOR, TREASURER],
    'finance/new': [PASTOR, ASSEMBLY, TREASURER],
    reports: [ADMIN, MISSIONARY, PASTOR, TREASURER],
    uikit: [ADMIN],
    documentation: [ADMIN],
    pages: [ADMIN]
};
