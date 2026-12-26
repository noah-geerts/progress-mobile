import type { MuscleGroup } from "@/domain/MuscleGroup/MuscleGroup";
import { useApi } from "@/hooks/ApiProvider";
import { useQuery } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useAuth0 } from "react-native-auth0";

export const useGetAllMuscleGroups = () => {
  const { user } = useAuth0();
  const api = useApi();

  return useQuery<MuscleGroup[], AxiosError>({
    queryKey: ["muscle-groups", user?.sub],
    queryFn: () => api.get<MuscleGroup[]>("muscle-groups").then((response) => response.data),
  });
};
