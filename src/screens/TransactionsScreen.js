import React, { useCallback, useState } from 'react';
import {
  Alert, SectionList, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typeColor } from '../theme';
import { dayLabel, money, monthLabel, monthRange } from '../format';
import { CategoryIcon } from '../icons';
import {
  deleteTransaction, listAccounts, listTransactions, periodSummary,
} from '../db';

export default function TransactionsScreen({ navigation }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [sections, setSections] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [totalBalance, setTotalBalance] = useState(0);
  const [hasAccounts, setHasAccounts] = useState(true);

  const load = useCallback(async () => {
    const { from, to } = monthRange(year, month);
    const [txs, sum, accounts] = await Promise.all([
      listTransactions(from, to),
      periodSummary(from, to),
      listAccounts(),
    ]);
    const groups = {};
    for (const t of txs) {
      (groups[t.date] = groups[t.date] || []).push(t);
    }
    setSections(
      Object.keys(groups)
        .sort()
        .reverse()
        .map((d) => ({ title: d, data: groups[d] }))
    );
    setSummary(sum);
    setHasAccounts(accounts.length > 0);
    // Net worth style total: sum of all account balances (credit cards are negative).
    setTotalBalance(accounts.reduce((s, a) => s + a.balance, 0));
  }, [year, month]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const shiftMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    setMonth(m);
    setYear(y);
  };

  const confirmDelete = (t) => {
    Alert.alert('Delete entry', 'Delete this entry? Account balances will update.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(t.id);
          load();
        },
      },
    ]);
  };

  const onAdd = () => {
    if (!hasAccounts) {
      Alert.alert('Add an account first', 'Create a cash, bank or credit card account to start adding entries.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add account', onPress: () => navigation.navigate('AddAccount') },
      ]);
      return;
    }
    navigation.navigate('AddTransaction');
  };

  const renderItem = ({ item: t }) => {
    const isTransfer = t.type === 'transfer';
    const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '-' : '';
    return (
      <TouchableOpacity
        style={styles.row}
        onPress={() => navigation.navigate('AddTransaction', { id: t.id })}
        onLongPress={() => confirmDelete(t)}
      >
        {isTransfer ? (
          <View style={[styles.transferIcon]}>
            <MaterialCommunityIcons name="swap-horizontal" size={22} color="#fff" />
          </View>
        ) : (
          <CategoryIcon name={t.category_icon} color={t.category_color} />
        )}
        <View style={styles.rowMid}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {isTransfer ? 'Transfer' : t.category_name || 'Uncategorized'}
          </Text>
          <Text style={styles.rowSub} numberOfLines={1}>
            {isTransfer ? `${t.account_name} → ${t.to_account_name}` : t.account_name}
            {t.note ? `  •  ${t.note}` : ''}
          </Text>
        </View>
        <Text style={[styles.amount, { color: typeColor(t.type) }]}>
          {sign}
          {money(t.amount)}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Transactions</Text>
      </View>

      <View style={styles.monthBar}>
        <TouchableOpacity onPress={() => shiftMonth(-1)} hitSlop={12}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.monthText}>{monthLabel(year, month)}</Text>
        <TouchableOpacity onPress={() => shiftMonth(1)} hitSlop={12}>
          <MaterialCommunityIcons name="chevron-right" size={28} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.summary}>
        <SummaryBox label="Income" value={summary.income} color={colors.income} />
        <SummaryBox label="Expense" value={summary.expense} color={colors.expense} />
        <SummaryBox label="Total balance" value={totalBalance} color={colors.text} />
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(t) => String(t.id)}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{dayLabel(section.title)}</Text>
        )}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No entries this month.{'\n'}Tap + to add your first income, expense or transfer.
          </Text>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={onAdd}>
        <MaterialCommunityIcons name="plus" size={30} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

function SummaryBox({ label, value, color }) {
  return (
    <View style={styles.summaryBox}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {money(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 16, paddingTop: 8 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  monthBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 10,
  },
  monthText: { fontSize: 18, fontWeight: '700', color: colors.text },
  summary: {
    flexDirection: 'row', backgroundColor: colors.card, marginHorizontal: 12,
    borderRadius: 12, paddingVertical: 12, marginBottom: 8,
  },
  summaryBox: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  summaryLabel: { fontSize: 12, color: colors.muted, marginBottom: 4 },
  summaryValue: { fontSize: 15, fontWeight: '700' },
  sectionHeader: {
    fontSize: 13, fontWeight: '600', color: colors.muted,
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card,
    marginHorizontal: 12, marginBottom: 6, padding: 12, borderRadius: 12,
  },
  rowMid: { flex: 1, marginHorizontal: 12 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  rowSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '700' },
  transferIcon: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.transfer,
    alignItems: 'center', justifyContent: 'center',
  },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 60, lineHeight: 22 },
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 58, height: 58, borderRadius: 29,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 6,
  },
});
