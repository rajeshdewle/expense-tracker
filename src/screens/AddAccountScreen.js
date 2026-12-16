import React, { useLayoutEffect, useMemo, useState } from 'react';
import {
  Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { saveAccount } from '../db';

const TYPES = [
  { key: 'cash', label: 'Cash', icon: 'wallet' },
  { key: 'bank', label: 'Bank', icon: 'bank' },
  { key: 'credit_card', label: 'Credit card', icon: 'credit-card' },
];

export default function AddAccountScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const existing = route.params?.account;
  const [name, setName] = useState(existing?.name || '');
  const [type, setType] = useState(existing?.type || 'cash');
  // Credit cards store the amount owed as a negative opening balance; show it as a positive number.
  const initialOpening = existing
    ? String(existing.type === 'credit_card' ? Math.abs(existing.opening_balance) : existing.opening_balance)
    : '';
  const [opening, setOpening] = useState(initialOpening === '0' ? '' : initialOpening);
  const [limit, setLimit] = useState(existing?.credit_limit ? String(existing.credit_limit) : '');

  useLayoutEffect(() => {
    navigation.setOptions({ title: existing ? 'Edit account' : 'Add account' });
  }, [navigation, existing]);

  const isCard = type === 'credit_card';

  const onSave = async () => {
    if (!name.trim()) return Alert.alert('Enter an account name');
    const raw = parseFloat(opening) || 0;
    const openingBalance = isCard ? -Math.abs(raw) : raw;
    await saveAccount({
      id: existing?.id,
      name: name.trim(),
      type,
      openingBalance,
      creditLimit: isCard ? parseFloat(limit) || 0 : 0,
    });
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Account type</Text>
      <View style={styles.types}>
        {TYPES.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.typeBtn, type === t.key && styles.typeBtnOn]}
            onPress={() => setType(t.key)}
          >
            <MaterialCommunityIcons name={t.icon} size={24} color={type === t.key ? '#fff' : colors.muted} />
            <Text style={[styles.typeText, type === t.key && { color: '#fff' }]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder={isCard ? 'e.g. HDFC Credit Card' : 'e.g. SBI Savings'}
      />

      <Text style={styles.label}>{isCard ? 'Current outstanding amount' : 'Opening balance'}</Text>
      <TextInput
        style={styles.input}
        value={opening}
        onChangeText={setOpening}
        placeholder="0"
        keyboardType="numbers-and-punctuation"
      />

      {isCard && (
        <>
          <Text style={styles.label}>Credit limit</Text>
          <TextInput
            style={styles.input}
            value={limit}
            onChangeText={setLimit}
            placeholder="0"
            keyboardType="decimal-pad"
          />
        </>
      )}

      <TouchableOpacity style={styles.save} onPress={onSave}>
        <Text style={styles.saveText}>{existing ? 'Update' : 'Save'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  label: { fontSize: 13, color: colors.muted, marginTop: 18, marginBottom: 6, fontWeight: '600' },
  input: {
    backgroundColor: colors.card, borderRadius: 10, padding: 14, fontSize: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  types: { flexDirection: 'row' },
  typeBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 14, marginRight: 8, borderRadius: 12,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  typeBtnOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeText: { marginTop: 4, fontWeight: '600', color: colors.text, fontSize: 13 },
  save: { marginTop: 28, padding: 16, borderRadius: 12, alignItems: 'center', backgroundColor: colors.primary },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  });
}
