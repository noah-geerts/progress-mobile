import { theme } from "@/design/theme";
import { useGlobalContext } from "@/hooks/GlobalProvider";
import { Href, usePathname, useRouter } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import { Book, ChartLine, Dumbbell, Menu, Plus } from "lucide-react-native";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePanel } from "../design/hooks/PanelProvider";
import AddToLogPanel from "./AddToLogPanel";

type NavOptionProps = {
  icon: LucideIcon;
  label: string;
  route: string;
};

const optionPressed = "rgba(235, 235, 235, 0.8)";
const optionSelected = "rgba(225, 225, 225, 0.75)";
const navBackground = "rgba(255, 255, 255, 0.9)";

export function NavOption({ icon: Icon, label, route }: NavOptionProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isRouteGroupActive = pathname === route || pathname.startsWith(`${route}/`);
  const iconColor = isRouteGroupActive ? theme.primaryColor : theme.secondaryTextColor;
  const iconStroke = isRouteGroupActive ? 2.5 : 2;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: isRouteGroupActive }}
      onPress={() => {
        if (isRouteGroupActive && pathname !== route) {
          router.dismissTo(route as Href);
        } else if (!isRouteGroupActive) {
          router.navigate(route as Href);
        }
      }}
      style={({ pressed }) => [
        styles.option,
        isRouteGroupActive && { backgroundColor: optionSelected },
        pressed && { backgroundColor: optionPressed },
      ]}
      disabled={label === "Analytics"}
    >
      <Icon size={24} color={iconColor} strokeWidth={iconStroke} />
    </Pressable>
  );
}

export function NavBar() {
  const pathname = usePathname();
  const { exerciseHistoryMode } = useGlobalContext();
  const insets = useSafeAreaInsets();
  const { open } = usePanel();

  if (exerciseHistoryMode.state === "OFF") {
    return (
      <View
        style={styles.container}
        onStartShouldSetResponderCapture={() => pathname.startsWith("/exercises/") && Keyboard.isVisible()}
        onResponderRelease={Keyboard.dismiss}
      >
        <View style={[styles.navBar, { marginBottom: insets.bottom }]}>
          <NavOption icon={Book} label="Log" route="/" />
          <NavOption icon={Dumbbell} label="Exercises" route="/exercises" />

          <Pressable
            accessibilityLabel="Add"
            accessibilityRole="button"
            onPress={() => open(<AddToLogPanel />)}
            style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
          >
            <Plus color="#ffffff" size={27} strokeWidth={2.75} />
          </Pressable>

          <NavOption icon={ChartLine} label="Analytics" route="/analytics" />
          <NavOption icon={Menu} label="Menu" route="/menu" />
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    bottom: 0,
  },
  navBar: {
    alignItems: "center",
    backgroundColor: navBackground,
    borderColor: "white",
    borderRadius: 34,
    borderWidth: 0.7,
    flexDirection: "row",
    height: 50,
    justifyContent: "space-around",
    shadowColor: "black",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    width: "90%",
  },
  option: {
    alignItems: "center",
    borderRadius: 26,
    height: 44,
    justifyContent: "center",
    width: 64,
    paddingHorizontal: 12,
  },
  addButton: {
    alignItems: "center",
    backgroundColor: theme.primaryColor,
    borderRadius: 25,
    height: 44,
    justifyContent: "center",
    shadowColor: "black",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    width: 44,
  },
  addButtonPressed: {
    backgroundColor: theme.primaryPressed,
    transform: [{ scale: 1.06 }],
  },
});
