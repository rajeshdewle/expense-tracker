import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { dayLabel, money, monthLabel, monthRange } from '../format';
import { CategoryIcon } from '../icons';
import { categoryTotals, categoryTransactions, monthlyTotals, periodSummary } from '../db';

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ReportsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [tab, setTab] = useState('expense');
  const [cats, setCats] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [trend, setTrend] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryEntries, setCategoryEntries] = useState([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [entriesError, setEntriesError] = useState(false);

  useEffect(() => {
    if (!selectedCategory) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setSelectedCategory(null);
      return true;
    });
    return () => subscription.remove();
  }, [selectedCategory]);

  const load = useCallback(async () => {
    const { from, to } = monthRange(year, month);
    const [c, s, t] = await Promise.all([
      categoryTotals(tab, from, to),
      periodSummary(from, to),
      monthlyTotals(year, month, 6),
    ]);
    setCats(c);
    setSummary(s);
    setTrend(t);
  }, [year, month, tab]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shiftMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    setMonth(m);
    setYear(y);
  };

  const total = cats.reduce((s, c) => s + c.total, 0);
  const maxTrend = Math.max(1, ...trend.flatMap((t) => [t.income, t.expense]));
  const saved = summary.income - summary.expense;

  const openCategory = async (category) => {
    setSelectedCategory(category);
    setLoadingEntries(true);
    setEntriesError(false);
    setCategoryEntries([]);
    const { from, to } = monthRange(year, month);
    try {
      const entries = await categoryTransactions(category.id, tab, from, to);
      setCategoryEntries(entries);
    } catch {
      setEntriesError(true);
    } finally {
      setLoadingEntries(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {selectedCategory ? (
          <>
            <TouchableOpacity
              style={styles.detailHeader}
              onPress={() => setSelectedCategory(null)}
              accessibilityRole="button"
              accessibilityLabel="Back to report categories"
            >
              <MaterialCommunityIcons name="chevron-left" size={24} color={colors.primary} />
              <CategoryIcon
                name={selectedCategory.icon}
                color={selectedCategory.color}
                size={36}
              />
              <Text style={styles.detailTitle}>{selectedCategory.name}</Text>
            </TouchableOpacity>
            <Text style={styles.detailPeriod}>{monthLabel(year, month)}</Text>
            {loadingEntries ? (
              <Text style={styles.empty}>Loading entries…</Text>
            ) : entriesError ? (
              <TouchableOpacity onPress={() => openCategory(selectedCategory)}>
                <Text style={styles.empty}>Could not load entries. Tap to try again.</Text>
              </TouchableOpacity>
            ) : categoryEntries.length === 0 ? (
              <Text style={styles.empty}>No entries for this category this month.</Text>
            ) : (
              <View style={styles.card}>
                {categoryEntries.map((entry) => (
                  <View key={String(entry.id)} style={styles.entryRow}>
                    <View style={styles.entryInfo}>
                      <Text style={styles.entryDate}>{dayLabel(entry.date)}</Text>
                      <Text style={styles.entrySub} numberOfLines={2}>
                        {entry.account_name}{entry.note ? `  ·  ${entry.note}` : ''}
                      </Text>
                    </View>
                    <Text style={[styles.entryAmount, { color: tab === 'expense' ? colors.expense : colors.income }]}>
                      {money(entry.amount)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </>
        ) : (
          <>
            <View style={styles.monthBar}>
              <TouchableOpacity onPress={() => shiftMonth(-1)} hitSlop={12}>
                <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
              </TouchableOpacity>
              <Text style={styles.monthText}>{monthLabel(year, month)}</Text>
              <TouchableOpacity onPress={() => shiftMonth(1)} hitSlop={12}>
                <MaterialCommunityIcons name="chevron-right" size={28} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Row styles={styles} label="Income" value={money(summary.income)} color={colors.income} />
              <Row styles={styles} label="Expense" value={money(summary.expense)} color={colors.expense} />
              <View style={styles.divider} />
              <Row styles={styles} label={saved >= 0 ? 'Saved' : 'Overspent'} value={money(Math.abs(saved))} color={saved >= 0 ? colors.income : colors.expense} bold />
            </View>

            <Text style={styles.section}>Last 6 months</Text>
            <View style={[styles.card, styles.chart]}>
              {trend.map((t) => (
                <View key={`${t.year}-${t.month}`} style={styles.barGroup}>
                  <View style={styles.bars}>
                    <View style={[styles.bar, { height: 110 * (t.income / maxTrend), backgroundColor: colors.income }]} />
                    <View style={[styles.bar, { height: 110 * (t.expense / maxTrend), backgroundColor: colors.expense }]} />
                  </View>
                  <Text style={styles.barLabel}>{SHORT[t.month]}</Text>
                </View>
              ))}
            </View>
            <View style={styles.legend}>
              <Legend styles={styles} color={colors.income} label="Income" />
              <Legend styles={styles} color={colors.expense} label="Expense" />
            </View>

            <Text style={styles.section}>By category</Text>
            <View style={styles.segment}>
              {['expense', 'income'].map((t) => (
                <TouchableOpacity key={t} style={[styles.segBtn, tab === t && styles.segOn]} onPress={() => setTab(t)}>
                  <Text style={[styles.segText, tab === t && { color: '#fff' }]}>{t === 'expense' ? 'Expense' : 'Income'}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {cats.length === 0 ? (
              <Text style={styles.empty}>No {tab} entries this month.</Text>
            ) : (
              <View style={styles.card}>
                {cats.map((c) => {
                  const pct = total ? (c.total / total) * 100 : 0;
                  return (
                    <TouchableOpacity
                      key={String(c.id)}
                      style={styles.catRow}
                      onPress={() => openCategory(c)}
                      accessibilityRole="button"
                      accessibilityLabel={`${c.name}, ${money(c.total)}, ${pct.toFixed(1)} percent. Show entries.`}
                    >
                      <CategoryIcon name={c.icon} color={c.color} size={36} />
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <View style={styles.catTop}>
                          <Text style={styles.catName}>{c.name}</Text>
                          <Text style={styles.catAmt}>{money(c.total)}</Text>
                        </View>
                        <View style={styles.track}>
                          <View style={[styles.fill, { width: `${pct}%`, backgroundColor: c.color }]} />
                        </View>
                        <Text style={styles.pct}>{pct.toFixed(1)}%</Text>
                      </View>
                      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Row({ styles, label, value, color, bold }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, bold && { fontWeight: '700' }]}>{label}</Text>
      <Text style={[styles.rowValue, { color }]}>{value}</Text>
    </View>
  );
}

function Legend({ styles, color, label }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  monthBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 8,
  },
  monthText: { fontSize: 17, fontWeight: '700', color: colors.text },
  card: { backgroundColor: colors.card, marginHorizontal: 12, borderRadius: 12, padding: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  rowLabel: { fontSize: 15, color: colors.text },
  rowValue: { fontSize: 15, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 6 },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, marginHorizontal: 16, marginTop: 20, marginBottom: 8 },
  chart: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', height: 150 },
  barGroup: { alignItems: 'center' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 110 },
  bar: { width: 14, marginHorizontal: 2, borderTopLeftRadius: 4, borderTopRightRadius: 4, minHeight: 2 },
  barLabel: { fontSize: 11, color: colors.muted, marginTop: 6 },
  legend: { flexDirection: 'row', justifyContent: 'center', marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  legendText: { fontSize: 12, color: colors.muted },
  segment: {
    flexDirection: 'row', backgroundColor: colors.border, borderRadius: 10, padding: 3,
    marginHorizontal: 12, marginBottom: 10,
  },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: colors.primary },
  segText: { fontWeight: '600', color: colors.text },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 16 },
  catRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  catTop: { flexDirection: 'row', justifyContent: 'space-between' },
  catName: { fontSize: 14, fontWeight: '600', color: colors.text },
  catAmt: { fontSize: 14, fontWeight: '700', color: colors.text },
  track: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  pct: { fontSize: 11, color: colors.muted, marginTop: 3 },
  detailHeader: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8,
  },
  detailTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginLeft: 10 },
  detailPeriod: { fontSize: 13, color: colors.muted, marginHorizontal: 16, marginBottom: 12 },
  entryRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  entryInfo: { flex: 1, marginRight: 12 },
  entryDate: { fontSize: 14, fontWeight: '600', color: colors.text },
  entrySub: { fontSize: 12, color: colors.muted, marginTop: 3 },
  entryAmount: { fontSize: 15, fontWeight: '700' },
  });
}
