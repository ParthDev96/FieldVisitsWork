import React, { useMemo } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBadge } from '../components/StatusBadge';
import { outcomeLabels, useVisits } from '../state/VisitsProvider';
import type { Visit } from '../types/visit';
import type { RootStackParamList } from '../../App';

type Navigation = NativeStackNavigationProp<RootStackParamList, 'Visits'>;

const isToday = (timestamp: number) => {
  const date = new Date(timestamp);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return date >= start && date < end;
};
const formatTime = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

export function VisitsScreen() {
  const navigation = useNavigation<Navigation>();
  const {
    visits,
    isLoading,
    isOnline,
    isSimulateOffline,
    unsyncedCount,
    refresh,
    setSimulateOffline,
  } = useVisits();
  const todaysVisits = useMemo(
    () =>
      visits
        .filter(visit => isToday(visit.createdAt))
        .sort((a, b) => b.createdAt - a.createdAt),
    [visits],
  );
  const renderVisit = ({ item }: { item: Visit }) => (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.shopName}>{item.shopName}</Text>
        <Text style={styles.outcome}>
          {outcomeLabels[item.outcome]} · {formatTime(item.createdAt)}
        </Text>
      </View>
      <StatusBadge status={item.syncStatus} />
    </View>
  );
  return (
    <View style={styles.container}>
      <View style={styles.headerArea}>
        <View style={styles.summaryRow}>
          <Text style={styles.connection}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
          <Text style={styles.unsynced}>{unsyncedCount} unsynced</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.label}>Simulate offline</Text>
          <Switch
            value={isSimulateOffline}
            onValueChange={setSimulateOffline}
          />
        </View>
      </View>
      <FlatList
        data={todaysVisits}
        keyExtractor={item => item.id}
        renderItem={renderVisit}
        contentContainerStyle={
          todaysVisits.length === 0 ? styles.emptyList : styles.list
        }
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refresh} />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>No visits logged today.</Text>
        }
      />
      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => navigation.navigate('LogVisit')}
      >
        <Text style={styles.primaryButtonText}>Log a visit</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#f7f9fc', flex: 1 },
  headerArea: {
    backgroundColor: '#fff',
    borderBottomColor: '#e3e8ef',
    borderBottomWidth: 1,
    padding: 16,
  },
  summaryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  connection: { color: '#16734a', fontSize: 16, fontWeight: '700' },
  unsynced: { color: '#5c6675', fontSize: 14 },
  label: { color: '#303846', fontSize: 14 },
  list: { padding: 16, paddingBottom: 100 },
  emptyList: {
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  empty: { color: '#687386', fontSize: 16 },
  row: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    padding: 14,
  },
  rowText: { flex: 1, marginRight: 10 },
  shopName: { color: '#182230', fontSize: 16, fontWeight: '700' },
  outcome: { color: '#687386', fontSize: 13, marginTop: 5 },
  primaryButton: {
    backgroundColor: '#1769e0',
    borderRadius: 10,
    bottom: 20,
    left: 16,
    padding: 15,
    position: 'absolute',
    right: 16,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});
