export const colors = {
  primary: '#2563EB',
  bg: '#F4F6FA',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  income: '#16A34A',
  expense: '#DC2626',
  transfer: '#2563EB',
};

export const categoryColors = [
  '#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6',
  '#3B82F6', '#6366F1', '#A855F7', '#EC4899', '#64748B',
];

export const typeColor = (type) =>
  type === 'income' ? colors.income : type === 'expense' ? colors.expense : colors.transfer;
