import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, typeColor } from '../theme';
import { fromYMD, money, toYMD } from '../format';
import { CategoryIcon } from '../icons';
import {
  getTransaction, listAccounts, listCategories, saveTransaction,
} from '../db';

const TYPES = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

export default function AddTransactionScreen({ navigation, route }) {
  const editId = route.params?.id;
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accountId, setAccountId] = useState(null);
  const [toAccountId, setToAccountId] = useState(null);
  const [categoryId, setCategoryId] = useState(null);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(toYMD(new Date()));
  const [showPicker, setShowPicker] = useState(false);
  const [openPicker, setOpenPicker] = useState(null);
  const scrollViewRef = useRef(null);

  useLayoutEffect(() => {
    navigation.setOptions({ title: editId ? 'Edit entry' : 'Add entry' });
  }, [navigation, editId]);

  // Load accounts and (when editing) the existing transaction.
  useEffect(() => {
    (async () => {
      const accs = await listAccounts();
      setAccounts(accs);
      if (editId) {
        const t = await getTransaction(editId);
        if (t) {
          setType(t.type);
          setAmount(String(t.amount));
          setAccountId(t.account_id);
          setToAccountId(t.to_account_id);
          setCategoryId(t.category_id);
          setNote(t.note || '');
          setDate(t.date);
        }
      } else if (accs.length) {
        setAccountId(accs[0].id);
      }
    })();
  }, [editId]);

  // Reload categories whenever this screen is focused and when the type changes.
  const loadCategories = useCallback(async () => {
    if (type === 'transfer') {
      setCategories([]);
      return;
    }
    const cats = await listCategories(type);
    setCategories(cats);
    setCategoryId((cur) => (cats.some((c) => c.id === cur) ? cur : null));
  }, [type]);
  useFocusEffect(useCallback(() => { loadCategories(); }, [loadCategories]));

  const onSave = async () => {
    const value = parseFloat(amount);
    if (!value || value <= 0) return Alert.alert('Enter a valid amount');
    if (!accountId) return Alert.alert('Select an account');
    if (type === 'transfer') {
      if (!toAccountId) return Alert.alert('Select the account to transfer to');
      if (toAccountId === accountId) return Alert.alert('Choose two different accounts');
    } else if (!categoryId) {
      return Alert.alert('Select a category');
    }
    await saveTransaction({
      id: editId, type, amount: value, accountId, toAccountId, categoryId, note: note.trim(), date,
    });
    navigation.goBack();
  };

  const accountLabel = type === 'transfer' ? 'From account' : type === 'income' ? 'Deposit to' : 'Paid from';

  const togglePicker = (picker) => {
    Keyboard.dismiss();
    setOpenPicker((current) => (current === picker ? null : picker));
  };

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoiding}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        ref={scrollViewRef}
        style={styles.container}
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      >
        <View style={styles.segment}>
          {TYPES.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.segBtn, type === t.key && { backgroundColor: typeColor(t.key) }]}
              onPress={() => {
                setType(t.key);
                setOpenPicker(null);
              }}
            >
              <Text style={[styles.segText, type === t.key && { color: '#fff' }]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Date</Text>
        <TouchableOpacity style={styles.input} onPress={() => setShowPicker(true)}>
          <Text style={{ fontSize: 16, color: colors.text }}>{date}</Text>
        </TouchableOpacity>
        {showPicker && (
          <DateTimePicker
            value={fromYMD(date)}
            mode="date"
            onChange={(event, selected) => {
              setShowPicker(Platform.OS === 'ios');
              if (event.type !== 'dismissed' && selected) setDate(toYMD(selected));
            }}
          />
        )}

        <Text style={styles.label}>Amount</Text>
        <TextInput
          style={[styles.input, styles.amountInput, { color: typeColor(type) }]}
          value={amount}
          onChangeText={setAmount}
          placeholder="0"
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>{accountLabel}</Text>
        <PickerField
          icon={accountIcon(accounts.find((account) => account.id === accountId))}
          value={accounts.find((account) => account.id === accountId)?.name}
          placeholder="Select an account"
          expanded={openPicker === 'account'}
          onPress={() => togglePicker('account')}
        />

        {type === 'transfer' && (
          <>
            <Text style={styles.label}>To account</Text>
            <PickerField
              icon={accountIcon(accounts.find((account) => account.id === toAccountId))}
              value={accounts.find((account) => account.id === toAccountId)?.name}
              placeholder="Select an account"
              expanded={openPicker === 'toAccount'}
              onPress={() => togglePicker('toAccount')}
            />
          </>
        )}

        {type !== 'transfer' && (
          <>
            <Text style={styles.label}>Category</Text>
            <PickerField
              icon="shape-outline"
              value={categories.find((category) => category.id === categoryId)?.name}
              placeholder="Select a category"
              category={categories.find((category) => category.id === categoryId)}
              expanded={openPicker === 'category'}
              onPress={() => togglePicker('category')}
            />
          </>
        )}

        <Text style={styles.label}>Note (optional)</Text>
        <TextInput
          style={styles.input}
          value={note}
          onChangeText={setNote}
          placeholder="e.g. Lunch with friends"
          onFocus={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        />

        {openPicker && (
          <View
            style={styles.selectionList}
            onLayout={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            {openPicker === 'account' && (
              <AccountChips
                accounts={accounts}
                selected={accountId}
                onSelect={(id) => {
                  setAccountId(id);
                  setOpenPicker(null);
                }}
              />
            )}
            {openPicker === 'toAccount' && (
              <AccountChips
                accounts={accounts.filter((account) => account.id !== accountId)}
                selected={toAccountId}
                onSelect={(id) => {
                  setToAccountId(id);
                  setOpenPicker(null);
                }}
              />
            )}
            {openPicker === 'category' && (
              <View style={styles.catGrid}>
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[styles.catItem, categoryId === category.id && styles.catItemSelected]}
                    onPress={() => {
                      setCategoryId(category.id);
                      setOpenPicker(null);
                    }}
                  >
                    <CategoryIcon name={category.icon} color={category.color} size={44} />
                    <Text style={styles.catName} numberOfLines={1}>{category.name}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={styles.catItem}
                  onPress={() => navigation.navigate('AddCategory', { type })}
                >
                  <View style={styles.addCat}>
                    <MaterialCommunityIcons name="plus" size={24} color={colors.muted} />
                  </View>
                  <Text style={styles.catName}>New</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <TouchableOpacity style={[styles.save, { backgroundColor: typeColor(type) }]} onPress={onSave}>
          <Text style={styles.saveText}>{editId ? 'Update' : 'Save'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function accountIcon(account) {
  if (!account) return 'wallet';
  return account.type === 'credit_card' ? 'credit-card' : account.type === 'bank' ? 'bank' : 'wallet';
}

function PickerField({ icon, value, placeholder, category, expanded, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.input, styles.pickerField]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
    >
      {category ? (
        <CategoryIcon name={category.icon} color={category.color} size={22} />
      ) : (
        <MaterialCommunityIcons name={icon} size={20} color={colors.muted} />
      )}
      <Text style={[styles.pickerValue, !value && styles.pickerPlaceholder]} numberOfLines={1}>
        {value || placeholder}
      </Text>
      <MaterialCommunityIcons
        name={expanded ? 'chevron-up' : 'chevron-down'}
        size={22}
        color={colors.muted}
      />
    </TouchableOpacity>
  );
}

function AccountChips({ accounts, selected, onSelect }) {
  return (
    <View style={styles.accountList}>
      {accounts.map((a) => (
        <TouchableOpacity
          key={a.id}
          style={[styles.chip, selected === a.id && styles.chipSelected, styles.accountOption]}
          onPress={() => onSelect(a.id)}
        >
          <MaterialCommunityIcons
            name={accountIcon(a)}
            size={16}
            color={selected === a.id ? '#fff' : colors.muted}
          />
          <Text style={[styles.chipText, selected === a.id && { color: '#fff' }]}>
            {a.name}
          </Text>
          <Text style={[styles.chipBal, selected === a.id && { color: '#fff' }]}>{money(a.balance)}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  keyboardAvoiding: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.bg },
  formContent: { flexGrow: 1, padding: 16, paddingBottom: 40 },
  segment: {
    flexDirection: 'row', backgroundColor: colors.border, borderRadius: 10, padding: 3,
  },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  segText: { fontWeight: '600', color: colors.text },
  label: { fontSize: 13, color: colors.muted, marginTop: 18, marginBottom: 6, fontWeight: '600' },
  input: {
    backgroundColor: colors.card, borderRadius: 10, padding: 14, fontSize: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  pickerField: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  pickerValue: { flex: 1, marginLeft: 10, fontSize: 16, color: colors.text },
  pickerPlaceholder: { color: colors.muted },
  selectionList: { marginTop: 12 },
  accountList: { flexDirection: 'row', flexWrap: 'wrap' },
  accountOption: { marginBottom: 8 },
  amountInput: { fontSize: 28, fontWeight: '700' },
  chip: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 10, marginRight: 8, borderWidth: 1, borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { marginLeft: 6, fontWeight: '600', color: colors.text },
  chipBal: { marginLeft: 8, fontSize: 12, color: colors.muted },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  catItem: {
    width: '25%', alignItems: 'center', paddingVertical: 8, borderRadius: 10,
    borderWidth: 2, borderColor: 'transparent',
  },
  catItemSelected: { borderColor: colors.primary, backgroundColor: '#EFF6FF' },
  catName: { fontSize: 11, marginTop: 4, color: colors.text },
  addCat: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed',
    borderColor: colors.muted, alignItems: 'center', justifyContent: 'center',
  },
  save: { marginTop: 28, padding: 16, borderRadius: 12, alignItems: 'center' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
