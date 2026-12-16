import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { money, monthLabel, monthRange } from '../format';
import { CategoryIcon } from '../icons';
import { categoryTotals, listAccounts, monthlyTotals, periodSummary } from '../db';

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function HomeScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [balance, setBalance] = useState(0);
  const [trend, setTrend] = useState([]);
  const [topCategories, setTopCategories] = useState([]);

  const load = useCallback(async () => {
    const { from, to } = monthRange(year, month);
    const [totals, accounts, months, categories] = await Promise.all([
      periodSummary(from, to),
      listAccounts(),
      monthlyTotals(year, month, 6),
      categoryTotals('expense', from, to),
    ]);
    setSummary(totals);
    setBalance(accounts.reduce((total, account) => total + account.balance, 0));
    setTrend(months);
    setTopCategories(categories.slice(0, 3));
  }, [year, month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shiftMonth = (delta) => {
    const date = new Date(year, month + delta, 1);
    setYear(date.getFullYear());
    setMonth(date.getMonth());
  };

  const maxTrend = Math.max(1, ...trend.flatMap((item) => [item.income, item.expense]));
  const saved = summary.income - summary.expense;
  const categoryTotal = summary.expense;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <View>
            <Text style={styles.eyebrow}>YOUR MONEY</Text>
            <Text style={styles.title}>Dashboard</Text>
          </View>
          <TouchableOpacity style={styles.reportButton} onPress={() => navigation.navigate('Reports')}>
            <MaterialCommunityIcons name="chart-box-outline" size={20} color={colors.primary} />
            <Text style={styles.reportButtonText}>Reports</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.monthBar}>
          <TouchableOpacity onPress={() => shiftMonth(-1)} hitSlop={12} accessibilityLabel="Previous month">
            <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.monthText}>{monthLabel(year, month)}</Text>
          <TouchableOpacity onPress={() => shiftMonth(1)} hitSlop={12} accessibilityLabel="Next month">
            <MaterialCommunityIcons name="chevron-right" size={28} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Total balance</Text>
          <Text style={styles.balanceValue}>{money(balance)}</Text>
          <View style={styles.balanceFooter}>
            <MaterialCommunityIcons name="wallet-outline" size={17} color="#DBEAFE" />
            <Text style={styles.balanceHint}>Across all accounts</Text>
          </View>
        </View>

        <View style={styles.summary}>
          <SummaryBox styles={styles} label="Income" value={summary.income} color={colors.income} icon="arrow-down-left" />
          <View style={styles.summaryDivider} />
          <SummaryBox styles={styles} label="Expenses" value={summary.expense} color={colors.expense} icon="arrow-up-right" />
        </View>

        <View style={styles.savedCard}>
          <View style={styles.savedIcon}>
            <MaterialCommunityIcons name="piggy-bank-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.savedText}>
            <Text style={styles.savedLabel}>{saved >= 0 ? 'Saved this month' : 'Over budget this month'}</Text>
            <Text style={[styles.savedValue, { color: saved >= 0 ? colors.income : colors.expense }]}>
              {money(Math.abs(saved))}
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Income vs expenses</Text>
          <Text style={styles.sectionHint}>Last 6 months</Text>
        </View>
        <View style={styles.chartCard}>
          {trend.map((item) => (
            <View key={`${item.year}-${item.month}`} style={styles.barGroup}>
              <View style={styles.bars}>
                <View style={[styles.bar, { height: Math.max(3, 92 * (item.income / maxTrend)), backgroundColor: colors.income }]} />
                <View style={[styles.bar, { height: Math.max(3, 92 * (item.expense / maxTrend)), backgroundColor: colors.expense }]} />
              </View>
              <Text style={styles.barLabel}>{SHORT[item.month]}</Text>
            </View>
          ))}
        </View>
        <View style={styles.legend}>
          <Legend styles={styles} color={colors.income} label="Income" />
          <Legend styles={styles} color={colors.expense} label="Expenses" />
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Top spending</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Reports')}>
            <Text style={styles.seeAll}>See report</Text>
          </TouchableOpacity>
        </View>
        {topCategories.length === 0 ? (
          <Text style={styles.empty}>No expenses recorded this month.</Text>
        ) : (
          <View style={styles.categoryCard}>
            {topCategories.map((category) => {
              const share = categoryTotal ? (category.total / categoryTotal) * 100 : 0;
              return (
                <View key={String(category.id)} style={styles.categoryRow}>
                  <CategoryIcon name={category.icon} color={category.color} size={38} />
                  <View style={styles.categoryInfo}>
                    <View style={styles.categoryTop}>
                      <Text style={styles.categoryName} numberOfLines={1}>{category.name}</Text>
                      <Text style={styles.categoryAmount}>{money(category.total)}</Text>
                    </View>
                    <View style={styles.track}>
                      <View style={[styles.fill, { width: `${share}%`, backgroundColor: category.color }]} />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryBox({ styles, label, value, color, icon }) {
  return (
    <View style={styles.summaryBox}>
      <View style={styles.summaryLabelRow}>
        <MaterialCommunityIcons name={icon} size={17} color={color} />
        <Text style={styles.summaryLabel}>{label}</Text>
      </View>
      <Text style={[styles.summaryValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>{money(value)}</Text>
    </View>
  );
}

function Legend({ styles, color, label }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 28 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: colors.muted },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, marginTop: 2 },
  reportButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.softPrimary, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 18 },
  reportButtonText: { marginLeft: 5, color: colors.primary, fontWeight: '600' },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  monthText: { fontSize: 16, fontWeight: '700', color: colors.text },
  balanceCard: { marginHorizontal: 12, borderRadius: 16, backgroundColor: colors.primary, padding: 18 },
  balanceLabel: { color: '#DBEAFE', fontSize: 13 },
  balanceValue: { color: '#fff', fontSize: 29, fontWeight: '700', marginTop: 5 },
  balanceFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  balanceHint: { color: '#DBEAFE', fontSize: 12, marginLeft: 6 },
  summary: { flexDirection: 'row', backgroundColor: colors.card, marginHorizontal: 12, marginTop: 10, borderRadius: 14, paddingVertical: 14 },
  summaryBox: { flex: 1, paddingHorizontal: 16 },
  summaryDivider: { width: 1, backgroundColor: colors.border },
  summaryLabelRow: { flexDirection: 'row', alignItems: 'center' },
  summaryLabel: { fontSize: 12, color: colors.muted, marginLeft: 5 },
  summaryValue: { fontSize: 18, fontWeight: '700', marginTop: 7 },
  savedCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, marginHorizontal: 12, marginTop: 8, padding: 13, borderRadius: 14 },
  savedIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.softPrimary, alignItems: 'center', justifyContent: 'center' },
  savedText: { flex: 1, marginLeft: 10 },
  savedLabel: { fontSize: 12, color: colors.muted },
  savedValue: { fontSize: 16, fontWeight: '700', marginTop: 2 },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 22, marginBottom: 9 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  sectionHint: { fontSize: 12, color: colors.muted },
  chartCard: { height: 128, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', backgroundColor: colors.card, marginHorizontal: 12, borderRadius: 14, paddingHorizontal: 8, paddingTop: 12, paddingBottom: 10 },
  barGroup: { flex: 1, alignItems: 'center' },
  bars: { height: 92, flexDirection: 'row', alignItems: 'flex-end' },
  bar: { width: 10, marginHorizontal: 2, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  barLabel: { fontSize: 10, color: colors.muted, marginTop: 5 },
  legend: { flexDirection: 'row', justifyContent: 'center', marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 10 },
  legendDot: { width: 8, height: 8, borderRadius: 4, marginRight: 5 },
  legendText: { fontSize: 11, color: colors.muted },
  seeAll: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  empty: { textAlign: 'center', color: colors.muted, backgroundColor: colors.card, marginHorizontal: 12, padding: 20, borderRadius: 14 },
  categoryCard: { backgroundColor: colors.card, marginHorizontal: 12, borderRadius: 14, paddingHorizontal: 12 },
  categoryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  categoryInfo: { flex: 1, marginLeft: 10 },
  categoryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryName: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.text, marginRight: 8 },
  categoryAmount: { fontSize: 13, fontWeight: '700', color: colors.text },
  track: { height: 5, backgroundColor: colors.border, borderRadius: 3, marginTop: 7, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3 },
  });
}
