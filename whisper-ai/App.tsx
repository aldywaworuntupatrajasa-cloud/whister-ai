import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { User, ViewMode, FileMeta, ChatMessage } from './types';
import { StorageService } from './services/storageService';
import { 
  Shield, Lock, Unlock, Upload, FileText, Image as ImageIcon, 
  Video, Mic, Send, Settings, LogOut, Trash2, Download, 
  X, Grid, List, Search, Eye, AlertTriangle, Cpu, HardDrive, Key,
  CheckCircle, Loader2
} from 'lucide-react';
import { APP_NAME, DEFAULT_PIN, MAX_FILE_SIZE } from './constants';
import * as D3 from 'd3'; 

// --- Helpers ---

const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 1024; // Resize to reasonable max dimension
        let width = img.width;
        let height = img.height;
        
        if (width > height) {
          if (width > MAX_DIM) {
            height *= MAX_DIM / width;
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width *= MAX_DIM / height;
            height = MAX_DIM;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        // Compress to JPEG 0.7 quality
        resolve(canvas.toDataURL('image/jpeg', 0.7)); 
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
};

const readFileAsBase64 = (file: File, onProgress: (loaded: number, total: number) => void): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress(e.loaded, e.total);
      }
    };
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// --- Components ---

const Button: React.FC<{ 
  onClick?: () => void; 
  children: React.ReactNode; 
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  className?: string;
  disabled?: boolean;
}> = ({ onClick, children, variant = 'primary', className = '', disabled }) => {
  // Theme: Darker, neon borders, focus glow
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-500/50";
  
  let variantStyle = "";
  // Removed solid backgrounds for a cleaner "glass" look
  if (variant === 'primary') variantStyle = "bg-transparent text-cyan-400 border border-cyan-500/50 hover:bg-cyan-500/10 hover:shadow-[0_0_15px_rgba(6,182,212,0.3)]";
  if (variant === 'secondary') variantStyle = "bg-zinc-900/50 text-slate-300 border border-zinc-700 hover:border-slate-500 hover:text-white";
  if (variant === 'danger') variantStyle = "bg-transparent text-red-400 border border-red-500/50 hover:bg-red-500/10 hover:shadow-[0_0_10px_rgba(239,68,68,0.2)]";
  if (variant === 'ghost') variantStyle = "bg-transparent text-slate-400 hover:text-cyan-300 hover:bg-white/5";

  return (
    <button onClick={onClick} className={`${baseStyle} ${variantStyle} ${className}`} disabled={disabled}>
      {children}
    </button>
  );
};

// --- Sub-views ---

