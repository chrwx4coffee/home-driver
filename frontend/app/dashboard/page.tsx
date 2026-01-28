'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Cookies from 'js-cookie';
import { LogOut, Upload, File as FileIcon, Trash2, Download, HardDrive, AlertCircle } from 'lucide-react';

// Simulating utils inline for now to avoid complexity of creating another file
function formatBytes(bytes: number, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

interface FileData {
    id: string;
    originalName: string;
    size: string;
    mimeType: string;
    createdAt: string;
}

export default function DashboardPage() {
    const [files, setFiles] = useState<FileData[]>([]);
    const [user, setUser] = useState<any>(null);
    const [uploading, setUploading] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const userCookie = Cookies.get('user');
        const tokenCookie = Cookies.get('token');

        if (!tokenCookie || !userCookie) {
            router.push('/');
            return;
        }
        setUser(JSON.parse(userCookie));
        fetchFiles();
    }, []);

    const fetchFiles = async () => {
        try {
            const res = await api.get('/files');
            setFiles(res.data);
        } catch (err) {
            console.error('Failed to fetch files');
        }
    };

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;

        const file = e.target.files[0];
        const formData = new FormData();
        formData.append('file', file);

        setUploading(true);
        try {
            await api.post('/files', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            fetchFiles(); // Refresh list
        } catch (err: any) {
            alert(err.response?.data?.error || 'Yükleme başarısız');
        } finally {
            setUploading(false);
            // Reset input
            e.target.value = '';
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Bu dosyayı silmek istediğinize emin misiniz?')) return;
        try {
            await api.delete(`/files/${id}`);
            setFiles(files.filter(f => f.id !== id));
        } catch (err) {
            alert('Silme işlemi başarısız');
        }
    };

    const handleDownload = (id: string, name: string) => {
        // Direct download link
        // We can't use api.get for download easily with bearer without blob handling
        // Simplest way: window.open with token? backend doesn't support query param token yet.
        // Let's implement fetch blob download
        api.get(`/files/${id}/download`, { responseType: 'blob' })
            .then((response) => {
                const url = window.URL.createObjectURL(new Blob([response.data]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', name);
                document.body.appendChild(link);
                link.click();
                link.remove();
            })
            .catch(() => alert('İndirme başarısız'));
    };

    const handleLogout = () => {
        Cookies.remove('token');
        Cookies.remove('user');
        router.push('/');
    };

    if (!user) return null;

    const totalUsed = files.reduce((acc, f) => acc + Number(f.size), 0);
    const quota = Number(user.quota);
    const percentage = quota > 0 ? (totalUsed / quota) * 100 : 0;

    return (
        <div className="min-h-screen bg-gray-950 text-white font-sans">
            <nav className="bg-gray-900 border-b border-gray-800 p-4">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                        <div className="bg-blue-600 p-2 rounded-lg">
                            <HardDrive size={20} />
                        </div>
                        <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">Home Drive</span>
                    </div>
                    <div className="flex items-center space-x-6">
                        <div className="text-sm text-gray-400 hidden sm:block">
                            {formatBytes(totalUsed)} / {quota > 0 ? formatBytes(quota) : 'Sınırsız'}
                        </div>
                        <button onClick={handleLogout} className="text-gray-400 hover:text-white transition-colors flex items-center space-x-1">
                            <LogOut size={18} />
                            <span>Çıkış</span>
                        </button>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto p-4 sm:p-8">
                {/* Usage Bar */}
                <div className="mb-8 bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-xl relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gray-800">
                        <div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-1000 ease-out"
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                    </div>
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <h2 className="text-lg font-semibold text-white">Depolama Alanım</h2>
                            <p className="text-gray-400 text-sm mt-1">Kullanılan alan: {formatBytes(totalUsed)} ({percentage.toFixed(1)}%)</p>
                        </div>
                        <div>
                            <label className={`cursor-pointer inline-flex items-center justify-center px-5 py-2.5 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-500 transition-all duration-200 shadow-lg shadow-blue-500/20 active:scale-95 ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                {uploading ? <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> : <Upload className="mr-2 h-4 w-4" />}
                                {uploading ? 'Yükleniyor...' : 'Dosya Yükle'}
                                <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
                            </label>
                        </div>
                    </div>
                </div>

                {/* File List */}
                <div className="bg-gray-900 border border-gray-800 rounded-xl shadow-xl overflow-hidden min-h-[400px]">
                    {files.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-[400px] text-gray-500">
                            <FileIcon size={48} className="mb-4 opacity-20" />
                            <p>Henüz hiç dosya yüklemediniz.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-800">
                                <thead className="bg-gray-800/50">
                                    <tr>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Dosya Adı</th>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Boyut</th>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Yükleme Tarihi</th>
                                        <th scope="col" className="px-6 py-4 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">İşlemler</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800 bg-gray-900/50">
                                    {files.map((file) => (
                                        <tr key={file.id} className="hover:bg-gray-800/50 transition-colors group">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-10 w-10 bg-gray-800 rounded-lg flex items-center justify-center text-blue-400">
                                                        <FileIcon size={20} />
                                                    </div>
                                                    <div className="ml-4">
                                                        <div className="text-sm font-medium text-white group-hover:text-blue-400 transition-colors">{file.originalName}</div>
                                                        <div className="text-xs text-gray-500">{file.mimeType}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                                                {formatBytes(Number(file.size))}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                                                {new Date(file.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                <div className="flex items-center justify-end space-x-3">
                                                    <button onClick={() => handleDownload(file.id, file.originalName)} className="text-gray-400 hover:text-blue-400 transition-colors" title="İndir">
                                                        <Download size={18} />
                                                    </button>
                                                    <button onClick={() => handleDelete(file.id)} className="text-gray-400 hover:text-red-400 transition-colors" title="Sil">
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
