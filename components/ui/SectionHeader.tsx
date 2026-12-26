import React from "react";
import { View } from "react-native";
import { Button } from "./Button";
import { MipoText } from "./Text";

export interface SectionHeaderProps {
  title: string;
  action?: { label: string; accessibilityLabel?: string; onPress: () => void };
}

export function SectionHeader({ title, action }: SectionHeaderProps) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 20, marginBottom: 12 }}>
      <MipoText variant="section" accessibilityRole="header" style={{ flexShrink: 1 }}>
        {title}
      </MipoText>
      {action ? (
        <Button label={action.label} accessibilityLabel={action.accessibilityLabel} variant="ghost" size="sm" onPress={action.onPress} style={{ marginRight: 4 }} />
      ) : null}
    </View>
  );
}
