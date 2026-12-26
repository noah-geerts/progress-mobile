import Header from "@/components/Header";
import MuscleGroupCard, { type MuscleGroupWithExercises } from "@/components/MuscleGroupCard";
import SearchBar from "@/components/SearchBar";
import { theme } from "@/design/theme";
import type { Exercise } from "@/domain/Exercise/Exercise";
import type { MuscleGroup } from "@/domain/MuscleGroup/MuscleGroup";
import { useGetAllExercises } from "@/services/exerciseService";
import { useGetAllMuscleGroups } from "@/services/muscleGroupService";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

function groupExercises(groups: MuscleGroup[], exercises: Exercise[]) {
  const byId = new Map<string, MuscleGroupWithExercises>();
  for (const group of groups) {
    byId.set(group.id, { ...group, exercises: [] });
  }

  const unassigned: Exercise[] = [];
  for (const exercise of exercises) {
    const group = exercise.muscleGroup;
    if (!group) {
      unassigned.push(exercise);
      continue;
    }

    // The exercise query can refresh before the group list does.
    const existing = byId.get(group.id);
    if (existing) existing.exercises.push(exercise);
    else byId.set(group.id, { ...group, exercises: [exercise] });
  }

  const muscleGroups = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  if (unassigned.length) {
    muscleGroups.unshift({ id: null, name: "Uncategorized", exercises: unassigned });
  }
  return muscleGroups;
}

export default function Exercises() {
  const exercises = useGetAllExercises();
  const groups = useGetAllMuscleGroups();
  const [query, setQuery] = useState("");
  const clearSearch = useCallback(() => setQuery(""), []);
  useFocusEffect(clearSearch);

  const allMuscleGroups = useMemo(() => groupExercises(groups.data ?? [], exercises.data ?? []), [groups.data, exercises.data]);
  const search = query.trim().toLowerCase();
  const muscleGroups = useMemo(() => {
    if (!search) return allMuscleGroups;
    return allMuscleGroups
      .map((group) => ({
        ...group,
        exercises: group.exercises.filter((exercise) => exercise.name.toLowerCase().includes(search)),
      }))
      .filter((group) => group.exercises.length > 0);
  }, [allMuscleGroups, search]);
  const insets = useSafeAreaInsets();
  const topBuffer = insets.top + 65;
  const bottomBuffer = insets.bottom + 50 + theme.defaultPadding;

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <Header>
        <View style={styles.searchBar}>
          <SearchBar value={query} onChangeText={setQuery} onFocus={clearSearch} placeholder="Search exercises" />
        </View>
      </Header>

      {exercises.isLoading || groups.isLoading ? (
        <ActivityIndicator color={theme.primaryColor} style={{ marginTop: topBuffer }} />
      ) : exercises.error || groups.error ? (
        <Text style={[styles.statusText, { marginTop: topBuffer }]}>
          {exercises.error
            ? `Could not load exercises: ${exercises.error.message}`
            : `Could not load muscle groups: ${groups.error?.message}`}
        </Text>
      ) : (
        <FlatList
          data={muscleGroups}
          keyExtractor={(group) => group.id ?? "unassigned"}
          renderItem={({ item }) => <MuscleGroupCard muscleGroup={item} />}
          ItemSeparatorComponent={() => <View style={styles.divider} />}
          keyboardShouldPersistTaps="never"
          ListEmptyComponent={<Text style={styles.statusText}>no exercises</Text>}
          contentContainerStyle={{ paddingTop: topBuffer, paddingBottom: bottomBuffer }}
          contentInsetAdjustmentBehavior="never"
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.backgroundColor,
    flex: 1,
  },
  searchBar: {
    marginTop: 8,
    flex: 1,
  },
  divider: {
    backgroundColor: theme.surfaceColor,
    height: 8,
  },
  statusText: {
    ...theme.typography.secondary,
    lineHeight: 21,
    textAlign: "center",
  },
});
