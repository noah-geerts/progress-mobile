import Header from "@/components/Header";
import { theme } from "@/design/theme";
import { useGetAllExercises } from "@/services/exerciseService";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function Exercises() {
  const router = useRouter();
  const { data: exercises, isLoading, error } = useGetAllExercises();
  const insets = useSafeAreaInsets();
  const topBuffer = insets.top + 65 + 12;
  const bottomBuffer = insets.bottom + 50 + 16;

  return (
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <Header>
        <Text style={styles.title}>Exercises</Text>
      </Header>

      {isLoading ? (
        <ActivityIndicator color={theme.primaryColor} style={{ marginTop: topBuffer }} />
      ) : error ? (
        <Text style={[styles.statusText, { marginTop: topBuffer }]}>Could not load exercises: {error.message}</Text>
      ) : (
        <FlatList
          data={exercises}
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
  title: {
    color: theme.primaryTextColor,
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0,
    lineHeight: 24,
    textAlign: "center",
  },
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  rowPressed: {
    backgroundColor: theme.backgroundPressed,
  },
  name: {
    flex: 1,
    color: theme.primaryTextColor,
    fontSize: 16,
  },
  separator: {
    backgroundColor: theme.borderColor,
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 24,
  },
  statusText: {
    color: theme.secondaryTextColor,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
});
