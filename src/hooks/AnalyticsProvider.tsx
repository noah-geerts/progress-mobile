import type { AxiosInstance } from "axios";
import { createContext, useContext } from "react";
import { useAuthenticatedAxios } from "./useAuthenticatedAxios";

const AnalyticsContext = createContext<AxiosInstance | null>(null);

export function useAnalytics(): AxiosInstance {
  const analytics = useContext(AnalyticsContext);
  if (analytics === null) {
    throw new Error("useAnalytics called outside of AnalyticsProvider");
  }
  return analytics;
}

export default function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const analytics = useAuthenticatedAxios(process.env.EXPO_PUBLIC_ANALYTICS_URL);

  return <AnalyticsContext value={analytics}>{children}</AnalyticsContext>;
}
