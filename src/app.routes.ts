import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './app/core/auth/auth.guard';
import { AppLayout } from './app/layout/component/app.layout';
import { Dashboard } from './app/pages/dashboard/dashboard';
import { AssembliesComponent } from './app/pages/assemblies/assemblies.component';
import { PastoralLeadershipsComponent } from './app/pages/assemblies/pastoral-leaderships.component';
import { UserAccessComponent } from './app/pages/users/user-access.component';
import { ActivitiesComponent } from './app/pages/activities/activities.component';
import { ActivityFormComponent } from './app/pages/activities/activity-form.component';
import { AssemblyFormComponent } from './app/pages/assemblies/assembly-form.component';
import { MembersComponent } from './app/pages/members/members.component';
import { MemberFormComponent } from './app/pages/members/member-form.component';
import { MinistriesComponent } from './app/pages/ministries/ministries.component';
import { PastoralCareComponent } from './app/pages/pastoral-care/pastoral-care.component';
import { PrayerComponent } from './app/pages/prayer/prayer.component';
import { PrayerFormComponent } from './app/pages/prayer/prayer-form.component';
import { PrayerSlotsComponent } from './app/pages/prayer/prayer-slots.component';
import { EventsComponent } from './app/pages/events/events.component';
import { EvangelismComponent } from './app/pages/evangelism/evangelism.component';
import { EvangelismCampaignsComponent } from './app/pages/evangelism/evangelism-campaigns.component';
import { FinanceComponent } from './app/pages/finance/finance.component';
import { FinanceFormComponent } from './app/pages/finance/finance-form.component';
import { ReportsComponent } from './app/pages/reports/reports.component';
import { EventFormComponent } from './app/pages/events/event-form.component';
import { OrganizationsComponent } from './app/pages/organizations/organizations.component';
import { Documentation } from './app/pages/documentation/documentation';
import { Landing } from './app/pages/landing/landing';
import { Notfound } from './app/pages/notfound/notfound';

export const appRoutes: Routes = [
    {
        path: '',
        component: AppLayout,
        canActivate: [authGuard],
        canActivateChild: [roleGuard],
        children: [
            { path: '', component: Dashboard },
            { path: 'organizations', component: OrganizationsComponent },
            { path: 'assemblies', component: AssembliesComponent },
            { path: 'assemblies/new', component: AssemblyFormComponent },
            { path: 'leaderships', component: PastoralLeadershipsComponent },
            { path: 'users', component: UserAccessComponent },
            { path: 'members', component: MembersComponent },
            { path: 'members/new', component: MemberFormComponent },
            { path: 'members/:id/edit', component: MemberFormComponent },
            { path: 'ministries', component: MinistriesComponent },
            { path: 'activities', component: ActivitiesComponent },
            { path: 'activities/new', component: ActivityFormComponent },
            { path: 'pastoral-care', component: PastoralCareComponent },
            { path: 'prayer', component: PrayerComponent },
            { path: 'prayer/new', component: PrayerFormComponent },
            { path: 'prayer-slots', component: PrayerSlotsComponent },
            { path: 'events', component: EventsComponent },
            { path: 'events/new', component: EventFormComponent },
            { path: 'evangelism', component: EvangelismComponent },
            { path: 'evangelism/campaigns', component: EvangelismCampaignsComponent },
            { path: 'finance', component: FinanceComponent },
            { path: 'finance/new', component: FinanceFormComponent },
            { path: 'reports', component: ReportsComponent },
            { path: 'uikit', loadChildren: () => import('./app/pages/uikit/uikit.routes') },
            { path: 'documentation', component: Documentation },
            { path: 'pages', loadChildren: () => import('./app/pages/pages.routes') }
        ]
    },
    { path: 'landing', component: Landing },
    { path: 'notfound', component: Notfound },
    { path: 'auth', loadChildren: () => import('./app/pages/auth/auth.routes') },
    { path: '**', redirectTo: '/notfound' }
];
