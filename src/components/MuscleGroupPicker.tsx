import SearchBar from "@/components/SearchBar";
import FloatingModal, { floatingModalStyles } from "@/design/components/FloatingModal";
import { theme } from "@/design/theme";
import type { MuscleGroup } from "@/domain/MuscleGroup/MuscleGroup";
import { useGetAllMuscleGroups } from "@/services/muscleGroupService";
import { ChevronDown } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Props {
  value: MuscleGroup | null;
  onSelect: (muscleGroupId: string) => void;
}

export default function MuscleGroupPicker({ value, onSelect }: Props) {
  const { data: groups, isFetching, error } = useGetAllMuscleGroups({ enabled: false });
  const field = useRef<View>(null);
  const [width, setWidth] = useState<number>();
  const [top, setTop] = useState<number | null>(null);
  const [keyboardTop, setKeyboardTop] = useState<number>();
  const [query, setQuery] = useState("");
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const search = query.trim().toLowerCase();
  const options = groups?.filter((group) => group.name.toLowerCase().includes(search));
  const availableHeight = Math.min(height - insets.bottom, keyboardTop ?? height) - (top ?? 0);
  const maxHeight = Math.max(0, Math.min((height * 2) / 3, availableHeight));

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", (event) => {
      setKeyboardTop(event.endCoordinates.screenY);
    });
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => {
      setKeyboardTop(undefined);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  function open() {
    setQuery("");
    field.current?.measureInWindow((_, y) => setTop(y));
  }

  function emptyMessage() {
    if (!groups) {
      if (isFetching) return "Loading...";
      return error ? `Could not load muscle groups: ${error.message}` : "Muscle groups unavailable";
    }
    return groups.length ? "no matching muscle groups" : "no muscle groups";
  }

  return (
    <View ref={field} style={styles.field} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <FloatingModal
        accessibilityLabel="muscle group"
        position="topLeft"
        isOpen={top !== null}
        onOpen={open}
        onClose={() => setTop(null)}
        button={
          <View style={[styles.pill, { width }]}>
            <Text style={[styles.value, !value && theme.typography.secondary]} numberOfLines={1}>
              {value?.name ?? "Select muscle group"}
            </Text>
            <ChevronDown color={theme.secondaryTextColor} size={18} />
          </View>
        }
      >
        <View style={[floatingModalStyles.content, styles.dropdown, { width, maxHeight }]}>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Search muscle groups" autoFocus />
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.options}>
            {options?.map((group) => (
              <Pressable
                key={group.id}
                onPress={() => {
                  setTop(null);
                  onSelect(group.id);
                }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <Text style={theme.typography.body}>{group.name}</Text>
              </Pressable>
            ))}
            {!options?.length && <Text style={[styles.option, theme.typography.secondary]}>{emptyMessage()}</Text>}
          </ScrollView>
        </View>
      </FloatingModal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: theme.surfaceColor,
  },
  value: {
    ...theme.typography.body,
    flex: 1,
  },
  dropdown: {
    backgroundColor: theme.surfaceColor,
    borderWidth: 0,
    borderRadius: 18,
    padding: 0,
    gap: 0,
  },
  options: {
    flexGrow: 0,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  option: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  pressed: {
    backgroundColor: theme.backgroundSelected,
  },
});
