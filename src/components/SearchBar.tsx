import { theme } from "@/design/theme";
import { X } from "lucide-react-native";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

interface Props {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onFocus?: () => void;
}

export default function SearchBar({ value, onChangeText, ...inputProps }: Props) {
  return (
    <View style={styles.searchBar}>
      <TextInput
        style={styles.searchInput}
        placeholderTextColor={theme.secondaryTextColor}
        value={value}
        onChangeText={onChangeText}
        {...inputProps}
      />
      {value !== "" && (
        <Pressable style={({ pressed }) => [styles.clearButton, pressed && styles.pressed]} onPress={() => onChangeText("")} hitSlop={20}>
          <X color="white" size={12} strokeWidth={3} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    height: 36,
    borderRadius: 24,
    backgroundColor: theme.surfaceColor,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  searchInput: {
    ...theme.typography.body,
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
});
