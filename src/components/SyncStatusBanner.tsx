import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../store';

export const SyncStatusBanner: React.FC = () => {
  const { isOnline, isSyncing, pendingCount, syncProgress } = useSelector(
    (state: RootState) => state.connectivity
  );

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isSyncing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.5,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [isSyncing]);

  if (isOnline && !isSyncing && pendingCount === 0) {
    return (
      <View style={[styles.banner, styles.onlineBanner]}>
        <Text style={styles.dot}>●</Text>
        <Text style={styles.text}>Connected — All records synced</Text>
      </View>
    );
  }

  if (!isOnline) {
    return (
      <View style={[styles.banner, styles.offlineBanner]}>
        <Text style={styles.icon}>📵</Text>
        <View>
          <Text style={styles.text}>OFFLINE — Saving locally</Text>
          {pendingCount > 0 && (
            <Text style={styles.subtext}>{pendingCount} record(s) queued for sync</Text>
          )}
        </View>
      </View>
    );
  }

  if (isSyncing) {
    const progressText = syncProgress
      ? `${syncProgress.current}/${syncProgress.total}`
      : pendingCount > 0
      ? `${pendingCount} record(s)`
      : '';

    return (
      <View style={[styles.banner, styles.syncingBanner]}>
        <Animated.Text style={[styles.icon, { opacity: pulseAnim }]}>🔄</Animated.Text>
        <View>
          <Text style={styles.text}>Syncing {progressText}</Text>
          <Text style={styles.subtext}>Uploading queued records...</Text>
        </View>
      </View>
    );
  }

  // Online but still has pending (failed records)
  if (pendingCount > 0) {
    return (
      <View style={[styles.banner, styles.pendingBanner]}>
        <Text style={styles.icon}>⚠️</Text>
        <Text style={styles.text}>{pendingCount} record(s) pending upload</Text>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
  },
  onlineBanner: {
    backgroundColor: '#0D1F12',
    borderBottomColor: '#1B4332',
  },
  offlineBanner: {
    backgroundColor: '#2D0A09',
    borderBottomColor: '#5C1A18',
  },
  syncingBanner: {
    backgroundColor: '#2D2006',
    borderBottomColor: '#5C4200',
  },
  pendingBanner: {
    backgroundColor: '#2D2006',
    borderBottomColor: '#5C4200',
  },
  dot: {
    color: '#3FB950',
    fontSize: 10,
  },
  icon: {
    fontSize: 16,
  },
  text: {
    color: '#E6EDF3',
    fontSize: 13,
    fontWeight: '600',
  },
  subtext: {
    color: '#8B949E',
    fontSize: 11,
    marginTop: 1,
  },
});
