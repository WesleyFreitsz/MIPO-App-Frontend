import React from "react";
import { StyleProp, View, ViewStyle, useWindowDimensions } from "react-native";
import { useTheme } from "../../theme/ThemeProvider";
import { AccentName, radius, stroke } from "../../theme/tokens";
import { CONTENT_MAX_WIDTH, SCREEN_PADDING } from "./Screen";

export function useHeroBleed(): number {
  const { width } = useWindowDimensions();
  return Math.max(0, (width - CONTENT_MAX_WIDTH) / 2);
}

export interface HeroProps {
  children: React.ReactNode;
  tone?: "hero" | AccentName;
  color?: string;
  paddingTop?: number;
  style?: StyleProp<ViewStyle>;
}

export function Hero({ children, tone = "hero", color, paddingTop = 0, style }: HeroProps) {
  const { colors } = useTheme();
  const bleed = useHeroBleed();
  const background = color ?? colors[tone];
  return (
    <View
      style={[
        {
          marginHorizontal: -SCREEN_PADDING,
          paddingHorizontal: SCREEN_PADDING,
          paddingTop,
          paddingBottom: 18,
          backgroundColor: background,
          borderBottomWidth: stroke.thick,
          borderColor: colors.line,
          borderBottomLeftRadius: bleed ? 0 : radius.sheet,
          borderBottomRightRadius: bleed ? 0 : radius.sheet,
        },
        style,
      ]}
    >
      {bleed ? (
        <View
          pointerEvents="none"
          style={{ position: "absolute", top: 0, bottom: -stroke.thick, left: -bleed, right: -bleed, backgroundColor: background, borderBottomWidth: stroke.thick, borderColor: colors.line }}
        />
      ) : null}
      {children}
    </View>
  );
}
