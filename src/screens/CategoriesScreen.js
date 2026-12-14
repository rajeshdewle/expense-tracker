import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme';
import { CategoryIcon } from '../icons';
import { deleteCategory, listCategories } from '../db';

export default function CategoriesScreen({ navigation }) {
  const [tab, setTab] = useState('expense');
  const [categories, setCategories] = useState([]);

  const load = useCallback(async () => setCategories(await listCategories(tab)), [tab]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirmDelete = (c) => {
    Alert.alert(
      'Delete category',
      `Delete "${c.name}"? Existing entries will show as Uncategorized.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => { await deleteCategory(c.id); load(); } },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Categories</Text>
      <View style={styles.segment}>
        {['expense', 'income'].map((t) => (
          <TouchableOpacity key={t} style={[styles.segBtn, tab === t && styles.segOn]} onPress={() => setTab(t)}>
            <Text style={[styles.segText, tab === t && { color: '#fff' }]}>{t === 'expense' ? 'Expense' : 'Income'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        {categories.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={styles.row}
            onPress={() => navigation.navigate('AddCategory', { category: c })}
            onLongPress={() => confirmDelete(c)}
          >
            <CategoryIcon name={c.icon} color={c.color} />
            <Text style={styles.name}>{c.name}</Text>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
          </TouchableOpacity>
        ))}
        <Text style={styles.hint}>Tap to edit • long-press to delete</Text>
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddCategory', { type: tab })}>
        <MaterialCommunityIcons name="plus" size={30} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { flex: 1 },
  listContent: { flexGrow: 1, paddingBottom: 100 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, padding: 16, paddingBottom: 8 },
  segment: {
    flexDirection: 'row', backgroundColor: colors.border, borderRadius: 10, padding: 3,
    marginHorizontal: 12, marginBottom: 8,
  },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: colors.primary },
  segText: { fontWeight: '600', color: colors.text },
  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card,
    marginHorizontal: 12, marginBottom: 6, padding: 12, borderRadius: 12,
  },
  name: { flex: 1, marginLeft: 12, fontSize: 16, fontWeight: '600', color: colors.text },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 8 },
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 58, height: 58, borderRadius: 29,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 6,
  },
});
