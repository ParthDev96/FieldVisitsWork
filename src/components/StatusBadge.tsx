import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SyncStatus } from '../types/visit';

const labels: Record<SyncStatus, string> = {
  pending: 'Pending',
  syncing: 'Syncing',
  synced: 'Synced',
  failed: 'Failed – retrying',
};

export function StatusBadge({ status }: { status: SyncStatus }) {
  return (
    <View style={[styles.badge, styles[status]]}>
      <Text style={styles.text}>{labels[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4 },
  pending: { backgroundColor: '#fff0c2' },
  syncing: { backgroundColor: '#d9ecff' },
  synced: { backgroundColor: '#d9f7df' },
  failed: { backgroundColor: '#ffe0e0' },
  text: { color: '#243044', fontSize: 12, fontWeight: '600' },
});
