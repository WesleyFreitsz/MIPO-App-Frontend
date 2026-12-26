import React, { useState } from "react";
import { View } from "react-native";
import { RotateCcw } from "lucide-react-native";
import { Button, Character, MipoText, Screen } from "./ui";
import { useAuth } from "../context/AuthContext";

export function SessionUnavailable() {
  const { retrySession, signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);

  return (
    <Screen contentStyle={{ justifyContent: "center", alignItems: "center", gap: 8 }}>
      <Character name="peao9" size={150} />
      <MipoText variant="screenTitle" style={{ textAlign: "center" }}>
        A Mipo não respondeu
      </MipoText>
      <MipoText variant="body" color="muted" style={{ textAlign: "center", maxWidth: 320 }}>
        Você continua na sua conta. Só não deu para carregar seu perfil agora.
      </MipoText>
      <View style={{ alignSelf: "stretch", maxWidth: 360, width: "100%", marginHorizontal: "auto", gap: 12, marginTop: 14 }}>
        <Button label="Tentar de novo" icon={RotateCcw} variant="red" block onPress={retrySession} />
        <Button
          label="Entrar com outra conta"
          variant="ghost"
          block
          loading={leaving}
          onPress={() => {
            setLeaving(true);
            signOut().finally(() => setLeaving(false));
          }}
        />
      </View>
    </Screen>
  );
}
