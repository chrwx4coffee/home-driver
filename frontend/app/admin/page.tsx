'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Cookies from 'js-cookie';
import {
    Users, HardDrive, LogOut, Plus, Copy, Check,
    UserPlus, Shield, Calendar, FileText, Download,
    Trash2, Edit, Search, Filter, ChevronDown, X, Save
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

function formatBytes(bytes: number, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

interface UserData {
    id: string;
    name: string | null;
    role: string;
    quota: string;
    fileCount: number;
    tokens: string[];
    createdAt: string;
}

export default function AdminPage() {
    const [users, setUsers] = useState<UserData[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [newUserName, setNewUserName] = useState('');
    const [newUserQuotaGB, setNewUserQuotaGB] = useState(5);
    const [creating, setCreating] = useState(false);
    const [copiedToken, setCopiedToken] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRole, setSelectedRole] = useState<string>('ALL');
    const [showTokens, setShowTokens] = useState<Record<string, boolean>>({});

    // Edit state
    const [editingUserId, setEditingUserId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');
    const [editQuotaGB, setEditQuotaGB] = useState(0);

    const [stats, setStats] = useState({
        totalUsers: 0,
        totalStorage: 0,
        totalFiles: 0,
        adminCount: 0
    });
    const router = useRouter();

    useEffect(() => {
        const userCookie = Cookies.get('user');
        if (!userCookie) {
            router.push('/');
            return;
        }
        const user = JSON.parse(userCookie);
        if (user.role !== 'ADMIN') {
            router.push('/dashboard');
            return;
        }
        fetchUsers();
    }, []);

    useEffect(() => {
        let filtered = users;

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            filtered = filtered.filter(user =>
                (user.name?.toLowerCase() || '').includes(lowerSearch) ||
                user.id.toLowerCase().includes(lowerSearch) ||
                user.tokens.some(token => token.toLowerCase().includes(lowerSearch))
            );
        }

        if (selectedRole !== 'ALL') {
            filtered = filtered.filter(user => user.role === selectedRole);
        }

        setFilteredUsers(filtered);

        // Calculate stats
        const totalStorage = filtered.reduce((sum, user) => sum + Number(user.quota), 0);
        const totalFiles = filtered.reduce((sum, user) => sum + user.fileCount, 0);
        const adminCount = filtered.filter(user => user.role === 'ADMIN').length;

        setStats({
            totalUsers: filtered.length,
            totalStorage,
            totalFiles,
            adminCount
        });
    }, [users, searchTerm, selectedRole]);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/admin/users');
            setUsers(res.data);
        } catch (err) {
            toast.error('Kullanıcılar yüklenirken bir hata oluştu');
            console.error('Error fetching users:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async () => {
        if (newUserQuotaGB < 1) {
            toast.error('Kota en az 1 GB olmalıdır');
            return;
        }

        setCreating(true);
        try {
            const quotaBytes = newUserQuotaGB * 1024 * 1024 * 1024;
            await api.post('/admin/users', {
                quotaBytes,
                name: newUserName
            });
            await fetchUsers();
            toast.success('Kullanıcı başarıyla oluşturuldu!');
            setNewUserName('');
            setNewUserQuotaGB(5);
        } catch (err) {
            toast.error('Kullanıcı oluşturulamadı');
            console.error('Error creating user:', err);
        } finally {
            setCreating(false);
        }
    };

    const handleUpdateUser = async () => {
        if (!editingUserId) return;

        try {
            const quotaBytes = editQuotaGB * 1024 * 1024 * 1024;
            await api.put(`/admin/users/${editingUserId}`, {
                name: editName,
                quotaBytes
            });
            toast.success('Kullanıcı güncellendi');
            setEditingUserId(null);
            fetchUsers();
        } catch (err) {
            toast.error('Güncelleme başarısız');
        }
    };

    const startEditing = (user: UserData) => {
        setEditingUserId(user.id);
        setEditName(user.name || '');
        setEditQuotaGB(Math.round(Number(user.quota) / (1024 * 1024 * 1024)));
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedToken(text);
        toast.success('Token kopyalandı!', {
            icon: '📋',
            duration: 2000,
        });
        setTimeout(() => setCopiedToken(null), 2000);
    };

    const handleLogout = () => {
        Cookies.remove('token');
        Cookies.remove('user');
        router.push('/');
        toast.success('Başarıyla çıkış yapıldı');
    };

    const toggleTokens = (userId: string) => {
        setShowTokens(prev => ({
            ...prev,
            [userId]: !prev[userId]
        }));
    };

    const deleteUser = async (userId: string) => {
        if (!confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?')) return;

        try {
            await api.delete(`/admin/users/${userId}`);
            await fetchUsers();
            toast.success('Kullanıcı başarıyla silindi');
        } catch (err) {
            toast.error('Kullanıcı silinemedi');
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white font-sans">
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        background: '#1f2937',
                        color: '#fff',
                        border: '1px solid #374151'
                    }
                }}
            />

            {/* Navigation */}
            <nav className="bg-gray-900/80 backdrop-blur-lg border-b border-gray-800 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center space-x-4">
                            <div className="p-2 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 shadow-lg">
                                <Shield size={24} />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                                    Admin Panel
                                </h1>
                                <p className="text-xs text-gray-400">Yönetim Paneli</p>
                            </div>
                        </div>

                        <div className="flex items-center space-x-4">
                            <button
                                onClick={handleLogout}
                                className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-all duration-200"
                            >
                                <LogOut size={18} />
                                <span>Çıkış Yap</span>
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Stats Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="bg-gray-900/50 backdrop-blur border border-gray-800 rounded-2xl p-6 shadow-xl">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Toplam Kullanıcı</p>
                                <p className="text-3xl font-bold mt-2">{stats.totalUsers}</p>
                            </div>
                            <div className="p-3 rounded-full bg-blue-500/20">
                                <Users className="text-blue-400" size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-900/50 backdrop-blur border border-gray-800 rounded-2xl p-6 shadow-xl">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Toplam Kota</p>
                                <p className="text-2xl font-bold mt-2 truncate max-w-[120px]">{formatBytes(stats.totalStorage)}</p>
                            </div>
                            <div className="p-3 rounded-full bg-purple-500/20">
                                <HardDrive className="text-purple-400" size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-900/50 backdrop-blur border border-gray-800 rounded-2xl p-6 shadow-xl">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Toplam Dosya</p>
                                <p className="text-3xl font-bold mt-2">{stats.totalFiles}</p>
                            </div>
                            <div className="p-3 rounded-full bg-green-500/20">
                                <FileText className="text-green-400" size={24} />
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-900/50 backdrop-blur border border-gray-800 rounded-2xl p-6 shadow-xl">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-400 text-sm">Adminler</p>
                                <p className="text-3xl font-bold mt-2">{stats.adminCount}</p>
                            </div>
                            <div className="p-3 rounded-full bg-red-500/20">
                                <Shield className="text-red-400" size={24} />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Create User Card */}
                    <div className="lg:col-span-1">
                        <div className="bg-gray-900 border border-gray-800 p-8 rounded-2xl shadow-xl sticky top-24">
                            <div className="flex items-center space-x-3 mb-6">
                                <div className="p-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600">
                                    <UserPlus size={20} />
                                </div>
                                <h2 className="text-xl font-bold">Kullanıcı Ekle</h2>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Ad Soyad
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Kullanıcı Adı"
                                        value={newUserName}
                                        onChange={(e) => setNewUserName(e.target.value)}
                                        className="w-full bg-black/30 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Depolama Kotası (GB)
                                    </label>
                                    <div className="flex items-center space-x-4">
                                        <input
                                            type="range"
                                            min="1"
                                            max="100"
                                            value={newUserQuotaGB}
                                            onChange={(e) => setNewUserQuotaGB(parseInt(e.target.value))}
                                            className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                                        />
                                        <span className="text-purple-400 font-bold w-12 text-right">{newUserQuotaGB}GB</span>
                                    </div>
                                </div>

                                <button
                                    onClick={handleCreateUser}
                                    disabled={creating}
                                    className="w-full flex items-center justify-center space-x-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold py-4 rounded-xl transition-all shadow-lg hover:shadow-purple-500/20 disabled:opacity-50"
                                >
                                    {creating ? (
                                        <div className="animate-spin h-5 w-5 border-2 border-white rounded-full border-t-transparent" />
                                    ) : (
                                        <Plus size={20} />
                                    )}
                                    <span>{creating ? 'Oluşturuluyor...' : 'Kullanıcıyı Kaydet'}</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Users List */}
                    <div className="lg:col-span-2">
                        <div className="bg-gray-900 border border-gray-800 rounded-2xl shadow-xl overflow-hidden">
                            <div className="px-6 py-6 border-b border-gray-800 bg-gray-900/50">
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <h2 className="text-xl font-bold">Kullanıcı Yönetimi ({filteredUsers.length})</h2>
                                    <div className="flex gap-2 w-full md:w-auto">
                                        <div className="relative flex-1">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                                            <input
                                                type="text"
                                                placeholder="İsim veya ID ara..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                className="w-full pl-10 pr-4 py-2 bg-black/30 border border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            />
                                        </div>
                                        <select
                                            value={selectedRole}
                                            onChange={(e) => setSelectedRole(e.target.value)}
                                            className="px-3 py-2 bg-black/30 border border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        >
                                            <option value="ALL">Hepsi</option>
                                            <option value="ADMIN">Admin</option>
                                            <option value="USER">User</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="divide-y divide-gray-800 max-h-[70vh] overflow-y-auto custom-scrollbar">
                                {loading ? (
                                    <div className="p-12 text-center text-gray-500">Yükleniyor...</div>
                                ) : filteredUsers.length === 0 ? (
                                    <div className="p-12 text-center text-gray-500">Kullanıcı bulunamadı.</div>
                                ) : (
                                    filteredUsers.map((user) => (
                                        <div key={user.id} className="p-6 hover:bg-gray-800/10 transition-all animate-fadeIn">
                                            {editingUserId === user.id ? (
                                                <div className="space-y-4 bg-gray-800/20 p-4 rounded-xl border border-purple-500/30">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="text-xs text-gray-400 mb-1 block">İsim</label>
                                                            <input
                                                                value={editName}
                                                                onChange={e => setEditName(e.target.value)}
                                                                className="w-full bg-black/40 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-purple-500 outline-none"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-gray-400 mb-1 block">Kota (GB)</label>
                                                            <input
                                                                type="number"
                                                                value={editQuotaGB}
                                                                onChange={e => setEditQuotaGB(parseInt(e.target.value) || 1)}
                                                                className="w-full bg-black/40 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-purple-500 outline-none"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end gap-2">
                                                        <button onClick={() => setEditingUserId(null)} className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">Vazgeç</button>
                                                        <button onClick={handleUpdateUser} className="flex items-center gap-2 px-4 py-2 bg-purple-600 rounded-lg text-sm hover:bg-purple-500 transition-colors">
                                                            <Save size={16} /> Kaydet
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-3 mb-1">
                                                            <span className="font-bold text-lg text-gray-100">
                                                                {user.name || "İsimsiz Kullanıcı"}
                                                            </span>
                                                            <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full ${user.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                                                {user.role}
                                                            </span>
                                                        </div>
                                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                                                            <span className="flex items-center gap-1"><Calendar size={12} /> {new Date(user.createdAt).toLocaleDateString()}</span>
                                                            <span className="flex items-center gap-1"><FileText size={12} /> {user.fileCount} dosya</span>
                                                            <span className="flex items-center gap-1"><HardDrive size={12} /> {formatBytes(Number(user.quota))}</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                                                        <button onClick={() => toggleTokens(user.id)} className="text-xs text-gray-400 hover:text-white transition-colors underline underline-offset-4">
                                                            {showTokens[user.id] ? 'Gizle' : 'Tokenları Gör'}
                                                        </button>
                                                        <button onClick={() => startEditing(user)} className="p-2 text-gray-400 hover:text-blue-400 bg-gray-800/50 rounded-lg transition-colors" title="Düzenle">
                                                            <Edit size={16} />
                                                        </button>
                                                        <button onClick={() => deleteUser(user.id)} className="p-2 text-gray-400 hover:text-red-400 bg-gray-800/50 rounded-lg transition-colors" title="Sil">
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {showTokens[user.id] && !editingUserId && (
                                                <div className="mt-4 space-y-2 animate-slideDown">
                                                    {user.tokens.map((token, idx) => (
                                                        <div key={idx} className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-gray-800 group">
                                                            <code className="text-xs text-gray-400 font-mono truncate max-w-[200px] md:max-w-md">{token}</code>
                                                            <button
                                                                onClick={() => copyToClipboard(token)}
                                                                className="p-1.5 text-gray-500 hover:text-white transition-colors"
                                                            >
                                                                {copiedToken === token ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #374151;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #4b5563;
                }
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.3s ease-out forwards;
                }
                @keyframes slideDown {
                    from { opacity: 0; max-height: 0; }
                    to { opacity: 1; max-height: 500px; }
                }
                .animate-slideDown {
                    animation: slideDown 0.4s ease-out forwards;
                    overflow: hidden;
                }
            `}</style>
        </div>
    );
}