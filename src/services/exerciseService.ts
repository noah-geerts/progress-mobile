import { useApi } from "@/hooks/ApiProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { Alert } from "react-native";
import { useAuth0 } from "react-native-auth0";
import type { Exercise } from "../domain/Exercise/Exercise";
import type { ExerciseRequestDto } from "../domain/Exercise/ExerciseRequestDto";
import type { MuscleGroup } from "../domain/MuscleGroup/MuscleGroup";

export const useGetAllExercises = ({ enabled = true } = {}) => {
  // Consume auth and api contexts
  const { user } = useAuth0();
  const api = useApi();

  // Define query function
  const getAllExercises = () => api.get<Exercise[]>("exercises").then((response) => response.data);

  // Return useQuery hook
  return useQuery<Exercise[], AxiosError>({
    queryKey: ["exercises", user?.sub],
    queryFn: getAllExercises,
    enabled,
  });
};

export const useCreateExercise = () => {
  // Consume auth, api, and query client contextx
  const { user } = useAuth0();
  const api = useApi();
  const queryClient = useQueryClient();

  // Define mutation function
  const createExercise = (body: ExerciseRequestDto) => api.post<Exercise>("exercises", body).then((response) => response.data);

  // Return useMutation hook
  return useMutation<Exercise, AxiosError, ExerciseRequestDto>({
    mutationFn: createExercise,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["exercises", user?.sub],
      });
    },
  });
};

export const useUpdateExercise = (id: string) => {
  const { user } = useAuth0();
  const api = useApi();
  const queryClient = useQueryClient();
  const exercisesKey = ["exercises", user?.sub];
  const groupsKey = ["muscle-groups", user?.sub];

  function replaceCachedExercise(updated: Exercise) {
    queryClient.setQueryData<Exercise[]>(exercisesKey, (exercises) =>
      exercises?.map((exercise) => (exercise.id === id ? updated : exercise)),
    );
  }

  // Define mutation function
  const updateExercise = (body: ExerciseRequestDto) => api.patch<Exercise>("exercises/" + id, body).then((response) => response.data);

  // Return useMutation hook
  return useMutation<Exercise, AxiosError, ExerciseRequestDto, Exercise | undefined>({
    mutationFn: updateExercise,
    onMutate: async ({ name, muscleGroupId }) => {
      await queryClient.cancelQueries({ queryKey: exercisesKey });
      const previous = queryClient.getQueryData<Exercise[]>(exercisesKey)?.find((exercise) => exercise.id === id);
      if (!previous) return;
      const muscleGroup =
        muscleGroupId == null
          ? null
          : (queryClient.getQueryData<MuscleGroup[]>(groupsKey)?.find((group) => group.id === muscleGroupId) ?? null);
      if (!muscleGroup) return;
      replaceCachedExercise({ ...previous, name, muscleGroup });
    },
    onSuccess: replaceCachedExercise,
    onError: (error, _body, previous) => {
      if (error.response?.status === 422) {
        Alert.alert("Failed to update exercise", "This muscle group is no longer available. Choose another muscle group.");
        return;
      }
      Alert.alert(
        "Failed to update exercise",
        error.response?.status === 409 ? "An exercise with that name already exists." : "Please try again.",
      );
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: exercisesKey }),
        queryClient.invalidateQueries({ queryKey: ["sessions", user?.sub] }),
      ]),
  });
};

export const useDeleteExercise = (id: string) => {
  const { user } = useAuth0();
  const api = useApi();
  const queryClient = useQueryClient();

  // Define mutation function
  const deleteExercise = () => api.delete<void>("exercises/" + id).then(() => {});

  // Return useMutation hook
  return useMutation<void, AxiosError>({
    mutationFn: deleteExercise,
    onError: (error) => {
      Alert.alert(
        "Failed to delete exercise",
        error.response?.status === 422 ? "This exercise is in your log. Delete all its entries from the log first." : "Please try again.",
      );
    },
    onSettled: () => Promise.all([queryClient.invalidateQueries({ queryKey: ["exercises", user?.sub] })]),
  });
};
