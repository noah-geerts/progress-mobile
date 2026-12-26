import SearchBar from "@/components/SearchBar";
import { theme } from "@/design/theme";
import { useGetAllExercises } from "@/services/exerciseService";
import { type AddToLogModel, useAddToLog } from "@/services/performedExerciseService";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { usePanel } from "../design/hooks/PanelProvider";
import { useGlobalContext } from "../hooks/GlobalProvider";

export default function AddToLogPanel() {
  const { currentDay } = useGlobalContext();
  const { close } = usePanel();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const exercises = useGetAllExercises();

  const localDate = currentDay.format("YYYY-MM-DD");
  const addToLog = useAddToLog(localDate);
  const exerciseName = query.trim();
  const search = exerciseName.toLowerCase();
  const filteredExercises = exercises.data?.filter((exercise) => exercise.name.toLowerCase().includes(search)) ?? [];
  const canCreate =
    exercises.isSuccess &&
    search.length >= 3 &&
    search.length <= 50 &&
    !filteredExercises.some((exercise) => exercise.name.toLowerCase() === search);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });

    const hide = Keyboard.addListener("keyboardWillHide", () => {
      setKeyboardHeight(0);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function handleChooseExercise(model: AddToLogModel) {
    if (addToLog.isPending) return;
    addToLog.mutate(model);
    close();
    router.navigate("/");
  }

  return (
    <View style={{ paddingBottom: keyboardHeight, gap: 16 }}>
      <View style={styles.searchBar}>
        <SearchBar value={query} onChangeText={setQuery} autoFocus />
      </View>
      <ScrollView style={styles.exercises} keyboardShouldPersistTaps="always">
        {exercises.isSuccess && !exercises.data?.length && !canCreate && (
          <Text style={styles.infoText}>No exercises. Enter the name of an exercise to create it.</Text>
        )}
        {filteredExercises.map((exercise, index) => (
          <Pressable
            onPress={() => handleChooseExercise({ exerciseId: exercise.id })}
            key={exercise.id}
            style={({ pressed }) => [styles.exercise, pressed && styles.exercisePressed]}
          >
            <Text style={[styles.exerciseName, index > 0 && styles.exerciseBorder]}>{exercise.name}</Text>
          </Pressable>
        ))}
        {exercises.isError && <Text style={styles.infoText}>Could not load exercises. Please try again.</Text>}
        {canCreate && (
          <Pressable
            onPress={() => handleChooseExercise({ exerciseName })}
            style={({ pressed }) => [styles.createButton, pressed && styles.createPressed]}
          >
            <Text style={styles.createLabel}>Create "{exerciseName}" and add to log</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  createButton: {
    backgroundColor: theme.primaryColor,
    borderRadius: 24,
    padding: theme.defaultPadding,
    marginTop: theme.defaultPadding,
    marginHorizontal: theme.defaultPadding,
  },
  createPressed: {
    backgroundColor: theme.primaryPressed,
  },
  createLabel: {
    ...theme.typography.inverseBody,
    textAlign: "center",
  },
  infoText: {
    ...theme.typography.secondary,
    lineHeight: 21,
    marginHorizontal: theme.defaultPadding,
  },
  searchBar: {
    marginHorizontal: theme.defaultPadding,
  },
  exercises: {
    height: 250,
  },
  exercise: {
    paddingHorizontal: theme.defaultPadding,
  },
  exercisePressed: {
    backgroundColor: theme.surfaceColor,
  },
  exerciseBorder: {
    borderTopColor: theme.borderColor,
    borderTopWidth: 1,
  },
  exerciseName: {
    ...theme.typography.body,
    paddingTop: 12,
    paddingBottom: 12,
  },
});
