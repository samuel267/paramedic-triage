import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../store';
import { setIsOnline, setPendingCount } from '../store/connectivitySlice';
import { processSyncQueue } from '../store/triageSlice';
import { DatabaseService } from '../services/DatabaseService';

/**
 * useNetworkSync — attaches NetInfo and AppState listeners for the app lifetime.
 *
 * Behaviour:
 *  - On mount: fetches current connectivity state and pending count.
 *  - On offline → online transition: automatically triggers the sync queue.
 *  - On online → offline transition: updates Redux state so the UI shows the banner.
 *  - On app foregrounding (device lifecycle): re-fetches network state and triggers sync.
 *  - Cleans up all listeners on unmount to prevent memory leaks.
 */
export function useNetworkSync() {
  const dispatch = useDispatch<AppDispatch>();
  const wasOnlineRef = useRef<boolean | null>(null);

  useEffect(() => {
    // Fetch initial state
    NetInfo.fetch().then(async (state) => {
      const isOnline = state.isConnected === true && state.isInternetReachable !== false;
      dispatch(setIsOnline(isOnline));
      wasOnlineRef.current = isOnline;

      const pendingCount = await DatabaseService.getPendingCount();
      dispatch(setPendingCount(pendingCount));

      // If we start the app online with pending records, sync them
      if (isOnline && pendingCount > 0) {
        dispatch(processSyncQueue());
      }
    });

    // Listen for network connectivity changes
    const unsubscribeNetInfo = NetInfo.addEventListener(async (state) => {
      const isOnline = state.isConnected === true && state.isInternetReachable !== false;
      dispatch(setIsOnline(isOnline));

      // Trigger sync only on the offline → online transition
      if (isOnline && wasOnlineRef.current === false) {
        const pendingCount = await DatabaseService.getPendingCount();
        dispatch(setPendingCount(pendingCount));

        if (pendingCount > 0) {
          dispatch(processSyncQueue());
        }
      }

      wasOnlineRef.current = isOnline;
    });

    // Listen for AppState changes (device lifecycle transitions)
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        const state = await NetInfo.fetch();
        const isOnline = state.isConnected === true && state.isInternetReachable !== false;
        dispatch(setIsOnline(isOnline));
        wasOnlineRef.current = isOnline;

        const pendingCount = await DatabaseService.getPendingCount();
        dispatch(setPendingCount(pendingCount));

        if (isOnline && pendingCount > 0) {
          dispatch(processSyncQueue());
        }
      }
    };

    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      unsubscribeNetInfo();
      appStateSubscription.remove();
    };
  }, [dispatch]);
}

