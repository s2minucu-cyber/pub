import { useFonts } from "expo-font";
import { Ionicons, Feather } from "@expo/vector-icons";

export function useIconFonts() {
  const [loaded, error] = useFonts({
    ...Ionicons.font,
    ...Feather.font,
  });
  return [loaded, error] as const;
}
