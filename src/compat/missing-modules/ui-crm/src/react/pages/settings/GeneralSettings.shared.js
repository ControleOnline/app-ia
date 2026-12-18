// app-ia stub for ui-crm (not installed, api-community#562). Only the symbols
// imported by ui-common's ManagerOrderNotificationsPage are provided; order
// notification settings are not part of app-ia.
const parseJsonValue = (value, fallback) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const normalizeNotificationTargets = value => {
  const parsed = parseJsonValue(value, []);
  if (Array.isArray(parsed)) {
    return parsed.map(item => String(item || '').trim()).filter(Boolean);
  }
  return String(value || '')
    .split(/\r?\n|,/)
    .map(item => item.trim())
    .filter(Boolean);
};

export const useGeneralSettingsConfig = () => ({
  effectiveCompanyConfigs: {},
  isSaving: false,
  saveConfig: async () => null,
  saveConfigs: async () => null,
});