const LoginView: React.FC<{ onLogin: (u: User) => void }> = ({ onLogin }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      let user;
      if (isRegister) {
        user = StorageService.register(email, password, name);
      } else {
        user = StorageService.login(email, password);
      }
      onLogin(user);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050b14] p-4 relative overflow-hidden">
      {/* Abstract Background Elements */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-900/10 rounded-full blur-[100px]"></div>
      
      <div className="w-full max-w-md bg-zinc-900/40 backdrop-blur-xl p-8 rounded-2xl border border-cyan-500/20 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex p-4 rounded-full bg-black/50 border border-cyan-500/30 mb-4 shadow-[0_0_20px_rgba(6,182,212,0.1)]">
            <Cpu className="w-10 h-10 text-cyan-400 animate-pulse" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">{APP_NAME}</h1>
          <p className="text-cyan-500/60 text-xs uppercase tracking-widest mt-2">Secure Neural Interface</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded">{error}</div>}
          
          {isRegister && (
            <div className="space-y-1">
              <label className="text-xs uppercase tracking-wider text-slate-500 font-bold ml-1">Codename</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-black/50 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 focus:shadow-[0_0_15px_rgba(6,182,212,0.1)] transition-all"
                placeholder="Agent Name"
                required
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs uppercase tracking-wider text-slate-500 font-bold ml-1">Identifier</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black/50 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 focus:shadow-[0_0_15px_rgba(6,182,212,0.1)] transition-all"
              placeholder="email@secure.net"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs uppercase tracking-wider text-slate-500 font-bold ml-1">Access Key</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black/50 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 focus:shadow-[0_0_15px_rgba(6,182,212,0.1)] transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <Button className="w-full mt-6 py-4 text-lg border-cyan-500/50 hover:bg-cyan-500/10">
            {isRegister ? 'Initialize Protocol' : 'Establish Connection'}
          </Button>
        </form>

        <div className="mt-8 text-center text-xs text-slate-600">
          <button onClick={() => setIsRegister(!isRegister)} className="hover:text-cyan-400 transition-colors uppercase tracking-wider">
            {isRegister ? 'Return to Login' : 'Request Access'}
          </button>
        </div>
      </div>
    </div>
  );
};

const ChatView: React.FC<{ user: User, onUnlock: () => void, onOpenSettings: () => void }> = ({ user, onUnlock, onOpenSettings }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: `Identity verified. Welcome back, ${user.name}.`, timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    // Check for unlock - EXACT PIN MATCH ONLY
    if (input === user.vaultPin) {
        // Mask the PIN in chat history
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text: '******', timestamp: Date.now() }]);
        
        // Delay slightly for effect then unlock
        setTimeout(() => {
            onUnlock();
        }, 300);
        
        setInput('');
        return;
    }

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
        const apiKey = process.env.API_KEY;
        if (!apiKey) {
           throw new Error("API Key not configured");
        }
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: input,
            config: {
                systemInstruction: "You are Whisper, a high-tech secure vault AI. You are succinct, professional, and slightly cryptic. Do not mention the vault PIN.",
            }
        });
        
        const text = response.text || "No data returned.";
        
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            role: 'model',
            text: text,
            timestamp: Date.now()
        }]);

    } catch (error) {
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            role: 'model',
            text: "Network handshake failed. Retrying neural link...",
            timestamp: Date.now()
        }]);
    } finally {
        setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full relative bg-[#050b14]">
       {/* Settings Button Overlay */}
       <div className="absolute top-4 right-4 z-40">
           <Button variant="ghost" onClick={onOpenSettings}>
               <Settings className="w-5 h-5" />
           </Button>
       </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-xl ${
              msg.role === 'user' 
                ? 'bg-cyan-950/30 border border-cyan-500/20 text-cyan-50 rounded-br-none' 
                : 'bg-zinc-900/80 border border-zinc-800 text-slate-300 rounded-bl-none'
            } animate-fade-in shadow-lg`}>
              <p className="text-sm font-sans leading-relaxed">{msg.text}</p>
              <span className="text-[10px] text-slate-600 block mt-2 text-right opacity-60 font-mono">
                {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </span>
            </div>
          </div>
        ))}
        {isTyping && (
             <div className="flex justify-start">
             <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-xl rounded-bl-none flex gap-2 items-center">
               <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce"></span>
               <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce delay-100"></span>
               <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce delay-200"></span>
             </div>
           </div>
        )}
      </div>

      <div className="p-4 bg-black/40 backdrop-blur-md border-t border-zinc-900">
        <div className="relative max-w-4xl mx-auto group">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Enter command or decryption key..."
            className="w-full bg-black/50 border border-zinc-800 rounded-full pl-6 pr-14 py-4 text-white focus:outline-none focus:border-cyan-500/50 focus:shadow-[0_0_20px_rgba(6,182,212,0.1)] transition-all font-mono text-sm"
          />
          <button 
            onClick={handleSend}
            className="absolute right-2 top-2 p-2 bg-cyan-500/10 rounded-full hover:bg-cyan-500/20 text-cyan-400 transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const VaultView: React.FC<{ user: User }> = ({ user }) => {
  const [files, setFiles] = useState<FileMeta[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileMeta | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [filter, setFilter] = useState<'all'|'image'|'video'|'doc'>('all');
  const [currentUser, setCurrentUser] = useState<User>(user);
  
  // Note State
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  // Upload State
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [toast, setToast] = useState<{msg: string, type: 'error' | 'success'} | null>(null);

  useEffect(() => {
    loadFiles();
    // Fade out toast
    if (toast) {
        const timer = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(timer);
    }
  }, [user.id, toast]);

  const loadFiles = () => {
    setFiles(StorageService.getUserFiles(user.id));
    const updatedUser = StorageService.getCurrentUser();
    if (updatedUser) setCurrentUser(updatedUser);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploadFileName(file.name);
      
      // 1. Validation
      if (file.size > MAX_FILE_SIZE) {
          setToast({msg: "File too large. Max 5MB allowed for demo vault.", type: 'error'});
          e.target.value = ''; // Reset input
          return;
      }

      setIsUploadOpen(false);
      setUploading(true);
      setUploadProgress(0);
      setUploadStatus('Reading file...');

      try {
        let content = '';
        let type: FileMeta['type'] = 'pdf'; 
        
        // Determine type
        if (file.type.startsWith('image/')) type = 'image';
        else if (file.type.startsWith('video/')) type = 'video';
        else if (file.type.includes('spreadsheet') || file.type.includes('excel')) type = 'excel';
        else if (file.type.includes('word') || file.type.includes('document')) type = 'word';

        // 2. Read & Compress
        if (type === 'image') {
            setUploadStatus('Optimizing image...');
            // Artificial delay for UI feel
            await new Promise(r => setTimeout(r, 500)); 
            content = await compressImage(file);
            setUploadProgress(80);
        } else {
            // Read other files
            content = await readFileAsBase64(file, (loaded, total) => {
                setUploadProgress(Math.round((loaded / total) * 80));
            });
        }

        setUploadStatus('Encrypting & Saving...');
        setUploadProgress(90);
        
        // Artificial delay for encryption simulation
        await new Promise(r => setTimeout(r, 600));

        const newFile: FileMeta = {
          id: crypto.randomUUID(),
          userId: user.id,
          name: file.name,
          type: type,
          size: file.size, // Original size metadata
          createdAt: Date.now(),
          mimeType: file.type,
          content: content 
        };

        StorageService.addFile(newFile);
        loadFiles();
        setUploadProgress(100);
        setToast({msg: "File encrypted and stored securely.", type: 'success'});

      } catch (err: any) {
        console.error(err);
        setToast({msg: "Upload failed: " + (err.message || "Storage error"), type: 'error'});
      } finally {
        setUploading(false);
        e.target.value = ''; // Reset
      }
    }
  };

  const handleSaveNote = () => {
      const newFile: FileMeta = {
          id: crypto.randomUUID(),
          userId: user.id,
          name: noteTitle || 'Untitled Note',
          type: 'note',
          size: new Blob([noteContent]).size,
          createdAt: Date.now(),
          mimeType: 'text/plain',
          content: noteContent
      };
      try {
        StorageService.addFile(newFile);
        loadFiles();
        setIsNoteOpen(false);
        setNoteTitle('');
        setNoteContent('');
        setToast({msg: "Note saved.", type: 'success'});
      } catch (e) {
        setToast({msg: "Storage full.", type: 'error'});
      }
  };

  const handleDelete = (id: string) => {
      if(confirm('Are you sure you want to purge this data? This cannot be undone.')) {
          StorageService.deleteFile(id);
          loadFiles();
          if (selectedFile?.id === id) setSelectedFile(null);
          setToast({msg: "File purged from vault.", type: 'success'});
      }
  };

  const filteredFiles = files.filter(f => {
      if (filter === 'all') return true;
      if (filter === 'doc') return ['pdf', 'word', 'excel', 'note'].includes(f.type);
      return f.type === filter;
  });

  const getIcon = (type: string) => {
      switch(type) {
          case 'image': return <ImageIcon className="w-8 h-8 text-purple-400" />;
          case 'video': return <Video className="w-8 h-8 text-pink-400" />;
          case 'note': return <FileText className="w-8 h-8 text-yellow-400" />;
          default: return <FileText className="w-8 h-8 text-blue-400" />;
      }
  };

  const usagePercent = Math.min(100, (currentUser.storageUsed / currentUser.storageLimit) * 100);

  return (
    <div className="h-full flex flex-col bg-[#050b14] relative overflow-hidden">
        {/* Toast */}
        {toast && (
            <div className={`absolute top-20 left-1/2 -translate-x-1/2 z-[70] px-6 py-3 rounded-lg border shadow-2xl flex items-center gap-2 animate-fade-in ${toast.type === 'error' ? 'bg-red-900/90 border-red-500 text-red-100' : 'bg-green-900/90 border-green-500 text-green-100'}`}>
                {toast.type === 'error' ? <AlertTriangle className="w-4 h-4"/> : <CheckCircle className="w-4 h-4"/>}
                <span className="text-sm font-medium">{toast.msg}</span>
            </div>
        )}

        {/* Upload Progress Modal */}
        {uploading && (
            <div className="absolute inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-w-sm bg-zinc-900 border border-zinc-700 p-6 rounded-2xl shadow-2xl">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-white font-medium truncate pr-4">{uploadFileName}</h3>
                        <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
                    </div>
                    <div className="h-2 bg-zinc-800 rounded-full overflow-hidden mb-2">
                        <div 
                            className="h-full bg-cyan-500 transition-all duration-300"
                            style={{width: `${uploadProgress}%`}}
                        ></div>
                    </div>
                    <div className="flex justify-between text-xs text-slate-400">
                        <span>{uploadStatus}</span>
                        <span>{uploadProgress}%</span>
                    </div>
                </div>
            </div>
        )}

        {/* Top Bar */}
        <header className="h-16 border-b border-zinc-900 bg-black/40 backdrop-blur flex items-center justify-between px-6 z-20">
            <div className="flex items-center gap-3">
                <Shield className="w-6 h-6 text-cyan-400" />
                <h2 className="text-xl font-display font-bold text-white tracking-wider">SECURE VAULT</h2>
            </div>
            
            <div className="flex items-center gap-6">
                <div className="w-64">
                    <div className="flex justify-between text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                        <span>Encrypted Storage</span>
                        <span>{formatBytes(currentUser.storageUsed)} / {formatBytes(currentUser.storageLimit)}</span>
                    </div>
                    <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                        <div 
                            className={`h-full ${usagePercent > 90 ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]'} transition-all duration-500`} 
                            style={{width: `${usagePercent}%`}}
                        ></div>
                    </div>
                </div>
            </div>
        </header>

        {/* Toolbar */}
        <div className="p-4 border-b border-zinc-900 flex gap-4 overflow-x-auto z-20 bg-[#050b14]">
            <Button onClick={() => setIsUploadOpen(!isUploadOpen)} disabled={uploading}>
                <Upload className="w-4 h-4" /> Upload
            </Button>
            <Button variant="secondary" onClick={() => setIsNoteOpen(true)}>
                <FileText className="w-4 h-4" /> Secret Note
            </Button>
            <div className="flex-1"></div>
            <div className="flex bg-zinc-900/50 rounded-lg p-1 border border-zinc-800">
                {['all', 'image', 'video', 'doc'].map(f => (
                    <button 
                        key={f}
                        onClick={() => setFilter(f as any)}
                        className={`px-3 py-1 text-xs font-medium rounded capitalize transition-all ${filter === f ? 'bg-zinc-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        {f}
                    </button>
                ))}
            </div>
        </div>

        {/* Upload Dropdown */}
        {isUploadOpen && (
            <div className="absolute top-32 left-4 z-30 p-2 bg-zinc-900/90 backdrop-blur-xl rounded-xl border border-zinc-700 shadow-2xl w-64 animate-fade-in">
                <div className="space-y-1">
                   <label className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg cursor-pointer transition-colors group">
                       <div className="p-2 rounded bg-purple-500/10 group-hover:bg-purple-500/20 text-purple-400"><ImageIcon className="w-4 h-4" /></div>
                       <div>
                           <span className="text-sm text-slate-200 block">Media</span>
                           <span className="text-[10px] text-slate-500 block">Images & Video</span>
                       </div>
                       <input type="file" className="hidden" accept="image/*,video/*" onChange={handleFileUpload} />
                   </label>
                   <label className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg cursor-pointer transition-colors group">
                       <div className="p-2 rounded bg-blue-500/10 group-hover:bg-blue-500/20 text-blue-400"><FileText className="w-4 h-4" /></div>
                       <div>
                           <span className="text-sm text-slate-200 block">Documents</span>
                           <span className="text-[10px] text-slate-500 block">PDF, Word</span>
                       </div>
                       <input type="file" className="hidden" accept=".pdf,.doc,.docx" onChange={handleFileUpload} />
                   </label>
                   <label className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg cursor-pointer transition-colors group">
                       <div className="p-2 rounded bg-green-500/10 group-hover:bg-green-500/20 text-green-400"><Grid className="w-4 h-4" /></div>
                       <div>
                           <span className="text-sm text-slate-200 block">Data</span>
                           <span className="text-[10px] text-slate-500 block">Excel, CSV</span>
                       </div>
                       <input type="file" className="hidden" accept=".xlsx,.csv" onChange={handleFileUpload} />
                   </label>
                </div>
            </div>
        )}

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6 relative z-10">
            {filteredFiles.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-700">
                    <HardDrive className="w-16 h-16 mb-4 opacity-20" />
                    <p className="text-sm font-mono">NO ENCRYPTED DATA FOUND</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {filteredFiles.map(file => (
                        <div 
                            key={file.id} 
                            className="group relative aspect-square bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden hover:border-cyan-500/30 hover:shadow-[0_0_20px_rgba(6,182,212,0.1)] transition-all duration-300 cursor-pointer hover:scale-[1.02]"
                            onClick={() => setSelectedFile(file)}
                        >
                            {/* Thumbnail Logic */}
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                {file.type === 'image' && file.content ? (
                                    <img src={file.content} alt={file.name} className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity duration-300" />
                                ) : (
                                    <div className="opacity-50 group-hover:opacity-100 transition-opacity duration-300 transform group-hover:scale-110">
                                        {getIcon(file.type)}
                                    </div>
                                )}
                            </div>
                            
                            {/* Overlay info */}
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-3 pt-6">
                                <p className="text-xs text-slate-200 truncate font-medium group-hover:text-cyan-400 transition-colors">{file.name}</p>
                                <p className="text-[10px] text-slate-500 font-mono">{formatBytes(file.size)}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>

        {/* Modals */}
        {/* Note Editor */}
        {isNoteOpen && (
             <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                 <div className="w-full max-w-2xl bg-[#050b14] border border-zinc-800 rounded-2xl p-6 shadow-2xl">
                     <h3 className="text-lg font-display text-white mb-4 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-yellow-500" />
                        Create Encrypted Note
                     </h3>
                     <input 
                        className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg p-3 text-white mb-4 focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 focus:outline-none transition-all placeholder:text-slate-600" 
                        placeholder="Subject Line"
                        value={noteTitle}
                        onChange={e => setNoteTitle(e.target.value)}
                     />
                     <textarea 
                        className="w-full h-64 bg-zinc-900/50 border border-zinc-800 rounded-lg p-3 text-slate-300 mb-6 focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 focus:outline-none resize-none font-mono text-sm placeholder:text-slate-600"
                        placeholder="Enter classified information..."
                        value={noteContent}
                        onChange={e => setNoteContent(e.target.value)}
                     ></textarea>
                     <div className="flex justify-end gap-3">
                         <Button variant="ghost" onClick={() => setIsNoteOpen(false)}>Discard</Button>
                         <Button onClick={handleSaveNote}>Encrypt & Store</Button>
                     </div>
                 </div>
             </div>
        )}

        {/* File Viewer */}
        {selectedFile && (
            <div className="absolute inset-0 z-50 bg-[#050b14]/95 flex flex-col animate-fade-in backdrop-blur-xl">
                <div className="h-16 flex items-center justify-between px-6 border-b border-zinc-800">
                    <div className="flex items-center gap-3 overflow-hidden">
                        <div className="p-2 bg-zinc-900 rounded-lg">
                            {getIcon(selectedFile.type)}
                        </div>
                        <h3 className="text-white font-medium truncate max-w-md">{selectedFile.name}</h3>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" onClick={() => setToast({msg: "Download simulated.", type: 'success'})}>
                            <Download className="w-5 h-5" />
                        </Button>
                        <Button variant="danger" onClick={() => handleDelete(selectedFile.id)}>
                            <Trash2 className="w-5 h-5" />
                        </Button>
                        <button onClick={() => setSelectedFile(null)} className="p-2 hover:bg-zinc-800 rounded-full text-slate-400 hover:text-white transition-colors">
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>
                <div className="flex-1 flex items-center justify-center p-8 overflow-auto">
                    {selectedFile.type === 'image' && (
                        <img src={selectedFile.content} alt="preview" className="max-h-full max-w-full rounded-lg shadow-2xl border border-zinc-800" />
                    )}
                    {selectedFile.type === 'video' && (
                        <video controls src={selectedFile.content} className="max-h-full max-w-full rounded-lg shadow-2xl border border-zinc-800" />
                    )}
                    {selectedFile.type === 'note' && (
                        <div className="w-full max-w-3xl bg-zinc-900 border border-zinc-800 text-slate-300 p-8 rounded-lg shadow-2xl min-h-[50vh] whitespace-pre-wrap font-mono text-sm">
                            {selectedFile.content}
                        </div>
                    )}
                    {(selectedFile.type === 'pdf' || selectedFile.type === 'word' || selectedFile.type === 'excel') && (
                        <div className="text-center text-slate-500">
                            <div className="w-24 h-24 mx-auto mb-4 bg-zinc-900 rounded-full flex items-center justify-center">
                                <FileText className="w-10 h-10 opacity-50" />
                            </div>
                            <p className="text-lg text-slate-300 mb-2">Secure Document Preview</p>
                            <p className="text-sm opacity-60">External viewer required for this format.</p>
                            <Button className="mt-6 mx-auto" onClick={() => setToast({msg: "Download started.", type: 'success'})}>Download Encrypted File</Button>
                        </div>
                    )}
                </div>
            </div>
        )}
    </div>
  );
};

const AdminView: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  
  useEffect(() => {
    refreshUsers();
  }, []);

  const refreshUsers = () => {
      setUsers(StorageService.getAllUsers());
  };

  const handleResetPin = (userId: string, userName: string) => {
      if (confirm(`Reset Vault PIN for ${userName} to '1234'?`)) {
          StorageService.updateUserPin(userId, DEFAULT_PIN);
          alert('PIN reset successfully.');
          refreshUsers();
      }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#050b14] p-8">
        <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-display font-bold text-white mb-8 border-b border-zinc-800 pb-4 flex items-center gap-4">
                <Shield className="w-8 h-8 text-red-500" />
                Mainframe Administration
            </h1>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-zinc-900/50 p-6 rounded-xl border border-zinc-800">
                    <h3 className="text-slate-500 text-xs uppercase tracking-widest">Total Users</h3>
                    <p className="text-3xl font-bold text-white mt-2">{users.length}</p>
                </div>
                <div className="bg-zinc-900/50 p-6 rounded-xl border border-zinc-800">
                    <h3 className="text-slate-500 text-xs uppercase tracking-widest">System Load</h3>
                    <p className="text-3xl font-bold text-white mt-2 flex items-center gap-2">
                        12% <span className="text-sm font-normal text-green-500">Stable</span>
                    </p>
                </div>
                <div className="bg-zinc-900/50 p-6 rounded-xl border border-zinc-800">
                    <h3 className="text-slate-500 text-xs uppercase tracking-widest">Storage Used</h3>
                    <p className="text-3xl font-bold text-white mt-2">
                        {formatBytes(users.reduce((acc, u) => acc + u.storageUsed, 0))}
                    </p>
                </div>
            </div>

            <div className="bg-zinc-900/30 rounded-xl border border-zinc-800 overflow-hidden">
                <table className="w-full text-left text-sm text-slate-400">
                    <thead className="bg-zinc-900/80 uppercase font-bold text-slate-500 text-xs tracking-wider">
                        <tr>
                            <th className="p-4">User Identity</th>
                            <th className="p-4">Role</th>
                            <th className="p-4">Storage</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                        {users.map(u => (
                            <tr key={u.id} className="hover:bg-zinc-800/30 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-slate-200">{u.name}</div>
                                    <div className="text-xs opacity-60">{u.email}</div>
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded text-[10px] uppercase tracking-wide font-bold ${u.role === 'admin' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'}`}>
                                        {u.role}
                                    </span>
                                </td>
                                <td className="p-4 font-mono text-xs">
                                    {((u.storageUsed / u.storageLimit) * 100).toFixed(1)}%
                                </td>
                                <td className="p-4">
                                    <span className="text-green-500 text-xs uppercase font-bold tracking-wider flex items-center gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> Online
                                    </span>
                                </td>
                                <td className="p-4 text-right">
                                    <Button variant="secondary" className="text-xs py-1 h-8" onClick={() => handleResetPin(u.id, u.name)}>Reset PIN</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
  );
};

const PinSetupModal: React.FC<{ 
  user: User, 
  onClose: () => void, 
  forceSetup?: boolean,
  onUpdate: (u: User) => void
}> = ({ user, onClose, forceSetup, onUpdate }) => {
    const [currentPin, setCurrentPin] = useState('');
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [error, setError] = useState('');

    const handleSave = () => {
        setError('');
        
        if (!forceSetup) {
            if (currentPin !== user.vaultPin) {
                setError('Current PIN is incorrect.');
                return;
            }
        }

        if (newPin.length < 4) {
            setError('PIN must be at least 4 characters.');
            return;
        }

        if (newPin !== confirmPin) {
            setError('PINs do not match.');
            return;
        }

        if (newPin === DEFAULT_PIN) {
             setError('Cannot use default PIN.');
             return;
        }

        StorageService.updateUserPin(user.id, newPin);
        const updatedUser = { ...user, vaultPin: newPin };
        onUpdate(updatedUser);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[#050b14] p-8 rounded-2xl border border-cyan-500/30 shadow-[0_0_50px_rgba(0,0,0,0.5)] animate-fade-in relative">
                <div className="text-center mb-6">
                    <div className="inline-flex p-3 rounded-full bg-black/50 border border-cyan-500/30 mb-4 shadow-[0_0_15px_rgba(6,182,212,0.1)]">
                        <Key className="w-8 h-8 text-cyan-400" />
                    </div>
                    <h2 className="text-xl font-display font-bold text-white tracking-wide">
                        {forceSetup ? 'Security Initialization' : 'Update Vault Security'}
                    </h2>
                    <p className="text-slate-400 text-xs mt-2 max-w-xs mx-auto">
                        {forceSetup 
                           ? 'A personalized Vault PIN is required to access secure storage.' 
                           : 'Enter your current PIN to authorize changes.'}
                    </p>
                </div>

                <div className="space-y-4">
                    {error && <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg text-center">{error}</div>}

                    {!forceSetup && (
                        <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-bold ml-1">Current PIN</label>
                            <input 
                                type="password" 
                                value={currentPin}
                                onChange={(e) => setCurrentPin(e.target.value)}
                                className="w-full bg-black/50 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 transition-all text-center tracking-[0.5em] font-mono"
                                placeholder="••••"
                            />
                        </div>
                    )}

                    <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-slate-500 font-bold ml-1">New Vault PIN</label>
                        <input 
                            type="password" 
                            value={newPin}
                            onChange={(e) => setNewPin(e.target.value)}
                            className="w-full bg-black/50 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 transition-all text-center tracking-[0.5em] font-mono"
                            placeholder="••••"
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-slate-500 font-bold ml-1">Confirm New PIN</label>
                        <input 
                            type="password" 
                            value={confirmPin}
                            onChange={(e) => setConfirmPin(e.target.value)}
                            className="w-full bg-black/50 border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 transition-all text-center tracking-[0.5em] font-mono"
                            placeholder="••••"
                        />
                    </div>

                    <div className="pt-4 flex gap-3">
                        {!forceSetup && (
                            <Button variant="ghost" className="flex-1" onClick={onClose}>Cancel</Button>
                        )}
                        <Button className="flex-1" onClick={handleSave}>
                            {forceSetup ? 'Initialize Vault' : 'Update PIN'}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Main App ---

const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>('login');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // Pin Modal State
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinModalForce, setPinModalForce] = useState(false);

  // Idle Timer
  const idleTimeoutRef = useRef<any>(null);

  const resetIdleTimer = () => {
      if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
      if (currentUser) {
          idleTimeoutRef.current = setTimeout(() => {
              handleLogout();
              // In a real app we might show a modal before, but here we just logout
          }, 300000); // 5 mins
      }
  };

  useEffect(() => {
      window.addEventListener('mousemove', resetIdleTimer);
      window.addEventListener('keydown', resetIdleTimer);
      return () => {
          window.removeEventListener('mousemove', resetIdleTimer);
          window.removeEventListener('keydown', resetIdleTimer);
      };
  }, [currentUser]);

  // Check auth on load
  useEffect(() => {
      const user = StorageService.getCurrentUser();
      if (user) {
          handleLogin(user);
      }
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'admin') {
        setView('admin');
    } else {
        setView('chat');
        // Check if forced PIN setup needed
        if (user.vaultPin === DEFAULT_PIN) {
            setPinModalForce(true);
            setIsPinModalOpen(true);
        }
    }
  };

  const handleLogout = () => {
    StorageService.logout();
    setCurrentUser(null);
    setView('login');
    setIsPinModalOpen(false);
  };

  return (
    <div className="w-full h-screen font-sans text-slate-300 bg-[#050b14] flex flex-col selection:bg-cyan-500/30 selection:text-white">
      {view === 'login' && <LoginView onLogin={handleLogin} />}
      
      {view !== 'login' && currentUser && (
          <>
            {/* Top Navigation */}
            {view !== 'chat' && (
               <nav className="h-14 bg-black/80 backdrop-blur border-b border-zinc-900 flex items-center justify-between px-4 z-50">
                   <div className="flex items-center gap-4">
                       <span className="font-display font-bold tracking-widest text-cyan-500">WHISPER AI</span>
                       {currentUser.role === 'admin' && <span className="text-[10px] bg-red-900/50 text-red-200 px-2 py-0.5 rounded border border-red-500/30">ADMIN</span>}
                   </div>
                   <div className="flex items-center gap-2">
                       {view === 'vault' && (
                           <Button variant="ghost" onClick={() => setView('chat')}>
                               <Lock className="w-4 h-4" /> Lock Vault
                           </Button>
                       )}
                       <div className="flex items-center gap-2 px-3 py-1 bg-zinc-900 rounded-full border border-zinc-800">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]"></div>
                            <span className="text-xs font-mono">{currentUser.name}</span>
                       </div>
                       <Button variant="ghost" onClick={handleLogout}>
                           <LogOut className="w-4 h-4" />
                       </Button>
                   </div>
               </nav>
            )}

            {/* PIN Setup Modal */}
            {isPinModalOpen && (
                <PinSetupModal 
                    user={currentUser} 
                    forceSetup={pinModalForce}
                    onClose={() => setIsPinModalOpen(false)} 
                    onUpdate={(u) => {
                        setCurrentUser(u);
                        setPinModalForce(false);
                        setIsPinModalOpen(false);
                    }}
                />
            )}

            {/* Content Area */}
            <main className="flex-1 overflow-hidden relative">
                {view === 'chat' && (
                    <div className="h-full flex flex-col">
                        <div className="absolute top-4 right-16 z-50 opacity-20 hover:opacity-100 transition-opacity">
                            <Button variant="ghost" onClick={handleLogout}>Logout</Button>
                        </div>
                        <ChatView 
                            user={currentUser} 
                            onUnlock={() => setView('vault')} 
                            onOpenSettings={() => {
                                setPinModalForce(false);
                                setIsPinModalOpen(true);
                            }}
                        />
                    </div>
                )}
                {view === 'vault' && <VaultView user={currentUser} />}
                {view === 'admin' && <AdminView />}
            </main>
          </>
      )}
    </div>
  );
};

export default App;