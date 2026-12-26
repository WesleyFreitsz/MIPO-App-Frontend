import React from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import Animated, { SharedValue, useAnimatedStyle } from "react-native-reanimated";

const PERSPECTIVE = 900;

interface TwoSidedProps {
  angle: SharedValue<number>;
  front: React.ReactNode;
  back: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const facesViewer = (degrees: number) => {
  "worklet";
  return Math.cos((degrees * Math.PI) / 180) >= 0;
};

export function TwoSided({ angle, front, back, style }: TwoSidedProps) {
  const frontStyle = useAnimatedStyle(() => ({
    opacity: facesViewer(angle.value) ? 1 : 0,
    transform: [{ perspective: PERSPECTIVE }, { rotateY: `${angle.value}deg` }],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: facesViewer(angle.value) ? 0 : 1,
    transform: [{ perspective: PERSPECTIVE }, { rotateY: `${angle.value + 180}deg` }],
  }));

  return (
    <View style={style}>
      <Animated.View style={frontStyle}>{front}</Animated.View>
      <Animated.View style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, backStyle]}>{back}</Animated.View>
    </View>
  );
}
