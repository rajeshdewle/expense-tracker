import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { money } from '../format';
import { countAccountTransactions, deleteAccount, listAccounts } from '../db';

const TYPE_ICON = { cash: 'wallet', bank: 'bank', credit_card: 'credit-card' };
const TYPE_LABEL = { cash: 'Cash', bank: 'Bank account', credit_card: 'Credit card' };

export default function AccountsScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [accounts, setAccounts] = useState([]);

  const load = useCallback(async () => setAccounts(await listAccounts()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirmDelete = async (a) => {
    const count = await countAccountTransactions(a.id);
    const extra = count ? `\n\nThis also deletes ${count} entr${count === 1 ? 'y' : 'ies'} linked to it.` : '';
    Alert.alert('Delete account', `Delete "${a.name}"?${extra}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => { await deleteAccount(a.id); load(); },
      },
    ]);
  };

  const renderItem = ({ item: a }) => {
    const isCard = a.type === 'credit_card';
    const owed = -a.balance;
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('AddAccount', { account: a })}
        onLongPress={() => confirmDelete(a)}
      >
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name={TYPE_ICON[a.type] || 'wallet'} size={24} color="#fff" />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.name}>{a.name}</Text>
          <Text style={styles.sub}>
            {TYPE_LABEL[a.type]}
            {isCard && a.credit_limit > 0 ? `  •  Available ${money(a.credit_limit + a.balance)}` : ''}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.balance, { color: isCard ? colors.expense : a.balance < 0 ? colors.expense : colors.text }]}>
            {isCard ? money(Math.max(owed, 0)) : money(a.balance)}
          </Text>
          {isCard && <Text style={styles.sub}>Outstanding</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Account</Text>
      <FlatList
        data={accounts}
        keyExtractor={(a) => String(a.id)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No accounts yet.{'\n'}Add cash, a bank account or a credit card with an opening balance.
          </Text>
        }
        ListFooterComponent={accounts.length ? <Text style={styles.hint}>Tap to edit • long-press to delete</Text> : null}
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddAccount')}>
        <MaterialCommunityIcons name="plus" size={30} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, padding: 16 },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card,
    marginHorizontal: 12, marginBottom: 8, padding: 14, borderRadius: 12,
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  sub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  balance: { fontSize: 16, fontWeight: '700' },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 60, lineHeight: 22 },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 8 },
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 58, height: 58, borderRadius: 29,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 6,
  },
  });
}
