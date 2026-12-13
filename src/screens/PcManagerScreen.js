import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

export default function PcManagerScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <MaterialCommunityIcons name="laptop" size={34} color={colors.primary} />
        </View>
        <Text style={styles.title}>PC Manager</Text>
        <Text style={styles.body}>
          Local PC access is not available in this build yet. It needs a secure local web server and a pairing code before it can show an address or allow changes to your financial data.
        </Text>
        <View style={styles.note}>
          <MaterialCommunityIcons name="shield-lock-outline" size={20} color={colors.primary} />
          <Text style={styles.noteText}>Your entries stay private until a protected connection is ready.</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { alignItems: 'center', padding: 24, paddingTop: 72 },
  iconWrap: { width: 72, height: 72, borderRadius: 22, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginTop: 18 },
  body: { color: colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  note: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 12, padding: 14, marginTop: 24 },
  noteText: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 19, marginLeft: 9 },
});
