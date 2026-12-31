import React from "react";
import { View } from "react-native";
import { useNetInfo } from "@react-native-community/netinfo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Coffee, WifiOff } from "lucide-react-native";
import { MipoText } from "./ui";
import { useServerWaking } from "../services/serverWake";
import { useTheme } from "../theme/ThemeProvider";
import { stroke } from "../theme/tokens";

export function ConnectionBanner() {
  const { isConnected } = useNetInfo();
  const waking = useServerWaking();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const offline = isConnected === false;

  if (!offline && !waking) return null;

  const Icon = offline ? WifiOff : Coffee;
  const foreground = offline ? colors.onPink : colors.onColor;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={{
        position: "absolute",
        top: insets.top + 6,
        alignSelf: "center",
        maxWidth: "92%",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 16,
        borderWidth: stroke.regular,
        borderColor: colors.line,
        backgroundColor: offline ? colors.redInk : colors.yellow,
      }}
    >
      <Icon size={16} color={foreground} strokeWidth={2.4} />
      <MipoText variant="caption" style={{ color: foreground, flexShrink: 1 }}>
        {offline ? "Sem conexão. Mostrando o que já estava salvo." : "Acordando o servidor da Mipo. Leva até um minuto."}
      </MipoText>
    </View>
  );
}
