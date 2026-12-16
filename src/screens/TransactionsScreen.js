import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert, SectionList, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { typeColor, useTheme } from '../theme';
import { dayLabel, money, monthLabel, monthRange } from '../format';
import { CategoryIcon } from '../icons';
import {
  deleteTransaction, listAccounts, listTransactions, periodSummary,
} from '../db';

export default function TransactionsScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [totalBalance, setTotalBalance] = useState(0);
  const [hasAccounts, setHasAccounts] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const load = useCallback(async () => {
    const { from, to } = monthRange(year, month);
    const [txs, sum, accounts] = await Promise.all([
      listTransactions(from, to),
      periodSummary(from, to),
      listAccounts(),
    ]);
    setTransactions(txs);
    setSummary(sum);
    setHasAccounts(accounts.length > 0);
    // Net worth style total: sum of all account balances (credit cards are negative).
    setTotalBalance(accounts.reduce((s, a) => s + a.balance, 0));
  }, [year, month]);

  const sections = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    const groups = {};
    for (const t of transactions) {
      if (query && !(t.note || '').toLocaleLowerCase().includes(query)) continue;
      (groups[t.date] = groups[t.date] || []).push(t);
    }
    return Object.keys(groups)
      .sort()
      .reverse()
      .map((d) => ({ title: d, data: groups[d] }));
  }, [transactions, searchQuery]);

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
            {t.note || (isTransfer ? 'Transfer' : t.category_name || 'Uncategorized')}
          </Text>
          <Text style={styles.rowSub} numberOfLines={1}>
            {isTransfer ? `${t.account_name} → ${t.to_account_name}` : t.category_name || 'Uncategorized'}
            {`  •  ${t.account_name}`}
          </Text>
        </View>
        <Text style={[styles.amount, { color: typeColor(t.type, colors) }]}>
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
        <TouchableOpacity
          style={styles.searchButton}
          onPress={() => {
            if (searchVisible) setSearchQuery('');
            setSearchVisible((visible) => !visible);
          }}
          accessibilityRole="button"
          accessibilityLabel={searchVisible ? 'Close description search' : 'Search by description'}
        >
          <MaterialCommunityIcons
            name={searchVisible ? 'close' : 'magnify'}
            size={24}
            color={colors.text}
          />
        </TouchableOpacity>
      </View>

      {searchVisible && (
        <View style={styles.searchField}>
          <MaterialCommunityIcons name="magnify" size={20} color={colors.muted} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search descriptions this month"
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            autoFocus
            accessibilityLabel="Search transactions by description"
          />
          {!!searchQuery && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Clear description search"
            >
              <MaterialCommunityIcons name="close-circle" size={20} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>
      )}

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
        <SummaryBox styles={styles} label="Income" value={summary.income} color={colors.income} />
        <SummaryBox styles={styles} label="Expense" value={summary.expense} color={colors.expense} />
        <SummaryBox styles={styles} label="Total balance" value={totalBalance} color={colors.text} />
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
            {searchQuery.trim()
              ? 'No entries match this description this month.'
              : 'No entries this month.\nTap + to add your first income, expense or transfer.'}
          </Text>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={onAdd}>
        <MaterialCommunityIcons name="plus" size={30} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

function SummaryBox({ styles, label, value, color }) {
  return (
    <View style={styles.summaryBox}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {money(value)}
      </Text>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: 16, paddingTop: 8, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  searchButton: { padding: 6 },
  searchField: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card,
    marginHorizontal: 12, marginTop: 8, paddingHorizontal: 12, borderRadius: 10,
    borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 11, paddingHorizontal: 8, color: colors.text, fontSize: 15 },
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
}
