import React from "react";
import { StyleSheet, View } from "react-native";
import Animated, { SharedValue, useAnimatedStyle } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "../theme/ThemeProvider";
import { PAPER_THICKNESS, offset, stroke } from "../theme/tokens";

export function StickerBase({ shadowOffset, radius, testID }: { shadowOffset: number; radius: number; testID?: string }) {
  const { colors } = useTheme();
  const slab = (distance: number, backgroundColor: string, slabTestID?: string) => (
    <View
      testID={slabTestID}
      pointerEvents="none"
      style={{
        position: "absolute",
        top: distance,
        left: distance,
        right: -distance,
        bottom: -distance,
        borderRadius: radius,
        backgroundColor,
      }}
    />
  );
  return (
    <>
      {slab(shadowOffset, colors.shadow, testID ? `${testID}-shadow` : undefined)}
      {shadowOffset > offset.small ? slab(PAPER_THICKNESS, colors.cardboard) : null}
    </>
  );
}

export function StickerGloss({ radius, glint = true }: { radius: number; glint?: boolean }) {
  const { colors } = useTheme();
  const start = Math.max(8, radius * 0.65);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: Math.max(0, radius - stroke.regular), overflow: "hidden" }]}>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, backgroundColor: colors.shade }} />
      {glint ? (
        <>
          <View style={{ position: "absolute", top: 3, left: start, width: 16, height: 3, borderRadius: 2, backgroundColor: colors.gloss }} />
          <View style={{ position: "absolute", top: 3, left: start + 20, width: 4, height: 3, borderRadius: 2, backgroundColor: colors.gloss }} />
        </>
      ) : null}
    </View>
  );
}

const CORNER = 30;

export function PeelingCorner({ progress }: { progress: SharedValue<number> }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => ({ transform: [{ scale: progress.value }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: "absolute", right: -stroke.regular, bottom: -stroke.regular, width: CORNER, height: CORNER, transformOrigin: "100% 100%" },
        style,
      ]}
    >
      <Svg width={CORNER} height={CORNER} viewBox="0 0 30 30">
        <Path d="M30 0V10Q30 30 10 30H0Z" fill={colors.shadow} />
        <Path d="M29 1L1 29Q3 15 9 9Q15 3 29 1Z" fill={colors.paper} stroke={colors.line} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}
