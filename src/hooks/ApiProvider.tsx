import type { AxiosInstance } from "axios";
import { createContext, useContext } from "react";
import { useAuthenticatedAxios } from "./useAuthenticatedAxios";

const ApiContext = createContext<AxiosInstance | null>(null);

export function useApi(): AxiosInstance {
  const api = useContext(ApiContext);
  if (api === null) {
    throw new Error("useApi called outside of ApiProvider");
  }
  return api;
}

export default function ApiProvider({ children }: { children: React.ReactNode }) {
  const api = useAuthenticatedAxios(process.env.EXPO_PUBLIC_API_URL);

  return <ApiContext value={api}>{children}</ApiContext>;
}
