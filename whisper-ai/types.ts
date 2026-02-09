export type ViewMode = 'login' | 'chat' | 'vault' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  vaultPin: string; // Hashed in real app
  storageUsed: number;
  storageLimit: number; // Bytes, default 10GB
  role: 'user' | 'admin';
  isPremium: boolean;
}

export interface FileMeta {
  id: string;
  userId: string;
  name: string;
  type: 'image' | 'video' | 'pdf' | 'excel' | 'word' | 'note';
  size: number;
  createdAt: number;
  content?: string; // Base64 for demo purposes (small files) or text content
  thumbnail?: string;
  mimeType: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
}
