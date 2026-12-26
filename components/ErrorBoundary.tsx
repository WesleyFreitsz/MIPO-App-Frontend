import React from "react";
import { RotateCcw } from "lucide-react-native";
import { Button, Character, MipoText, Screen } from "./ui";
import { queryClient } from "../services/queryClient";

interface ErrorBoundaryState {
  failed: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Erro de tela", error, info.componentStack);
  }

  private restart = () => {
    queryClient.clear();
    this.setState({ failed: false });
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Screen contentStyle={{ justifyContent: "center", alignItems: "center", gap: 8 }}>
        <Character name="quebraCabeca3" size={160} />
        <MipoText variant="screenTitle" accessibilityRole="header" style={{ textAlign: "center" }}>
          Faltou uma peça aqui
        </MipoText>
        <MipoText variant="body" color="muted" style={{ textAlign: "center", maxWidth: 320 }}>
          Essa tela quebrou. Seus pedidos e conversas continuam salvos na Mipo.
        </MipoText>
        <Button label="Voltar ao início" icon={RotateCcw} variant="red" onPress={this.restart} style={{ alignSelf: "center", marginTop: 14 }} />
      </Screen>
    );
  }
}
