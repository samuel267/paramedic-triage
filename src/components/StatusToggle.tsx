import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TriageStatus } from '../types/triage.types';
import { COLORS } from '../theme/colors';

interface StatusToggleProps {
  selected: TriageStatus;
  onSelect: (status: TriageStatus) => void;
}

const OPTIONS: TriageStatus[] = [TriageStatus.Pending, TriageStatus.InTransit];

const STATUS_CONFIG = {
  [TriageStatus.Pending]: { icon: '⏳', color: '#D29922' },
  [TriageStatus.InTransit]: { icon: '🚑', color: '#388BFD' },
};

export const StatusToggle: React.FC<StatusToggleProps> = ({ selected, onSelect }) => {
  return (
    <View>
      <Text style={styles.label}>
        Status <Text style={styles.required}>*</Text>
      </Text>
      <View style={styles.row}>
        {OPTIONS.map((option) => {
          const config = STATUS_CONFIG[option];
          const isSelected = selected === option;
          return (
            <TouchableOpacity
              key={option}
              onPress={() => onSelect(option)}
              style={[
                styles.btn,
                isSelected && { backgroundColor: config.color + '22', borderColor: config.color },
              ]}
              activeOpacity={0.75}
            >
              <Text style={styles.icon}>{config.icon}</Text>
              <Text style={[styles.label2, isSelected && { color: config.color }]}>
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  required: {
    color: '#F85149',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceElevated,
  },
  icon: {
    fontSize: 18,
  },
  label2: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
});
