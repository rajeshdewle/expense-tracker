import React from 'react';
import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

// Icons the user can pick for a category (MaterialCommunityIcons names).
export const ICON_CHOICES = [
  'account-group', 'bus', 'drama-masks', 'heart-pulse', 'school', 'bank',
  'food', 'shopping', 'movie', 'gamepad-variant', 'home', 'car',
  'airplane', 'gift', 'cellphone', 'lightbulb', 'dumbbell', 'paw',
  'coffee', 'cash', 'briefcase', 'piggy-bank', 'credit-card', 'tshirt-crew',
  'music', 'book-open-variant', 'medical-bag', 'wrench', 'baby-carriage', 'dots-horizontal',
];

export function CategoryIcon({ name, color, size = 40 }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color || '#64748B',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialCommunityIcons name={name || 'dots-horizontal'} size={size * 0.55} color="#fff" />
    </View>
  );
}
