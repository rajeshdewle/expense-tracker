import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { typeColor, useTheme } from '../theme';
import { fromYMD, money, toYMD } from '../format';
import { CategoryIcon } from '../icons';
import {
  getTransaction, listAccounts, listCategories, listTransactionDescriptions, saveTransaction,
} from '../db';

const TYPES = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];

export default function AddTransactionScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const editId = route.params?.id;
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [accountId, setAccountId] = useState(null);
  const [toAccountId, setToAccountId] = useState(null);
  const [categoryId, setCategoryId] = useState(null);
  const [note, setNote] = useState('');
  const [previousDescriptions, setPreviousDescriptions] = useState([]);
  const [showDescriptionSuggestions, setShowDescriptionSuggestions] = useState(false);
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

  useEffect(() => {
    let active = true;
    listTransactionDescriptions().then((rows) => {
      if (active) setPreviousDescriptions(rows.map((row) => row.note));
    }).catch(() => {
      Alert.alert('Could not load description suggestions');
    });
    return () => {
      active = false;
    };
  }, []);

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
    if (!note.trim()) return Alert.alert('Enter a description');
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
  const descriptionQuery = note.trim().toLocaleLowerCase();
  const descriptionSuggestions = previousDescriptions
    .filter((description) => descriptionQuery.length >= 1
      && description.toLocaleLowerCase().startsWith(descriptionQuery)
      && description.toLocaleLowerCase() !== descriptionQuery)
    .slice(0, 5);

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
              style={[styles.segBtn, type === t.key && { backgroundColor: typeColor(t.key, colors) }]}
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
          style={[styles.input, styles.amountInput, { color: typeColor(type, colors) }]}
          value={amount}
          onChangeText={setAmount}
          placeholder="0"
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={styles.input}
          value={note}
          onChangeText={setNote}
          placeholder="e.g. Lunch with friends"
          returnKeyType="done"
          onFocus={() => {
            setShowDescriptionSuggestions(true);
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }}
          onSubmitEditing={() => setShowDescriptionSuggestions(false)}
        />
        {showDescriptionSuggestions && descriptionSuggestions.length > 0 && (
          <View style={styles.suggestions}>
            {descriptionSuggestions.map((description) => (
              <TouchableOpacity
                key={description.toLocaleLowerCase()}
                style={styles.suggestion}
                onPress={() => {
                  setNote(description);
                  setShowDescriptionSuggestions(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Use description ${description}`}
              >
                <MaterialCommunityIcons name="history" size={18} color={colors.muted} />
                <Text style={styles.suggestionText} numberOfLines={1}>{description}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.label}>{accountLabel}</Text>
        <PickerField
          styles={styles}
          colors={colors}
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
              styles={styles}
              colors={colors}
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
              styles={styles}
              colors={colors}
              icon="shape-outline"
              value={categories.find((category) => category.id === categoryId)?.name}
              placeholder="Select a category"
              category={categories.find((category) => category.id === categoryId)}
              expanded={openPicker === 'category'}
              onPress={() => togglePicker('category')}
            />
          </>
        )}

        <TouchableOpacity style={[styles.save, { backgroundColor: typeColor(type, colors) }]} onPress={onSave}>
          <Text style={styles.saveText}>{editId ? 'Update' : 'Save'}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={openPicker !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenPicker(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setOpenPicker(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {openPicker === 'category'
                  ? 'Select category'
                  : openPicker === 'toAccount'
                    ? 'To account'
                    : accountLabel}
              </Text>
              <TouchableOpacity
                onPress={() => setOpenPicker(null)}
                accessibilityRole="button"
                accessibilityLabel="Close picker"
                hitSlop={8}
              >
                <MaterialCommunityIcons name="close" size={24} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalOptions} keyboardShouldPersistTaps="handled">
              {(openPicker === 'account' || openPicker === 'toAccount') && (
                (openPicker === 'toAccount'
                  ? accounts.filter((account) => account.id !== accountId)
                  : accounts
                ).map((account) => {
                  const selected = openPicker === 'toAccount'
                    ? toAccountId === account.id
                    : accountId === account.id;
                  return (
                    <TouchableOpacity
                      key={account.id}
                      style={styles.modalOption}
                      onPress={() => {
                        if (openPicker === 'toAccount') setToAccountId(account.id);
                        else setAccountId(account.id);
                        setOpenPicker(null);
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                    >
                      <MaterialCommunityIcons
                        name={accountIcon(account)}
                        size={22}
                        color={selected ? colors.primary : colors.muted}
                      />
                      <Text style={styles.modalOptionName}>{account.name}</Text>
                      <Text style={styles.modalOptionDetail}>{money(account.balance)}</Text>
                      {selected && (
                        <MaterialCommunityIcons name="check" size={20} color={colors.primary} />
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
              {openPicker === 'category' && categories.map((category) => {
                const selected = categoryId === category.id;
                return (
                  <TouchableOpacity
                    key={category.id}
                    style={styles.modalOption}
                    onPress={() => {
                      setCategoryId(category.id);
                      setOpenPicker(null);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <CategoryIcon name={category.icon} color={category.color} size={24} />
                    <Text style={styles.modalOptionName}>{category.name}</Text>
                    {selected && (
                      <MaterialCommunityIcons name="check" size={20} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
              {openPicker === 'category' && (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    setOpenPicker(null);
                    navigation.navigate('AddCategory', { type });
                  }}
                  accessibilityRole="button"
                >
                  <MaterialCommunityIcons name="plus" size={24} color={colors.muted} />
                  <Text style={styles.modalOptionName}>New category</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function accountIcon(account) {
  if (!account) return 'wallet';
  return account.type === 'credit_card' ? 'credit-card' : account.type === 'bank' ? 'bank' : 'wallet';
}

function PickerField({ styles, colors, icon, value, placeholder, category, expanded, onPress }) {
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

function createStyles(colors) {
  return StyleSheet.create({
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
  suggestions: {
    backgroundColor: colors.card, borderRadius: 10, marginTop: 6,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  suggestion: {
    flexDirection: 'row', alignItems: 'center', minHeight: 44,
    paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  suggestionText: { flex: 1, marginLeft: 10, color: colors.text, fontSize: 14 },
  modalBackdrop: {
    flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  modalCard: {
    maxHeight: '75%', backgroundColor: colors.bg, borderRadius: 16, padding: 16,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  modalOptions: { flexGrow: 0 },
  modalOption: {
    minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  modalOptionName: { flex: 1, marginLeft: 12, fontSize: 15, color: colors.text },
  modalOptionDetail: { marginRight: 10, fontSize: 13, color: colors.muted },
  amountInput: { fontSize: 16, fontWeight: '700' },
  save: { marginTop: 28, padding: 16, borderRadius: 12, alignItems: 'center' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  });
}
