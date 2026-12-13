import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

const OPTIONS = [
  { title: 'Categories', subtitle: 'Manage income and expense categories', icon: 'shape-outline', screen: 'Categories' },
  { title: 'PC Manager', subtitle: 'Manage your finances from a computer on your Wi-Fi', icon: 'laptop', screen: 'PcManager' },
];

export default function MoreScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>More</Text>
      <Text style={styles.subtitle}>Manage and customize your tracker</Text>
      <View style={styles.list}>
        {OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.screen}
            style={styles.option}
            onPress={() => navigation.navigate(option.screen)}
            accessibilityRole="button"
          >
            <View style={styles.iconWrap}>
              <MaterialCommunityIcons name={option.icon} size={22} color={colors.primary} />
            </View>
            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>{option.title}</Text>
              <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, paddingHorizontal: 16, paddingTop: 14 },
  subtitle: { color: colors.muted, fontSize: 13, marginHorizontal: 16, marginTop: 4, marginBottom: 18 },
  list: { marginHorizontal: 12, backgroundColor: colors.card, borderRadius: 14, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  iconWrap: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, marginHorizontal: 12 },
  optionTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  optionSubtitle: { color: colors.muted, fontSize: 12, marginTop: 3 },
});
