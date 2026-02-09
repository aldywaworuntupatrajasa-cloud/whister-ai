export const APP_NAME = "Whisper AI";
export const STORAGE_LIMIT_DEFAULT = 20 * 1024 * 1024; // 20 MB Realistic for LocalStorage
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB Limit
export const ADMIN_EMAIL = "admin@whisper.ai";
export const MOCK_ADMIN_PASS = "admin123"; // For demo
export const DEFAULT_PIN = "1234";

// Mock initial Admin user
export const MOCK_ADMIN_USER = {
  id: 'admin-01',
  email: ADMIN_EMAIL,
  name: 'System Administrator',
  vaultPin: '1234', // Default for consistency, though admin uses separate login
  storageUsed: 0,
  storageLimit: STORAGE_LIMIT_DEFAULT * 5, // Admin gets more mock space
  role: 'admin',
  isPremium: true
};