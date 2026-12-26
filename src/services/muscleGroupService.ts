import type { MuscleGroup } from "@/domain/MuscleGroup/MuscleGroup";
import type { MuscleGroupRequestDto } from "@/domain/MuscleGroup/MuscleGroupRequestDto";
import { useApi } from "@/hooks/ApiProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { Alert } from "react-native";
import { useAuth0 } from "react-native-auth0";

export const useGetAllMuscleGroups = ({ enabled = true } = {}) => {
  const { user } = useAuth0();
  const api = useApi();

  return useQuery<MuscleGroup[], AxiosError>({
    queryKey: ["muscle-groups", user?.sub],
    queryFn: () => api.get<MuscleGroup[]>("muscle-groups").then((response) => response.data),
    enabled,
  });
};

export const useCreateMuscleGroup = () => {
  const { user } = useAuth0();
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation<MuscleGroup, AxiosError, MuscleGroupRequestDto>({
    mutationFn: (body) => api.post<MuscleGroup>("muscle-groups", body).then((response) => response.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["muscle-groups", user?.sub] });
    },
  });
};

export const useUpdateMuscleGroup = (id: string) => {
  const { user } = useAuth0();
  const api = useApi();
  const queryClient = useQueryClient();
  const groupsKey = ["muscle-groups", user?.sub];

  return useMutation<MuscleGroup, AxiosError, MuscleGroupRequestDto, MuscleGroup | undefined>({
    mutationFn: (body) => api.patch<MuscleGroup>("muscle-groups/" + id, body).then((response) => response.data),
    onMutate: async ({ name }) => {
      await queryClient.cancelQueries({ queryKey: groupsKey });
      queryClient.setQueryData<MuscleGroup[]>(groupsKey, (groups) =>
        groups?.map((group) => (group.id === id ? { ...group, name } : group)),
      );
    },
    onError: (error) => {
      Alert.alert(
        "Failed to update muscle group",
        error.response?.status === 409 ? "A muscle group with that name already exists." : "Please try again.",
      );
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: groupsKey }),
        queryClient.invalidateQueries({ queryKey: ["exercises", user?.sub] }),
        queryClient.invalidateQueries({ queryKey: ["sessions", user?.sub] }),
      ]),
  });
};

export const useDeleteMuscleGroup = (id: string) => {
  const { user } = useAuth0();
  const api = useApi();
  const queryClient = useQueryClient();
  const groupsKey = ["muscle-groups", user?.sub];

  return useMutation<void, AxiosError>({
    mutationFn: async () => {
      await api.delete<void>("muscle-groups/" + id);
    },
    onSuccess: () => {
      queryClient.setQueryData<MuscleGroup[]>(groupsKey, (groups) => groups?.filter((group) => group.id !== id));
    },
    onError: (error) => {
      Alert.alert(
        "Failed to delete muscle group",
        error.response?.status === 422 ? "Move or unassign all exercises in this muscle group first." : "Please try again.",
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: groupsKey }),
  });
};
