import React, { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { MipoText } from "../../components/ui";
import { useTheme } from "../../theme/ThemeProvider";
import { fontFamily, palettes, stroke } from "../../theme/tokens";
import { comandaPath } from "./comandaPaper";
import { formatBRL, minutesAgo, Order, ORDER_STATUS_LABEL, OrderStatus, TabWithOrders } from "./lojaTypes";

const ink = palettes.light.text;
const fadedInk = palettes.light.muted;
const SHADOW = 5;

const stampInk: Record<OrderStatus, string> = {
  PENDING: "#8F5200",
  PREPARING: "#1F7562",
  DONE: "#3F6B12",
  CANCELED: "#B81C21",
};

function Stamp({ status }: { status: OrderStatus }) {
  const color = stampInk[status];
  return (
    <View style={{ borderWidth: 2, borderRadius: 6, borderColor: color, paddingHorizontal: 8, paddingVertical: 1, transform: [{ rotate: "-4deg" }] }}>
      <MipoText variant="button" style={{ color, fontSize: 14 }}>
        {ORDER_STATUS_LABEL[status]}
      </MipoText>
    </View>
  );
}

function CutLine() {
  return <View style={{ height: 0, borderWidth: 1, borderStyle: "dashed", borderRadius: 1, borderColor: fadedInk, marginVertical: 12 }} />;
}

function OrderLines({ order, now, action }: { order: Order; now?: number; action?: React.ReactNode }) {
  const canceled = order.status === "CANCELED";
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <MipoText variant="caption" style={{ color: fadedInk, flex: 1 }}>
          {[minutesAgo(order.createdAt, now), order.tableLabel ? `mesa ${order.tableLabel}` : null].filter(Boolean).join(", ")}
        </MipoText>
        <Stamp status={order.status} />
        {action}
      </View>
      {order.items.map((line) => (
        <View key={line.id} style={{ flexDirection: "row", alignItems: "flex-end", gap: 6 }}>
          <MipoText variant="bodyBold" style={{ color: ink, flexShrink: 1, textDecorationLine: canceled ? "line-through" : "none" }}>
            {`${line.quantity}x ${line.nameSnapshot}`}
          </MipoText>
          <View style={{ flex: 1, minWidth: 12, height: 0, borderWidth: 1, borderStyle: "dotted", borderRadius: 1, borderColor: fadedInk, marginBottom: 6 }} />
          <MipoText variant="bodyBold" style={{ color: ink }}>
            {line.kind === "MENU" ? formatBRL(line.unitPrice * line.quantity) : "na mesa"}
          </MipoText>
        </View>
      ))}
      {canceled && order.canceledReason ? (
        <MipoText variant="caption" style={{ color: stampInk.CANCELED }}>
          {order.canceledReason}
        </MipoText>
      ) : null}
    </View>
  );
}

interface ComandaProps {
  tab: TabWithOrders;
  now?: number;
  orderAction?: (order: Order) => React.ReactNode;
  children?: React.ReactNode;
}

export function Comanda({ tab, now, orderAction, children }: ComandaProps) {
  const { colors } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const path = comandaPath(size.width, size.height);

  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
      style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 28, marginRight: SHADOW }}
    >
      {size.width > 0 ? (
        <View pointerEvents="none" style={{ position: "absolute", top: -2, left: -2 }}>
          <Svg width={size.width + SHADOW + 4} height={size.height + SHADOW + 4} viewBox={`-2 -2 ${size.width + SHADOW + 4} ${size.height + SHADOW + 4}`}>
            <Path d={path} fill={colors.shadow} transform={`translate(${SHADOW} ${SHADOW})`} />
            <Path d={path} fill={palettes.light.paper} stroke={colors.line} strokeWidth={stroke.regular} strokeLinejoin="round" />
            <Circle cx={size.width / 2} cy={16} r={7} fill={colors.bg} stroke={colors.line} strokeWidth={stroke.regular} />
          </Svg>
        </View>
      ) : null}

      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 24, paddingTop: 12 }}>
        <View>
          <MipoText variant="caption" style={{ color: fadedInk }}>
            {tab.status === "OPEN" ? "Cartão" : "Cartão, comanda fechada"}
          </MipoText>
          <MipoText style={{ fontFamily: fontFamily.display, fontSize: 36, lineHeight: 40, color: ink }}>{tab.cardNumber}</MipoText>
        </View>
        <MipoText variant="cardTitle" numberOfLines={2} style={{ color: ink, flexShrink: 1, textAlign: "right" }}>
          {tab.customerName}
        </MipoText>
      </View>
      <CutLine />

      {tab.orders.length === 0 ? (
        <MipoText variant="body" style={{ color: fadedInk }}>
          Nenhum pedido ainda.
        </MipoText>
      ) : (
        <View style={{ gap: 14 }}>
          {tab.orders.map((order) => (
            <OrderLines key={order.id} order={order} now={now} action={orderAction?.(order)} />
          ))}
        </View>
      )}

      <CutLine />
      <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
        <MipoText variant="cardTitle" style={{ color: ink }}>
          Total estimado
        </MipoText>
        <MipoText style={{ fontFamily: fontFamily.display, fontSize: 26, lineHeight: 32, color: ink }}>{formatBRL(tab.total)}</MipoText>
      </View>
      {children}
    </View>
  );
}
