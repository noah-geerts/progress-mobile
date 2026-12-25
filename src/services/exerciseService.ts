import { useAuth0 } from "react-native-auth0";
import { Alert } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/ApiProvider";
import { AxiosError } from "axios";
import type { Exercise } from "../domain/Exercise/Exercise";
import type { ExerciseRequestDto } from "../domain/Exercise/ExerciseRequestDto";

export const useGetAllExercises = ({ enabled = true } = {}) => {
  // Consume auth and api contexts
  const { user } = useAuth0();
  const api = useApi();

  // Define query function
  const getAllExercises = () =>
    api.get<Exercise[]>("exercises").then((response) => response.data);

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
  const createExercise = (body: ExerciseRequestDto) =>
    api.post<Exercise>("exercises", body).then((response) => response.data);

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

  // Define mutation function
  const updateExercise = (body: ExerciseRequestDto) =>
    api
      .patch<Exercise>("exercises/" + id, body)
      .then((response) => response.data);

  // Return useMutation hook
  return useMutation<Exercise, AxiosError, ExerciseRequestDto>({
    mutationFn: updateExercise,
    onMutate: async ({ name }) => {
      await queryClient.cancelQueries({ queryKey: exercisesKey });
      queryClient.setQueryData<Exercise[]>(exercisesKey, (exercises) =>
        exercises?.map((exercise) => exercise.id === id ? { ...exercise, name } : exercise),
      );
    },
    onError: (error) => {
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
  const deleteExercise = () =>
    api.delete<void>("exercises/" + id).then(() => {});

  // Return useMutation hook
  return useMutation<void, AxiosError>({
    mutationFn: deleteExercise,
    onError: (error) => {
      Alert.alert(
        "Failed to delete exercise",
        error.response?.status === 422
          ? "This exercise is in your log. Delete all its entries from the log first."
          : "Please try again.",
      );
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["exercises", user?.sub] }),
        queryClient.invalidateQueries({ queryKey: ["sessions", user?.sub] }),
      ]),
  });
};
