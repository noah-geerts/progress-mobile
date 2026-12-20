import { useApi } from "@/hooks/ApiProvider";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useAuth0 } from "react-native-auth0";
import type { Session } from "../domain/Session/Session";

export const useGetSession = (localDate: string) => {
  const { user } = useAuth0();
  const api = useApi();

  const getSession = async (): Promise<Session> => {
    const response = await api.get<Session>("sessions/" + localDate);
    return response.data;
  };

  return useQuery<Session, AxiosError>({
    queryKey: ["sessions", user?.sub, localDate],
    queryFn: getSession,
    enabled: !!user,
    retry: (failureCount, error) => {
      // Don't retry on 404 - it means the session doesn't exist
      if (error.response?.status === 404) return false;
      // Retry other errors up to 3 times
      return failureCount < 3;
    },
  });
};

// Hook to fetch multiple sessions for a list of dates
export const useGetMonthlySessions = (localDate: string) => {
  const { user } = useAuth0();
  const api = useApi();
  const queryClient = useQueryClient();

  const getMonthlySessions = async (): Promise<Session[]> => {
    const response = await api.get<Session[]>("sessions/monthly/" + localDate);
    return response.data;
  };

  const query = useQuery({
    queryKey: ["sessions", user?.sub, "monthly", localDate],
    queryFn: getMonthlySessions,
    enabled: !!user,
    select: (data) => {
      // Optionally set individual session cache entries when data is selected
      data.forEach((session) => {
        queryClient.setQueryData(["sessions", user?.sub, session.date], session);
      });
      return data;
    },
  });

  return query;
};
