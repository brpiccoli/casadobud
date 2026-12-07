import { Navigate, RouterProvider, createBrowserRouter } from 'react-router';

import { AppLayout } from '@/components/layout/AppLayout';
import { DEFAULT_AUTHENTICATED_ROUTE, ROUTES } from '@/constants/routes';
import { ForgotPassword } from '@/pages/auth/ForgotPassword';
import { Login } from '@/pages/auth/Login';
import { ResetPassword } from '@/pages/auth/ResetPassword';

import { PublicOnlyRoute } from './PublicOnlyRoute';
import { RequireAuth } from './RequireAuth';
import { RouteChunkError } from './RouteChunkError';

const lazyChat = async () => ({ Component: (await import('@/pages/chat/Chat')).Chat });
const lazyCharts = async () => ({
  Component: (await import('@/pages/charts/ChartsDashboard')).ChartsDashboard,
});
const lazyChartBuilder = async () => ({
  Component: (await import('@/pages/charts/ChartBuilder')).ChartBuilder,
});
const lazyVoice = async () => ({ Component: (await import('@/pages/voice/Voice')).Voice });
const lazyVoicePreview = async () => ({
  Component: (await import('@/pages/voice/VoicePreview')).VoicePreview,
});
const lazyProfile = async () => ({ Component: (await import('@/pages/profile/Profile')).Profile });
const lazyProfileNotifications = async () => ({
  Component: (await import('@/pages/profile/ProfileNotifications')).ProfileNotifications,
});
const lazyFoundations = async () => ({
  Component: (await import('@/pages/foundations/Foundations')).Foundations,
});

const lazyIntegration = async () => ({
  Component: (await import('@/pages/integration/IntegrationStatus')).IntegrationStatus,
});

const devOnlyRoutes = import.meta.env.DEV
  ? [
      { path: ROUTES.foundations, lazy: lazyFoundations },
      { path: `${ROUTES.foundations}/voz`, lazy: lazyVoicePreview },
      { path: ROUTES.integration, lazy: lazyIntegration },
    ]
  : [];

const lazyFirstAccess = async () => ({
  Component: (await import('@/pages/auth/FirstAccess')).FirstAccess,
});
const lazyInviteLanding = async () => ({
  Component: (await import('@/pages/invite/InviteLanding')).InviteLanding,
});
const lazyAthlete = async () => ({
  Component: (await import('@/pages/athletes/AthleteView')).AthleteView,
});
const lazyParticipant = async () => ({
  Component: (await import('@/pages/participants/ParticipantView')).ParticipantView,
});
const lazyRoster = async () => ({
  Component: (await import('@/pages/roster/Roster')).Roster,
});
const lazyRastreio = async () => ({
  Component: (await import('@/pages/club/RastreioOpcional')).RastreioOpcional,
});
const lazyAlertsCare = async () => ({
  Component: (await import('@/pages/alerts/AlertsCare')).AlertsCare,
});

const router = createBrowserRouter([
  {
    errorElement: <RouteChunkError />,
    children: [
      ...devOnlyRoutes,
      { path: '/login', element: <Navigate to={ROUTES.login} replace /> },
      { path: '/recuperar-senha', element: <Navigate to={ROUTES.forgotPassword} replace /> },
      { path: '/redefinir-senha', element: <Navigate to={ROUTES.resetPassword} replace /> },
      {
        element: <PublicOnlyRoute />,
        children: [
          { path: ROUTES.login, element: <Login /> },
          { path: ROUTES.forgotPassword, element: <ForgotPassword /> },
          { path: ROUTES.forgotPasswordSent, element: <ForgotPassword /> },
        ],
      },
      { path: ROUTES.resetPassword, element: <ResetPassword /> },
      { path: ROUTES.firstAccess, lazy: lazyFirstAccess },
      { path: `${ROUTES.invite}/:slug`, lazy: lazyInviteLanding },
      {
        element: <RequireAuth />,
        children: [
          { path: ROUTES.voice, lazy: lazyVoice },
          { path: `${ROUTES.voice}/:conversationId`, lazy: lazyVoice },
          {
            element: <AppLayout />,
            children: [
              { path: ROUTES.chat, lazy: lazyChat },
              { path: `${ROUTES.chat}/:conversationId`, lazy: lazyChat },
              { path: ROUTES.charts, lazy: lazyCharts },
              { path: ROUTES.chartBuilder, lazy: lazyChartBuilder },
              { path: `${ROUTES.chartBuilder}/:graphId`, lazy: lazyChartBuilder },
              { path: ROUTES.roster, lazy: lazyRoster },
              { path: ROUTES.participant, lazy: lazyRoster },
              { path: `${ROUTES.athlete}/:participanteId`, lazy: lazyAthlete },
              { path: `${ROUTES.participant}/:participanteId`, lazy: lazyParticipant },
              { path: ROUTES.rastreioOpcional, lazy: lazyRastreio },
              { path: ROUTES.alertsCare, lazy: lazyAlertsCare },
              { path: ROUTES.profile, lazy: lazyProfile },
              { path: ROUTES.profileNotifications, lazy: lazyProfileNotifications },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to={DEFAULT_AUTHENTICATED_ROUTE} replace /> },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
