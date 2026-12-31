import React, { useCallback, useRef, useState } from "react";
import { RefreshControl, View } from "react-native";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { useFocusEffect } from "@react-navigation/native";
import { Dice5, HelpCircle, UtensilsCrossed, X } from "lucide-react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../services/api";
import { errorMessage } from "../services/errors";
import { Button, EmptyState, ErrorState, IconButton, LoadingState, MipoText, Screen, ScreenHeader, SectionHeader, showAlert } from "../components/ui";
import { palettes } from "../theme/tokens";
import { Comanda } from "./loja/Comanda";
import { PresentNowCard } from "./loja/PresentNowCard";
import { PlayCallsNowCard } from "./loja/PlayCallsNowCard";
import { HelpCallSheet } from "./loja/HelpCallSheet";
import { OpenTabSheet } from "./loja/OpenTabSheet";
import { createOrderKeeper } from "./loja/orderKey";
import { haptic } from "../motion/haptics";
import { STORE_PRESENCE_KEY, useStorePresence } from "./loja/useStorePresence";
import { MY_TAB_QUERY_KEY, Order, TabWithOrders } from "./loja/lojaTypes";

interface StoreScreenProps {
  navigation: Pick<NavigationProp<ParamListBase>, "navigate">;
  inTab?: boolean;
}

const LIVE_REFRESH_MS = 15_000;

const isActive = (order: Order) => order.status === "PENDING" || order.status === "PREPARING";

export default function StoreScreen({ navigation, inTab = false }: StoreScreenProps) {
  const queryClient = useQueryClient();
  const presence = useStorePresence();
  const checkedIn = presence.data?.me.checkedIn ?? false;
  const [helpVisible, setHelpVisible] = useState(false);
  const [openTabVisible, setOpenTabVisible] = useState(false);
  const helpKeeper = useRef(createOrderKeeper()).current;

  const tabQuery = useQuery<TabWithOrders | null>({
    queryKey: MY_TAB_QUERY_KEY,
    queryFn: async () => (await api.get("/orders/tabs/mine")).data || null,
    refetchInterval: (query) => (query.state.data?.orders.some(isActive) ? LIVE_REFRESH_MS : false),
  });

  const { refetch } = tabQuery;
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  const cancelMutation = useMutation({
    mutationFn: (orderId: string) => api.delete(`/orders/${orderId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: MY_TAB_QUERY_KEY }),
    onError: (error) => showAlert("O pedido não foi cancelado", errorMessage(error)),
  });

  const helpMutation = useMutation({
    mutationFn: (data: { gameId?: string; note?: string }) =>
      api.post("/orders", helpKeeper.withKey({ items: [{ kind: "HELP", gameId: data.gameId, quantity: 1, note: data.note }] })),
    onSuccess: () => {
      helpKeeper.confirm();
      haptic.success();
      setHelpVisible(false);
      queryClient.invalidateQueries({ queryKey: MY_TAB_QUERY_KEY });
      showAlert("Monitor chamado!", "A equipe já recebeu o seu chamado.");
    },
    onError: (error) => showAlert("O monitor não foi chamado", errorMessage(error)),
  });

  const openTabMutation = useMutation({
    mutationFn: (data: { customerName: string; cardNumber: string }) => api.post("/orders/tabs", data),
    onSuccess: () => {
      setOpenTabVisible(false);
      queryClient.invalidateQueries({ queryKey: MY_TAB_QUERY_KEY });
      setHelpVisible(true);
    },
    onError: (error) => showAlert("A comanda não foi aberta", errorMessage(error)),
  });

  const callMonitor = () => {
    if (!checkedIn) return showAlert("Faça check-in primeiro", "Leia o QR code da loja para chamar um monitor.");
    if (tabQuery.data) setHelpVisible(true);
    else setOpenTabVisible(true);
  };

  const confirmCancel = (order: Order) =>
    showAlert("Cancelar pedido?", order.items.map((line) => `${line.quantity}x ${line.nameSnapshot}`).join(", "), [
      { text: "Manter", style: "cancel" },
      { text: "Cancelar pedido", style: "destructive", onPress: () => cancelMutation.mutate(order.id) },
    ]);

  const tab = tabQuery.data;

  return (
    <Screen
      scroll
      withTabBar={inTab}
      refreshControl={
        <RefreshControl
          refreshing={tabQuery.isRefetching}
          onRefresh={() => {
            tabQuery.refetch();
            queryClient.invalidateQueries({ queryKey: STORE_PRESENCE_KEY });
          }}
        />
      }
    >
      <ScreenHeader title="Na Mipo" subtitle={checkedIn ? "Você está na loja" : "Faça check-in para pedir"} />

      <PresentNowCard />

      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        <Button label="Ver cardápio" icon={UtensilsCrossed} onPress={() => navigation.navigate("Menu")} style={{ flex: 1 }} />
        <Button label="Pedir um jogo" icon={Dice5} variant="ghost" onPress={() => navigation.navigate("Menu", { tab: "GAME" })} style={{ flex: 1 }} />
      </View>
      <Button label="Chamar monitor" icon={HelpCircle} variant="ghost" block onPress={callMonitor} style={{ marginTop: 10 }} />

      <PlayCallsNowCard />

      <SectionHeader title="Minha comanda" />
      {tabQuery.isLoading ? (
        <LoadingState label="Buscando sua comanda..." skeletons={1} />
      ) : tabQuery.isError && !tab ? (
        <ErrorState onRetry={() => tabQuery.refetch()} />
      ) : tab ? (
        <Comanda
          tab={tab}
          orderAction={(order) =>
            order.status === "PENDING" ? <IconButton icon={X} size={36} accessibilityLabel="Cancelar pedido" onPress={() => confirmCancel(order)} /> : null
          }
        >
          <MipoText variant="caption" style={{ color: palettes.light.muted, marginTop: 4 }}>
            Você paga no caixa, ao fechar a comanda.
          </MipoText>
        </Comanda>
      ) : (
        <EmptyState
          character="pocao2"
          title="Comanda em branco"
          message={checkedIn ? "Escolha algo no cardápio e informe o número do seu cartão." : "Leia o QR code da loja para fazer check-in e poder pedir."}
        />
      )}

      <HelpCallSheet
        visible={helpVisible}
        loading={helpMutation.isPending}
        tab={tabQuery.data}
        onClose={() => setHelpVisible(false)}
        onSubmit={(data) => helpMutation.mutate(data)}
      />
      <OpenTabSheet
        visible={openTabVisible}
        loading={openTabMutation.isPending}
        submitLabel="Abrir comanda e chamar monitor"
        onClose={() => setOpenTabVisible(false)}
        onSubmit={(data) => openTabMutation.mutate(data)}
      />
    </Screen>
  );
}
