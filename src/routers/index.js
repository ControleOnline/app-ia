import React, {useMemo} from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import {getStateFromPath as defaultGetStateFromPath, getPathFromState as defaultGetPathFromState} from '@react-navigation/native'
import {MaterialCommunityIcons} from '@expo/vector-icons'
import {Pressable, StyleSheet} from 'react-native'

import DefaultLayout from '@controleonline/ui-layout/src/react/layouts/DefaultLayout'
import commonRoutes from '@controleonline/ui-common/src/react/router/routes'
import loginRoutes from '@controleonline/ui-login/src/react/router/routes'
import reportRoutes from '@controleonline/ui-report/src/react/router/routes'
import iaRoutes from './iaRoutes'
import IaHomePage from '../pages/IaHome'
import {
  normalizeInitialBrowserPath,
  publicNavigationPath,
} from './browserPath'
import {createStableRouteComponents} from './stableRouteComponents'

// app-ia (api-community#562): only the routes of the installed UI modules.
const Stack = createNativeStackNavigator()

const routerStyles = StyleSheet.create({
  headerBackButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    marginLeft: -8,
    width: 40,
  },
})

const DEFAULT_ROUTE_OPTIONS = {
  headerShown: true,
  headerBackVisible: true,
  showBottomToolBar: true,
}

const resolveRouteOptions = (screenOptions, args = {}) => {
  const resolvedOptions =
    typeof screenOptions === 'function'
      ? screenOptions(args)
      : (screenOptions || {})
  const {headerBackFallback, ...nativeOptions} = resolvedOptions

  if (typeof nativeOptions.title === 'function') {
    nativeOptions.title = nativeOptions.title(args)
  }

  if (headerBackFallback && nativeOptions.headerShown !== false) {
    nativeOptions.headerBackVisible = false
    nativeOptions.headerLeft = () => (
      React.createElement(
        Pressable,
        {
          accessibilityLabel: 'Voltar',
          accessibilityRole: 'button',
          hitSlop: 8,
          onPress: () => {
            const {navigation, route} = args

            if (navigation?.canGoBack?.()) {
              navigation.goBack()
              return
            }

            const fallback =
              typeof headerBackFallback === 'function'
                ? headerBackFallback({navigation, route})
                : headerBackFallback

            if (Array.isArray(fallback?.resetRoutes) && fallback.resetRoutes.length > 0) {
              navigation?.reset?.({
                index: fallback.resetRoutes.length - 1,
                routes: fallback.resetRoutes,
              })
              return
            }

            if (fallback?.name) {
              navigation?.navigate?.(fallback.name, fallback.params || {})
            }
          },
          style: routerStyles.headerBackButton,
        },
        React.createElement(MaterialCommunityIcons, {
          color: '#0F172A',
          name: 'arrow-left',
          size: 24,
        }),
      )
    )
  }

  return {
    ...DEFAULT_ROUTE_OPTIONS,
    ...nativeOptions,
    headerBackFallback,
  }
}

// CashRegisterSummary is a financial screen; api-ia has no financial module.
const ROUTES_WITHOUT_BACKEND = new Set(['CashRegisterSummary'])

export const allRoutes = [
  ...commonRoutes.filter(route => !ROUTES_WITHOUT_BACKEND.has(route?.name)),
  ...loginRoutes,
  ...reportRoutes,
  ...iaRoutes,
  {
    name: 'HomePage',
    component: IaHomePage,
    options: {
      headerShown: false,
      headerBackVisible: true,
      title: 'Menu',
      showBottomToolBar: true,
      showBottomCart: false,
      showCompanyFilter: true,
    },
  },
]

const routeDefinitions = (() => {
  const seen = new Set()
  return allRoutes.filter(route => {
    if (!route?.name || !route?.component) return false
    if (seen.has(route.name)) return false
    seen.add(route.name)
    return true
  })
})()

normalizeInitialBrowserPath(globalThis?.window)

const WrappedComponent = (screenOptions, Component) => {
  return ({navigation, route}) => {
    const resolvedOptions = useMemo(
      () => resolveRouteOptions(screenOptions, {navigation, route}),
      [navigation, route],
    )
    return (
      <DefaultLayout navigation={navigation} route={route} options={resolvedOptions}>
        <Component navigation={navigation} route={route} />
      </DefaultLayout>
    )
  }
}

const stableRouteComponents = createStableRouteComponents(
  routeDefinitions,
  WrappedComponent,
)

export const linking = (() => {
  const screens = {}

  for (const route of routeDefinitions) {
    screens[route.name] =
      route.name === 'HomePage'
        ? ''
        : route.path || route.name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
  }

  return {
    prefixes: ['/', 'http://localhost:19006'],
    config: { screens },
    getPathFromState(state, options) {
      return publicNavigationPath(defaultGetPathFromState(state, options))
    },
    getStateFromPath(path, options) {
      return defaultGetStateFromPath(String(path || ''), options)
    },
  }
})()

const getInitialRouteName = () => {
  const routeNames = routeDefinitions.map(route => route?.name).filter(Boolean)

  if (routeNames.includes('HomePage')) return 'HomePage'
  if (routeNames.includes('SignInPage')) return 'SignInPage'
  return routeNames[0]
}

export default function Routes() {
  return React.createElement(
    Stack.Navigator,
    {
      detachInactiveScreens: true,
      initialRouteName: getInitialRouteName(),
    },
    routeDefinitions.map((route, index) =>
      React.createElement(Stack.Screen, {
        component: stableRouteComponents.get(route),
        initialParams: route.initialParams,
        key: index,
        name: route.name,
        options: args => resolveRouteOptions(route.options, args),
      }),
    ),
  )
}
