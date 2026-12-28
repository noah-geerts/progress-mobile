import axios from "axios";
import { useMemo } from "react";
import { useAuth0 } from "react-native-auth0";

export function useAuthenticatedAxios(baseURL: string | undefined) {
  if (!baseURL) throw new Error("Axios base URL is not configured");

  const { getCredentials } = useAuth0();

  return useMemo(() => {
    const client = axios.create({ baseURL, withCredentials: true });
    client.interceptors.request.use(async (request) => {
      const { accessToken } = await getCredentials();
      if (accessToken) {
        request.headers.Authorization = `Bearer ${accessToken}`;
      }
      return request;
    });
    return client;
  }, [baseURL, getCredentials]);
}
