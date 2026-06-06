import NetInfo from "@react-native-community/netinfo";
import { useEffect, useState } from "react";

export function useNetworkStatus(): { isOnline: boolean; isInternetReachable: boolean | null } {
  const [status, setStatus] = useState({
    isOnline: false,
    isInternetReachable: null as boolean | null
  });

  useEffect(() => {
    return NetInfo.addEventListener((state) => {
      setStatus({
        isOnline: Boolean(state.isConnected),
        isInternetReachable: state.isInternetReachable
      });
    });
  }, []);

  return status;
}
