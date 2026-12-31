import React from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { StickerBase, StickerGloss } from "../../motion/Sticker";
import { StickerPressable } from "../../motion/StickerPressable";
import { useTheme } from "../../theme/ThemeProvider";
import { AccentName, foregroundOn, offset, radius, stroke } from "../../theme/tokens";
import { SurfaceInk } from "./surfaceInk";

export type CardTone = "neutral" | AccentName;

export interface CardProps {
  tone?: CardTone;
  flat?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export function Card({ tone = "neutral", flat = false, style, contentStyle, children, onPress, accessibilityLabel, testID }: CardProps) {
  const { colors, scheme } = useTheme();
  const faceStyle: ViewStyle = {
    backgroundColor: tone === "neutral" ? colors.surface : colors[tone],
    borderWidth: stroke.regular,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: 12,
    ...(scheme === "dark" && tone === "neutral" ? { borderTopColor: colors.surface2 } : null),
  };

  const inked = <SurfaceInk.Provider value={tone === "neutral" ? null : foregroundOn(tone, colors)}>{children}</SurfaceInk.Provider>;

  if (onPress) {
    return (
      <StickerPressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        radius={radius.card}
        touch={flat ? "press" : "peel"}
        shadowOffset={flat ? 0 : offset.card}
        style={style}
        faceStyle={[faceStyle, contentStyle]}
      >
        {inked}
      </StickerPressable>
    );
  }

  return (
    <View testID={testID} style={style}>
      {flat ? null : <StickerBase shadowOffset={offset.card} radius={radius.card} testID={testID} />}
      <View testID={testID ? `${testID}-face` : undefined} style={[faceStyle, contentStyle]}>
        {flat ? null : <StickerGloss radius={radius.card} />}
        {inked}
      </View>
    </View>
  );
}
