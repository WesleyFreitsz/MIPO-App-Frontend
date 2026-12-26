import { useEffect, useRef, useState } from "react";
import { useSocket } from "../../context/SocketContext";
import type { Order, OrderTab } from "./lojaTypes";

interface StaffSocketHandlers {
  onNewOrder: (order: Order) => void;
  onOrderUpdated: (order: Order) => void;
  onTabClosed: (tab: OrderTab) => void;
}

export function useStaffSocket(handlers: StaffSocketHandlers) {
  const { storeSocket } = useSocket();
  const [connected, setConnected] = useState(false);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!storeSocket) return;
    const listeners = {
      connect: () => setConnected(true),
      disconnect: () => setConnected(false),
      "order:new": (order: Order) => handlersRef.current.onNewOrder(order),
      "order:updated": (order: Order) => handlersRef.current.onOrderUpdated(order),
      "tab:closed": (tab: OrderTab) => handlersRef.current.onTabClosed(tab),
    };
    setConnected(storeSocket.connected);
    Object.entries(listeners).forEach(([event, listener]) => storeSocket.on(event, listener));
    return () => {
      Object.entries(listeners).forEach(([event, listener]) => storeSocket.off(event, listener));
      setConnected(false);
    };
  }, [storeSocket]);

  return connected;
}
