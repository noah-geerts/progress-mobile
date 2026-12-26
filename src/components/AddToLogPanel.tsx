import { theme } from "@/design/theme";
import { useGetAllExercises } from "@/services/exerciseService";
import { type AddToLogModel, useAddToLog } from "@/services/performedExerciseService";
import { useRouter } from "expo-router";
import { X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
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
        <TextInput style={styles.searchInput} value={query} onChangeText={setQuery} autoFocus={true} />
        {query !== "" && (
          <Pressable
            style={({ pressed }) => (pressed ? [styles.clearButton, styles.pressed] : styles.clearButton)}
            onPress={() => setQuery("")}
            hitSlop={20}
          >
            <X color={"white"} size={12} strokeWidth={3} />
          </Pressable>
        )}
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
        {exercises.isError && <Text style={styles.errorText}>Could not load exercises. Please try again.</Text>}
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
    padding: 16,
    marginTop: 16,
    marginLeft: 20,
    marginRight: 20,
  },
  createPressed: {
    backgroundColor: theme.primaryPressed,
  },
  createLabel: {
    color: theme.backgroundColor,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
  },
  errorText: {
    color: theme.secondaryTextColor,
    fontSize: 14,
    lineHeight: 21,
    marginLeft: 20,
    marginRight: 20,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 21,
    marginLeft: 20,
    marginRight: 20,
  },
  searchBar: {
    height: 36,
    borderRadius: 24,
    backgroundColor: theme.surfaceColor,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 12,
    paddingRight: 12,
    marginLeft: 16,
    marginRight: 16,
  },
  searchInput: {
    flex: 1,
    height: "100%",
  },
  clearButton: {
    backgroundColor: "#707070",
    borderRadius: 12,
    padding: 2,
  },
  pressed: {
    backgroundColor: "#bababa",
  },
  exercises: {
    height: 250,
  },
  exercise: {
    paddingLeft: 20,
    paddingRight: 20,
  },
  exercisePressed: {
    backgroundColor: theme.surfaceColor,
  },
  exerciseBorder: {
    borderTopColor: theme.borderColor,
    borderTopWidth: 1,
  },
  exerciseName: {
    fontSize: 14,
    paddingTop: 12,
    paddingBottom: 12,
  },
});
