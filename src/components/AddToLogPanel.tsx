import SearchBar from "@/components/SearchBar";
import { theme } from "@/design/theme";
import { useGetAllExercises } from "@/services/exerciseService";
import { useGetAllMuscleGroups } from "@/services/muscleGroupService";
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
  const [exerciseName, setExerciseName] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const exercises = useGetAllExercises();
  const groups = useGetAllMuscleGroups();
  const choosingGroup = exerciseName !== null;
  const results = choosingGroup ? groups : exercises;

  const localDate = currentDay.format("YYYY-MM-DD");
  const addToLog = useAddToLog(localDate);
  const name = query.trim();
  const search = name.toLowerCase();
  const matches = results.data?.filter((item) => item.name.toLowerCase().includes(search)) ?? [];
  const canCreate =
    results.isSuccess && name.length >= 3 && name.length <= 50 && !matches.some((item) => item.name.toLowerCase() === search);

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

  function submit(model: AddToLogModel) {
    if (addToLog.isPending) return;
    addToLog.mutate(model);
    close();
    router.navigate("/");
  }

  function handleCreate() {
    if (exerciseName === null) {
      setExerciseName(name);
      setQuery("");
    } else {
      submit({ exerciseName, muscleGroupName: name });
    }
  }

  return (
    <View style={{ paddingBottom: keyboardHeight, gap: 16 }}>
      {choosingGroup && <Text style={styles.title}>{`Creating exercise '${exerciseName}'`}</Text>}
      <View style={styles.searchBar}>
        <SearchBar
          key={choosingGroup ? "groups" : "exercises"}
          value={query}
          onChangeText={setQuery}
          placeholder={choosingGroup ? "Select a muscle group" : "Select an exercise"}
          autoFocus
        />
      </View>
      <ScrollView key={choosingGroup ? "groups" : "exercises"} style={styles.results} keyboardShouldPersistTaps="always">
        {results.isSuccess && !results.data.length && !canCreate && (
          <Text style={styles.infoText}>
            {choosingGroup
              ? "No muscle groups. Enter the name of a muscle group to create it."
              : "No exercises. Enter the name of an exercise to create it."}
          </Text>
        )}
        {matches.map((item, index) => (
          <Pressable
            onPress={() => submit(choosingGroup ? { exerciseName, muscleGroupId: item.id } : { exerciseId: item.id })}
            key={item.id}
            style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
          >
            <Text style={[styles.optionName, index > 0 && styles.optionBorder]}>{item.name}</Text>
          </Pressable>
        ))}
        {results.isError && (
          <Text style={styles.infoText}>Could not load {choosingGroup ? "muscle groups" : "exercises"}. Please try again.</Text>
        )}
        {canCreate && (
          <Pressable onPress={handleCreate} style={({ pressed }) => [styles.createButton, pressed && styles.createPressed]}>
            <Text style={styles.createLabel}>
              {choosingGroup ? `Create exercise '${exerciseName}' for muscle group '${name}'` : `Create exercise "${name}"`}
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    ...theme.typography.pageTitle,
    marginHorizontal: theme.defaultPadding,
    textAlign: "center",
  },
  createButton: {
    backgroundColor: theme.primaryColor,
    borderRadius: 100,
    padding: theme.defaultPadding - 4,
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
  results: {
    height: 250,
  },
  option: {
    paddingHorizontal: theme.defaultPadding,
  },
  optionPressed: {
    backgroundColor: theme.surfaceColor,
  },
  optionBorder: {
    borderTopColor: theme.borderColor,
    borderTopWidth: 1,
  },
  optionName: {
    ...theme.typography.body,
    paddingTop: 12,
    paddingBottom: 12,
  },
});
