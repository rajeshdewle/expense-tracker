import React, { useLayoutEffect, useMemo, useState } from 'react';
import {
  Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { categoryColors, useTheme } from '../theme';
import { CategoryIcon, ICON_CHOICES } from '../icons';
import { saveCategory } from '../db';

export default function AddCategoryScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const existing = route.params?.category;
  const [name, setName] = useState(existing?.name || '');
  const [type, setType] = useState(existing?.type || route.params?.type || 'expense');
  const [icon, setIcon] = useState(existing?.icon || ICON_CHOICES[0]);
  const [color, setColor] = useState(existing?.color || categoryColors[5]);

  useLayoutEffect(() => {
    navigation.setOptions({ title: existing ? 'Edit category' : 'Add category' });
  }, [navigation, existing]);

  const onSave = async () => {
    if (!name.trim()) return Alert.alert('Enter a category name');
    await saveCategory({ id: existing?.id, name: name.trim(), icon, color, type });
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <CategoryIcon name={icon} color={color} size={72} />
      </View>

      <Text style={styles.label}>Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Groceries" />

      <Text style={styles.label}>Type</Text>
      <View style={styles.segment}>
        {['expense', 'income'].map((t) => (
          <TouchableOpacity key={t} style={[styles.segBtn, type === t && styles.segOn]} onPress={() => setType(t)}>
            <Text style={[styles.segText, type === t && { color: '#fff' }]}>{t === 'expense' ? 'Expense' : 'Income'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Color</Text>
      <View style={styles.wrap}>
        {categoryColors.map((c) => (
          <TouchableOpacity key={c} onPress={() => setColor(c)} style={[styles.colorDot, { backgroundColor: c }]}>
            {color === c && <MaterialCommunityIcons name="check" size={20} color="#fff" />}
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Icon</Text>
      <View style={styles.wrap}>
        {ICON_CHOICES.map((i) => (
          <TouchableOpacity
            key={i}
            onPress={() => setIcon(i)}
            style={[styles.iconCell, icon === i && { borderColor: colors.primary, backgroundColor: colors.softPrimary }]}
          >
            <MaterialCommunityIcons name={i} size={26} color={icon === i ? colors.primary : colors.muted} />
          </TouchableOpacity>
        ))}
      </View>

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
  segment: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: 10, padding: 3 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: colors.primary },
  segText: { fontWeight: '600', color: colors.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  colorDot: {
    width: 40, height: 40, borderRadius: 20, marginRight: 10, marginBottom: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  iconCell: {
    width: 52, height: 52, borderRadius: 12, marginRight: 8, marginBottom: 8,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent',
    backgroundColor: colors.card,
  },
  save: { marginTop: 24, padding: 16, borderRadius: 12, alignItems: 'center', backgroundColor: colors.primary },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  });
}
