// Priority color system — designed for high-visibility in emergency settings
export const PRIORITY_COLORS: Record<number, { bg: string; text: string; border: string; label: string }> = {
  1: { bg: '#CC0000', text: '#FFFFFF', border: '#FF0000', label: 'CRITICAL' },
  2: { bg: '#E85000', text: '#FFFFFF', border: '#FF6A00', label: 'URGENT' },
  3: { bg: '#D4A500', text: '#1A1A1A', border: '#FFD000', label: 'MODERATE' },
  4: { bg: '#2E7D32', text: '#FFFFFF', border: '#4CAF50', label: 'LOW' },
  5: { bg: '#1565C0', text: '#FFFFFF', border: '#42A5F5', label: 'MINIMAL' },
};

export const COLORS = {
  // App background — dark, professional
  background: '#0D1117',
  surface: '#161B22',
  surfaceElevated: '#21262D',
  border: '#30363D',

  // Text
  textPrimary: '#E6EDF3',
  textSecondary: '#8B949E',
  textMuted: '#484F58',

  // Status
  online: '#3FB950',
  offline: '#F85149',
  syncing: '#D29922',

  // Form
  inputBg: '#0D1117',
  inputBorder: '#30363D',
  inputBorderFocus: '#388BFD',
  placeholder: '#484F58',

  // Button
  submitBtn: '#238636',
  submitBtnHover: '#2EA043',
  submitBtnText: '#FFFFFF',
};
