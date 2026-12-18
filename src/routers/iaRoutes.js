import UsersPage from '@controleonline/ui-users/src/react/pages/UsersPage'
import FlowchartsPage from '@controleonline/ui-report/src/react/pages/FlowchartsPage'

// In app-community these screens are routed by ui-manager, which app-ia does
// not install (api-community#562). Same names, paths and options.
const iaRoutes = [
  {
    name: 'UsersPage',
    component: UsersPage,
    path: 'users',
    options: {
      headerShown: true,
      headerBackVisible: true,
      title: () => 'Usuários',
      showBottomToolBar: true,
      showCompanyFilter: true,
      companyFilterMode: 'icon',
    },
  },
  {
    name: 'FlowchartsPage',
    component: FlowchartsPage,
    path: 'admin/flowcharts/:id?',
    options: {
      headerShown: true,
      headerBackVisible: true,
      title: 'Fluxogramas',
      showCompanyFilter: false,
    },
  },
]

export default iaRoutes
