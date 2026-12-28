import { createContext, useContext } from 'react';
import { useNavigate } from 'react-router-dom';

export interface NavigateTransitionOptions {
  scrollToSelector?: string;
}

export interface RouteTransitionContextValue {
  navigateWithTransition: (to: string, options?: NavigateTransitionOptions) => void;
  isTransitioning: boolean;
  revealSeq: number;
}

export const RouteTransitionContext = createContext<RouteTransitionContextValue | null>(null);

export function useRouteTransition(): RouteTransitionContextValue {
  const ctx = useContext(RouteTransitionContext);
  const navigate = useNavigate();
  if (!ctx) {
    return {
      navigateWithTransition: (to: string) => navigate(to),
      isTransitioning: false,
      revealSeq: 0,
    };
  }
  return ctx;
}
