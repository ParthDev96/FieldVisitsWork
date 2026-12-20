import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { outcomeLabels, useVisits } from '../state/VisitsProvider';
import { VISIT_OUTCOMES, type VisitOutcome } from '../types/visit';

export function LogVisitScreen() {
  const navigation = useNavigation();
  const { addVisit } = useVisits();
  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<VisitOutcome | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const valid = shopName.trim().length > 0 && outcome !== null;
  const save = async () => {
    if (!valid || !outcome) return;
    setSaving(true);
    await addVisit({ shopName, outcome, note });
    navigation.goBack();
  };
  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Shop name</Text>
      <TextInput
        value={shopName}
        onChangeText={setShopName}
        placeholder="Enter shop name"
        style={styles.input}
      />
      <Text style={styles.label}>Outcome</Text>
      <View style={styles.chips}>
        {VISIT_OUTCOMES.map(option => (
          <Pressable
            key={option}
            onPress={() => setOutcome(option)}
            style={[styles.chip, outcome === option && styles.selectedChip]}
          >
            <Text
              style={[
                styles.chipText,
                outcome === option && styles.selectedChipText,
              ]}
            >
              {outcomeLabels[option]}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>Note (optional)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        multiline
        placeholder="Add a note"
        style={[styles.input, styles.note]}
      />
      <Pressable
        disabled={!valid || saving}
        onPress={save}
        style={[styles.button, (!valid || saving) && styles.disabledButton]}
      >
        <Text style={styles.buttonText}>
          {saving ? 'Saving…' : 'Save visit'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#f7f9fc', flexGrow: 1, padding: 20 },
  label: {
    color: '#303846',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#fff',
    borderColor: '#d6dce5',
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  note: { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderColor: '#b7c1ce',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  selectedChip: { backgroundColor: '#1769e0', borderColor: '#1769e0' },
  chipText: { color: '#303846', fontSize: 13 },
  selectedChipText: { color: '#fff', fontWeight: '700' },
  button: {
    backgroundColor: '#1769e0',
    borderRadius: 9,
    marginTop: 24,
    padding: 15,
  },
  disabledButton: { backgroundColor: '#aab4c2' },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});
