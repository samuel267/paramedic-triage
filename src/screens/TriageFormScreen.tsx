import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../store';
import { submitTriage, clearSubmissionFeedback } from '../store/triageSlice';
import { TriageStatus } from '../types/triage.types';
import { PRIORITY_COLORS, COLORS } from '../theme/colors';
import { PrioritySelector } from '../components/PrioritySelector';
import { StatusToggle } from '../components/StatusToggle';
import { SyncStatusBanner } from '../components/SyncStatusBanner';

interface FormErrors {
  patientName?: string;
  conditionDescription?: string;
  priorityLevel?: string;
}

export const TriageFormScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { isOnline } = useSelector((state: RootState) => state.connectivity);
  const { isSubmitting, submissionFeedback } = useSelector((state: RootState) => state.triage);

  // Form state
  const [patientName, setPatientName] = useState('');
  const [conditionDescription, setConditionDescription] = useState('');
  const [priorityLevel, setPriorityLevel] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [status, setStatus] = useState<TriageStatus>(TriageStatus.Pending);
  const [errors, setErrors] = useState<FormErrors>({});

  // Hazard flash animation for critical priorities
  const hazardFlash = useRef(new Animated.Value(0)).current;
  const feedbackAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (priorityLevel === 1 || priorityLevel === 2) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(hazardFlash, { toValue: 1, duration: 700, useNativeDriver: false }),
          Animated.timing(hazardFlash, { toValue: 0, duration: 700, useNativeDriver: false }),
        ])
      ).start();
    } else {
      hazardFlash.stopAnimation();
      hazardFlash.setValue(0);
    }
  }, [priorityLevel]);

  // Show success feedback
  useEffect(() => {
    if (submissionFeedback === 'synced' || submissionFeedback === 'saved_locally') {
      Animated.sequence([
        Animated.timing(feedbackAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.delay(2500),
        Animated.timing(feedbackAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start(() => {
        dispatch(clearSubmissionFeedback());
      });

      if (submissionFeedback === 'synced' || submissionFeedback === 'saved_locally') {
        // Reset form on success
        setPatientName('');
        setConditionDescription('');
        setPriorityLevel(null);
        setStatus(TriageStatus.Pending);
        setErrors({});
      }
    }
  }, [submissionFeedback]);

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!patientName.trim()) newErrors.patientName = 'Patient name is required';
    if (!conditionDescription.trim()) newErrors.conditionDescription = 'Condition description is required';
    if (!priorityLevel) newErrors.priorityLevel = 'Priority level must be selected';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    dispatch(
      submitTriage({
        formData: {
          patientName,
          conditionDescription,
          priorityLevel: priorityLevel!,
          status,
        },
        isOnline,
      })
    );
  };

  const headerBorderColor = priorityLevel
    ? hazardFlash.interpolate({
        inputRange: [0, 1],
        outputRange: [
          PRIORITY_COLORS[priorityLevel].border + '44',
          PRIORITY_COLORS[priorityLevel].border,
        ],
      })
    : COLORS.border;

  return (
    <View style={styles.root}>
      <SyncStatusBanner />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <Animated.View
            style={[
              styles.header,
              priorityLevel
                ? { borderColor: headerBorderColor, borderWidth: 2 }
                : { borderColor: COLORS.border, borderWidth: 1 },
            ]}
          >
            <View style={styles.headerTop}>
              <Text style={styles.headerTitle}>🚨 TRIAGE INTAKE</Text>
              {!isOnline && (
                <View style={styles.offlinePill}>
                  <Text style={styles.offlinePillText}>OFFLINE</Text>
                </View>
              )}
            </View>
            <Text style={styles.headerSub}>
              Log patient data quickly and accurately
            </Text>
            {priorityLevel && (priorityLevel === 1 || priorityLevel === 2) && (
              <View
                style={[
                  styles.criticalBadge,
                  { backgroundColor: PRIORITY_COLORS[priorityLevel].bg },
                ]}
              >
                <Text style={styles.criticalBadgeText}>
                  ⚠ {PRIORITY_COLORS[priorityLevel].label} — IMMEDIATE ATTENTION REQUIRED
                </Text>
              </View>
            )}
          </Animated.View>

          {/* Form Fields */}
          <View style={styles.form}>
            {/* Patient Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                Patient Name <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.patientName ? styles.inputError : null]}
                value={patientName}
                onChangeText={(t) => {
                  setPatientName(t);
                  if (errors.patientName) setErrors((e) => ({ ...e, patientName: undefined }));
                }}
                placeholder="Enter patient's full name"
                placeholderTextColor={COLORS.placeholder}
                autoCorrect={false}
                returnKeyType="next"
              />
              {errors.patientName ? (
                <Text style={styles.errorText}>{errors.patientName}</Text>
              ) : null}
            </View>

            {/* Condition Description */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                Condition Description <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  errors.conditionDescription ? styles.inputError : null,
                ]}
                value={conditionDescription}
                onChangeText={(t) => {
                  setConditionDescription(t);
                  if (errors.conditionDescription)
                    setErrors((e) => ({ ...e, conditionDescription: undefined }));
                }}
                placeholder="Describe symptoms and condition..."
                placeholderTextColor={COLORS.placeholder}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                returnKeyType="done"
              />
              {errors.conditionDescription ? (
                <Text style={styles.errorText}>{errors.conditionDescription}</Text>
              ) : null}
            </View>

            {/* Priority Level */}
            <View style={styles.fieldGroup}>
              <PrioritySelector
                selected={priorityLevel}
                onSelect={(p) => {
                  setPriorityLevel(p);
                  if (errors.priorityLevel) setErrors((e) => ({ ...e, priorityLevel: undefined }));
                }}
                error={errors.priorityLevel}
              />
            </View>

            {/* Status */}
            <View style={styles.fieldGroup}>
              <StatusToggle selected={status} onSelect={setStatus} />
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.8}
          >
            {isSubmitting ? (
              <Text style={styles.submitBtnText}>⏳  Saving...</Text>
            ) : isOnline ? (
              <Text style={styles.submitBtnText}>✅  Submit & Sync</Text>
            ) : (
              <Text style={styles.submitBtnText}>💾  Save Locally</Text>
            )}
          </TouchableOpacity>

          {/* Feedback toast */}
          <Animated.View
            style={[
              styles.feedbackToast,
              { opacity: feedbackAnim },
              submissionFeedback === 'synced'
                ? styles.feedbackSynced
                : styles.feedbackSavedLocally,
            ]}
            pointerEvents="none"
          >
            <Text style={styles.feedbackText}>
              {submissionFeedback === 'synced'
                ? '✅ Record synced to server'
                : '💾 Record saved locally — will sync when online'}
            </Text>
          </Animated.View>

          <View style={styles.bottomPad} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
  headerSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  offlinePill: {
    backgroundColor: '#5C1A18',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F85149',
  },
  offlinePillText: {
    color: '#F85149',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  criticalBadge: {
    marginTop: 10,
    borderRadius: 6,
    padding: 8,
    alignItems: 'center',
  },
  criticalBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  form: {
    paddingHorizontal: 16,
    gap: 18,
  },
  fieldGroup: {
    gap: 0,
  },
  fieldLabel: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  required: {
    color: '#F85149',
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1.5,
    borderColor: COLORS.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: COLORS.textPrimary,
    fontSize: 15,
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  inputError: {
    borderColor: '#F85149',
  },
  errorText: {
    color: '#F85149',
    fontSize: 12,
    marginTop: 5,
  },
  submitBtn: {
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 18,
    borderRadius: 12,
    backgroundColor: COLORS.submitBtn,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#238636',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: COLORS.submitBtnText,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  feedbackToast: {
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  feedbackSynced: {
    backgroundColor: '#0D1F12',
    borderWidth: 1,
    borderColor: '#2EA043',
  },
  feedbackSavedLocally: {
    backgroundColor: '#2D2006',
    borderWidth: 1,
    borderColor: '#D29922',
  },
  feedbackText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  bottomPad: {
    height: 20,
  },
});
