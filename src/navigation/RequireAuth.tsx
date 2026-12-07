import { Navigate, Outlet, useLocation } from 'react-router';

import { SplashScreen } from '@/components/SplashScreen';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import { useStaffProfileQuery } from '@/hooks/useStaffProfileQuery';
import type { LoginLocationState } from '@/types/navigation.types';

export function RequireAuth() {
  const { session, loading, sessionOffline } = useAuth();
  const { isPending: profilePending } = useStaffProfileQuery();
  const location = useLocation();

  if (loading) {
    return sessionOffline ? <SplashScreen variant="offline" /> : <SplashScreen />;
  }

  if (!session) {
    const state: LoginLocationState = { from: `${location.pathname}${location.search}` };
    return <Navigate to={ROUTES.login} replace state={state} />;
  }

  if (profilePending) {
    return <SplashScreen variant="reconnect" />;
  }

  return <Outlet />;
}
