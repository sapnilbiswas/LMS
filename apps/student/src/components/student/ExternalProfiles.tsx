import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Loader2, RefreshCw, Unlink, Link2, ExternalLink } from 'lucide-react';

interface ExternalProfile {
  id: string;
  platform: 'LEETCODE' | 'CODEFORCES';
  username: string;
  rating?: number;
  problemsSolved?: number;
  syncedAt?: string;
}

export function ExternalProfiles() {
  const [profiles, setProfiles] = useState<ExternalProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [newPlatform, setNewPlatform] = useState<'LEETCODE' | 'CODEFORCES'>('LEETCODE');
  const [newUsername, setNewUsername] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const { data } = await api.get('/external-profiles');
      if (data.success) {
        setProfiles(data.profiles);
      }
    } catch (error) {
      console.error('Failed to fetch external profiles', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnect = async () => {
    if (!newUsername.trim()) return;
    setIsConnecting(true);
    try {
      await api.post('/external-profiles/connect', { platform: newPlatform, username: newUsername });
      setNewUsername('');
      await fetchProfiles();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to connect profile');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async (platform: string) => {
    if (!window.confirm(`Are you sure you want to disconnect your ${platform} profile?`)) return;
    try {
      await api.delete(`/external-profiles/${platform}`);
      setProfiles(profiles.filter(p => p.platform !== platform));
    } catch (error: any) {
      alert('Failed to disconnect profile');
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await api.post('/external-profiles/sync');
      await fetchProfiles();
    } catch (error: any) {
      alert('Failed to sync profiles');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="bg-surface border border-outline-variant rounded-3xl p-8 mt-8 shadow-2xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">External Profiles</h2>
          <p className="text-on-surface-variant text-sm mt-1">Connect your LeetCode and Codeforces accounts to sync your rating to the leaderboards.</p>
        </div>
        <button
          onClick={handleSync}
          disabled={isSyncing || profiles.length === 0}
          className="flex items-center gap-2 bg-secondary text-on-secondary px-4 py-2 rounded-xl font-bold transition-all disabled:opacity-50"
        >
          {isSyncing ? <Loader2 className="animate-spin" size={18} /> : <RefreshCw size={18} />}
          Sync Now
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        <div className="space-y-6">
          {profiles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profiles.map(p => (
                <div key={p.id} className="bg-surface-container-high border border-outline-variant rounded-xl p-5 flex flex-col relative">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-1 text-xs font-bold rounded-lg ${p.platform === 'LEETCODE' ? 'bg-orange-500/20 text-orange-500' : 'bg-blue-500/20 text-blue-500'}`}>
                        {p.platform}
                      </span>
                      <a href={p.platform === 'LEETCODE' ? `https://leetcode.com/${p.username}` : `https://codeforces.com/profile/${p.username}`} target="_blank" rel="noreferrer" className="text-lg font-bold hover:underline flex items-center gap-1">
                        {p.username} <ExternalLink size={14} />
                      </a>
                    </div>
                    <button onClick={() => handleDisconnect(p.platform)} className="text-error hover:bg-error/10 p-2 rounded-lg transition-colors" title="Disconnect">
                      <Unlink size={18} />
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mt-auto">
                    <div>
                      <div className="text-xs text-outline font-bold uppercase">Rating</div>
                      <div className="text-xl font-extrabold text-primary-container">{p.rating || 'N/A'}</div>
                    </div>
                    {p.problemsSolved !== undefined && (
                      <div>
                        <div className="text-xs text-outline font-bold uppercase">Solved</div>
                        <div className="text-xl font-extrabold text-on-background">{p.problemsSolved}</div>
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-outline mt-4">
                    Last synced: {p.syncedAt ? new Date(p.syncedAt).toLocaleString() : 'Never'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center p-8 border border-dashed border-outline-variant rounded-xl text-on-surface-variant">
              No external profiles connected yet.
            </div>
          )}

          <div className="bg-surface-container-high border border-outline-variant rounded-xl p-5 mt-6">
            <h3 className="font-bold mb-4 flex items-center gap-2"><Link2 size={18} /> Connect New Profile</h3>
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <label className="text-xs font-bold text-outline uppercase tracking-wider mb-2 block">Platform</label>
                <select 
                  value={newPlatform} 
                  onChange={(e) => setNewPlatform(e.target.value as any)}
                  className="w-full bg-surface border border-outline-variant rounded-xl p-3 text-on-background outline-none"
                >
                  <option value="LEETCODE">LeetCode</option>
                  <option value="CODEFORCES">Codeforces</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="text-xs font-bold text-outline uppercase tracking-wider mb-2 block">Username / Handle</label>
                <input 
                  type="text" 
                  value={newUsername} 
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="e.g. tourist"
                  className="w-full bg-surface border border-outline-variant rounded-xl p-3 text-on-background outline-none"
                />
              </div>
              <button
                onClick={handleConnect}
                disabled={isConnecting || !newUsername.trim()}
                className="bg-primary hover:bg-primary-hover text-on-primary px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center gap-2 h-[50px]"
              >
                {isConnecting ? <Loader2 className="animate-spin" size={18} /> : 'Connect'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
