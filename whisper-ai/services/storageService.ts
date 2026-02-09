import { User, FileMeta } from '../types';
import { STORAGE_LIMIT_DEFAULT, MOCK_ADMIN_USER, DEFAULT_PIN, ADMIN_EMAIL } from '../constants';

// Keys
const USERS_KEY = 'whisper_users';
const FILES_KEY = 'whisper_files';
const CURRENT_USER_KEY = 'whisper_current_user';

// Helpers
const getUsers = (): User[] => {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [MOCK_ADMIN_USER as User];
};

const saveUsers = (users: User[]) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

const getFiles = (): FileMeta[] => {
  const data = localStorage.getItem(FILES_KEY);
  return data ? JSON.parse(data) : [];
};

const saveFiles = (files: FileMeta[]) => {
  try {
    localStorage.setItem(FILES_KEY, JSON.stringify(files));
  } catch (e) {
    alert("Local Storage Quota Exceeded! In a real app, this would upload to Cloud Storage.");
  }
};

export const StorageService = {
  // Auth
  register: (email: string, password: string, name: string): User => {
    const users = getUsers();
    if (users.find(u => u.email === email)) {
      throw new Error("User already exists");
    }
    
    // Automatically assign admin role if email matches
    const role = email === ADMIN_EMAIL ? 'admin' : 'user';

    const newUser: User = {
      id: crypto.randomUUID(),
      email,
      name,
      vaultPin: DEFAULT_PIN, // Default PIN for new users
      storageUsed: 0,
      storageLimit: STORAGE_LIMIT_DEFAULT,
      role: role,
      isPremium: false
    };
    users.push(newUser);
    saveUsers(users);
    return newUser;
  },

  login: (email: string, password: string): User => {
    const users = getUsers();
    // In real app, verify hashed password
    const user = users.find(u => u.email === email);
    if (!user) throw new Error("Invalid credentials");
    if (email === MOCK_ADMIN_USER.email && password !== 'admin123') throw new Error("Invalid credentials");
    
    // Simulate token
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
    return user;
  },

  logout: () => {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  getCurrentUser: (): User | null => {
    const data = localStorage.getItem(CURRENT_USER_KEY);
    return data ? JSON.parse(data) : null;
  },

  updateUserPin: (userId: string, newPin: string) => {
    const users = getUsers();
    const idx = users.findIndex(u => u.id === userId);
    if (idx !== -1) {
      users[idx].vaultPin = newPin;
      saveUsers(users);
      // Update session if it's current user
      const currentUser = StorageService.getCurrentUser();
      if (currentUser && currentUser.id === userId) {
        currentUser.vaultPin = newPin;
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
      }
    }
  },

  // File System
  getUserFiles: (userId: string): FileMeta[] => {
    const files = getFiles();
    return files.filter(f => f.userId === userId);
  },

  getAllFiles: (): FileMeta[] => {
    return getFiles(); // Admin only
  },

  addFile: (file: FileMeta) => {
    const files = getFiles();
    files.push(file);
    saveFiles(files);

    // Update User Quota
    const users = getUsers();
    const userIdx = users.findIndex(u => u.id === file.userId);
    if (userIdx !== -1) {
      users[userIdx].storageUsed += file.size;
      saveUsers(users);
      
      const currentUser = StorageService.getCurrentUser();
      if(currentUser && currentUser.id === file.userId) {
         currentUser.storageUsed += file.size;
         localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
      }
    }
  },

  deleteFile: (fileId: string) => {
    const files = getFiles();
    const file = files.find(f => f.id === fileId);
    if (!file) return;

    const newFiles = files.filter(f => f.id !== fileId);
    saveFiles(newFiles);

    // Revert Quota
    const users = getUsers();
    const userIdx = users.findIndex(u => u.id === file.userId);
    if (userIdx !== -1) {
      users[userIdx].storageUsed = Math.max(0, users[userIdx].storageUsed - file.size);
      saveUsers(users);
       
      const currentUser = StorageService.getCurrentUser();
      if(currentUser && currentUser.id === file.userId) {
         currentUser.storageUsed = Math.max(0, currentUser.storageUsed - file.size);
         localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
      }
    }
  },

  renameFile: (fileId: string, newName: string) => {
    const files = getFiles();
    const file = files.find(f => f.id === fileId);
    if (file) {
      file.name = newName;
      saveFiles(files);
    }
  },
  
  // Admin functions
  getAllUsers: (): User[] => {
    return getUsers();
  }
};