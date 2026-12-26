import React, { useCallback, useEffect, useMemo } from "react";
import { Pressable, View } from "react-native";
import { Easing, useSharedValue, withTiming } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";
import { haptic } from "../../motion/haptics";
import { useReducedMotion } from "../../motion/reducedMotion";
import { TwoSided } from "../../motion/TwoSided";
import type { CardTone } from "../ui/Card";
import { palettes } from "../../theme/tokens";
import { TokenColors, tokenSvg } from "./tokenArt";

const SPIN_MS = 1_100;
const LOCKED: TokenColors = { rim: "#D9CDB4", side: "#B3A588", notch: "#F3E7C9", face: "#E9DFC9" };
const SIDES: Record<CardTone, string> = {
  neutral: "#CDB98A",
  yellow: "#C2A800",
  red: "#9C1318",
  pink: "#A20A4A",
  lime: "#879E1C",
  teal: "#4E9C88",
  blue: "#2F4DA6",
  lilac: "#8E77C4",
  orange: "#B96E0C",
};

function tokenColors(tone: CardTone): TokenColors {
  const light = palettes.light;
  return {
    rim: tone === "neutral" ? light.sunken : light[tone],
    side: SIDES[tone],
    notch: tone === "pink" || tone === "red" || tone === "blue" ? light.yellow : light.bg,
    face: light.paper,
  };
}

interface AchievementTokenProps {
  tone: CardTone;
  size: number;
  locked?: boolean;
  spinLabel?: string;
  children?: React.ReactNode;
}

export function AchievementToken({ tone, size, locked = false, spinLabel, children }: AchievementTokenProps) {
  const reducedMotion = useReducedMotion();
  const angle = useSharedValue(0);
  const colors = locked ? LOCKED : tokenColors(tone);
  const front = useMemo(() => tokenSvg(colors, locked ? "lock" : "empty"), [locked, tone]);
  const back = useMemo(() => tokenSvg({ ...colors, face: colors.rim }, "star"), [locked, tone]);
  const spins = Boolean(spinLabel) && !locked;

  const spin = useCallback(() => {
    if (reducedMotion) return;
    angle.value = 0;
    angle.value = withTiming(720, { duration: SPIN_MS, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  }, [angle, reducedMotion]);

  useEffect(() => {
    if (spins) spin();
  }, [spins, spin]);

  const face = (
    <View style={{ width: size, height: size }}>
      <SvgXml xml={front} width={size} height={size} />
      {locked ? null : (
        <View style={{ position: "absolute", top: size * 0.21, left: size * 0.23, width: size * 0.54, height: size * 0.54, alignItems: "center", justifyContent: "center" }}>
          {children}
        </View>
      )}
    </View>
  );

  if (!spins) return face;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spinLabel}
      onPress={() => {
        haptic.tap();
        spin();
      }}
    >
      <TwoSided angle={angle} front={face} back={<SvgXml xml={back} width={size} height={size} />} />
    </Pressable>
  );
}
