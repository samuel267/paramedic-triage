import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { PRIORITY_COLORS, COLORS } from '../theme/colors';

interface PrioritySelectorProps {
  selected: number | null;
  onSelect: (priority: 1 | 2 | 3 | 4 | 5) => void;
  error?: string;
}

const PRIORITIES = [1, 2, 3, 4, 5] as const;

export const PrioritySelector: React.FC<PrioritySelectorProps> = ({
  selected,
  onSelect,
  error,
}) => {
  return (
    <View>
      <Text style={styles.label}>
        Priority Level <Text style={styles.required}>*</Text>
      </Text>
      <Text style={styles.hint}>1 = Absolute Critical · 5 = Minimal</Text>
      <View style={styles.row}>
        {PRIORITIES.map((p) => {
          const config = PRIORITY_COLORS[p];
          const isSelected = selected === p;
          return (
            <TouchableOpacity
              key={p}
              onPress={() => onSelect(p)}
              style={[
                styles.priorityBtn,
                { borderColor: config.border },
                isSelected && { backgroundColor: config.bg },
              ]}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.priorityNum,
                  { color: isSelected ? config.text : config.border },
                ]}
              >
                {p}
              </Text>
              <Text
                style={[
                  styles.priorityLabel,
                  { color: isSelected ? config.text : config.border },
                ]}
              >
                {config.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  required: {
    color: '#F85149',
  },
  hint: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  priorityBtn: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  priorityNum: {
    fontSize: 18,
    fontWeight: '800',
  },
  priorityLabel: {
    fontSize: 8,
    fontWeight: '700',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  errorText: {
    color: '#F85149',
    fontSize: 12,
    marginTop: 6,
  },
});
