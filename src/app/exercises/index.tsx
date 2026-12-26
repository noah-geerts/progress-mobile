import Header from "@/components/Header";
import SearchBar from "@/components/SearchBar";
import { theme } from "@/design/theme";
import type { Exercise } from "@/domain/Exercise/Exercise";
import type { MuscleGroup } from "@/domain/MuscleGroup/MuscleGroup";
import { useGetAllExercises } from "@/services/exerciseService";
import { useGetAllMuscleGroups } from "@/services/muscleGroupService";
import { useFocusEffect, useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

function groupExercises(groups: MuscleGroup[], exercises: Exercise[]) {
  const byId = new Map<string, { key: string; name: string; data: Exercise[] }>();
  for (const group of groups) {
    byId.set(group.id, { key: group.id, name: group.name, data: [] });
  }

  const unassigned: Exercise[] = [];
  for (const exercise of exercises) {
    const group = exercise.muscleGroup;
    if (!group) {
      unassigned.push(exercise);
      continue;
    }

    // The exercise query can refresh before the group list does.
    const section = byId.get(group.id);
    if (section) section.data.push(exercise);
    else byId.set(group.id, { key: group.id, name: group.name, data: [exercise] });
  }

  const sections = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  if (unassigned.length) {
    sections.unshift({ key: "unassigned", name: "Uncategorized", data: unassigned });
  }
  return sections;
}

export default function Exercises() {
  const router = useRouter();
  const exercises = useGetAllExercises();
  const groups = useGetAllMuscleGroups();
  const [query, setQuery] = useState("");
  const clearSearch = useCallback(() => setQuery(""), []);
  useFocusEffect(clearSearch);

  const allSections = useMemo(() => groupExercises(groups.data ?? [], exercises.data ?? []), [groups.data, exercises.data]);
  const search = query.trim().toLowerCase();
  const sections = useMemo(() => {
    if (!search) return allSections;
    return allSections.map((section) => ({
      ...section,
      data: section.data.filter((exercise) => exercise.name.toLowerCase().includes(search)),
    }));
  }, [allSections, search]);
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
        <SectionList
          sections={sections}
          keyboardShouldPersistTaps="handled"
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <View style={styles.groupHeader}>
              <Text style={styles.groupName}>{section.name}</Text>
              {section.key === "unassigned" && (
                <Text style={styles.description}>
                  We suggest adding a muscle group to these exercises so we can better analyze your progress
                </Text>
              )}
              {!section.data.length && <Text style={styles.description}>no exercises</Text>}
            </View>
          )}
          renderSectionFooter={({ section }) => (
            <View style={styles.groupFooter}>{section !== sections[sections.length - 1] && <View style={styles.divider} />}</View>
          )}
          initialNumToRender={30}
          maxToRenderPerBatch={30}
          updateCellsBatchingPeriod={50}
          windowSize={3}
          keyExtractor={(exercise) => exercise.id}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: "/exercises/[id]", params: { id: item.id } })}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <Text style={styles.name}>{item.name}</Text>
              <ChevronRight color={theme.secondaryTextColor} size={18} />
            </Pressable>
          )}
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
  groupHeader: {
    paddingTop: theme.defaultPadding,
    paddingHorizontal: theme.defaultPadding,
    paddingBottom: 12,
    gap: 12,
  },
  groupName: {
    ...theme.typography.cardTitle,
    lineHeight: 24,
  },
  description: {
    ...theme.typography.secondary,
    lineHeight: 21,
  },
  groupFooter: {
    paddingTop: theme.defaultPadding,
  },
  divider: {
    backgroundColor: theme.surfaceColor,
    height: 8,
  },
  row: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: theme.defaultPadding,
  },
  rowPressed: {
    backgroundColor: theme.backgroundPressed,
  },
  name: {
    flex: 1,
    ...theme.typography.body,
  },
  separator: {
    backgroundColor: theme.borderColor,
    height: StyleSheet.hairlineWidth,
    marginHorizontal: theme.defaultPadding,
  },
  statusText: {
    ...theme.typography.secondary,
    lineHeight: 21,
    textAlign: "center",
  },
});
