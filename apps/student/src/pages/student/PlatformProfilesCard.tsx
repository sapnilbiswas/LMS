import React, { useState } from 'react';
import { ArrowRight, Loader2, Link as LinkIcon, RefreshCw, Unlink } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/axios';
import { Link } from 'react-router-dom';

export function PlatformProfilesCard({ 
  activeView, 
  onSelectView 
}: { 
  activeView?: string; 
  onSelectView?: (view: string) => void;
}) {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  const { data: profiles, isLoading, error: queryError } = useQuery({
    queryKey: ['platform-profiles', 'v2'],
    queryFn: async () => {
      const res = await api.get('/platforms/profiles');
      return res.data;
    }
  });

  if (queryError) {
    console.error("Query Error:", queryError);
  }

  const connectMutation = useMutation({
    mutationFn: async ({ platform, username }: { platform: string, username: string }) => {
      const res = await api.post(`/platforms/${platform}/connect`, { username });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-profiles', 'v2'] });
      setModalOpen(false);
      setUsername('');
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to connect. Please check the username.');
    }
  });

  const disconnectMutation = useMutation({
    mutationFn: async (platform: string) => {
      const res = await api.delete(`/platforms/${platform}/disconnect`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-profiles', 'v2'] });
    }
  });

  const handleOpenModal = (platform: string) => {
    setSelectedPlatform(platform);
    setUsername('');
    setError('');
    setModalOpen(true);
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlatform || !username.trim()) return;
    connectMutation.mutate({ platform: selectedPlatform, username: username.trim() });
  };

  const platformsConfig = [
    { id: 'leetcode', name: 'LeetCode', color: '#ffa116', letter: 'L' },
    { id: 'codeforces', name: 'Codeforces', color: '#3b82f6', letter: 'C' },
    { id: 'codechef', name: 'CodeChef', color: '#8B4513', letter: 'C' }
  ];

  console.log("RENDER PROFILES DATA:", profiles);

  if (isLoading) {
    return <div className="bg-surface rounded-xl overflow-hidden shadow-sm h-48 animate-pulse" />;
  }

  return (
    <>
      <div className="bg-surface rounded-xl overflow-hidden shadow-sm">
        <div className="bg-surface-container-high/30 px-4 py-3 flex justify-between items-center cursor-pointer hover:bg-surface-container-high/50 transition-colors">
          <span className="text-sm font-bold text-on-surface">Platform Profiles</span>
          <ArrowRight size={16} className="text-on-surface-variant transform rotate-90" />
        </div>
        <div className="p-4 flex flex-col gap-4">
          {platformsConfig.map(config => {
            const profile = profiles?.[config.id];
            
            return (
              <div 
                key={config.id} 
                onClick={() => {
                  if (profile && onSelectView) {
                    onSelectView(config.id);
                  }
                }}
                className={`flex items-center justify-between group p-2 rounded-lg transition-colors ${profile ? 'cursor-pointer hover:bg-surface-container-high/50' : ''} ${activeView === config.id ? 'bg-surface-container-high/70 border border-[#4a4a4a]' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div 
                    className="w-6 h-6 rounded flex items-center justify-center font-bold text-xs"
                    style={{ backgroundColor: `${config.color}33`, color: config.color }}
                  >
                    {config.letter}
                  </div>
                  <div className="flex flex-col flex-1">
                    <span className="text-sm font-semibold text-on-surface">{config.name}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  {!profile ? (
                    <button 
                      onClick={() => handleOpenModal(config.id)}
                      className="text-xs font-bold transition-colors cursor-pointer text-on-surface-variant hover:text-on-surface"
                    >
                      Connect
                    </button>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          disconnectMutation.mutate(config.id);
                        }}
                        title="Disconnect"
                        className="text-on-surface-variant hover:text-[#ef4743] transition-colors"
                      >
                        <Unlink size={16} />
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          let url = '';
                          if (config.id === 'leetcode') {
                            url = `https://leetcode.com/u/${profile.username}/`;
                          } else if (config.id === 'codeforces') {
                            url = `https://codeforces.com/profile/${profile.username}`;
                          } else if (config.id === 'codechef') {
                            url = `https://www.codechef.com/users/${profile.username}`;
                          }
                          if (url) {
                            window.open(url, '_blank', 'noopener,noreferrer');
                          }
                        }}
                        title={`View on ${config.name}`}
                        className="text-on-surface-variant hover:text-on-surface transition-colors"
                      >
                        <ArrowRight size={16} className="-rotate-45 transform" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {modalOpen && selectedPlatform && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-low border border-outline-variant rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-on-surface mb-2">Connect {platformsConfig.find(p => p.id === selectedPlatform)?.name}</h3>
            <p className="text-on-surface-variant text-sm mb-6">Enter your username to fetch your profile statistics.</p>
            
            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleConnect} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1.5 uppercase tracking-wider">Username / Handle</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-2.5 text-on-surface outline-none focus:border-[#ffa116] transition-colors"
                  placeholder={`Enter ${selectedPlatform} handle`}
                  autoFocus
                />
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-2.5 bg-surface text-on-surface rounded-xl font-bold text-sm hover:bg-surface-container-high transition-colors"
                  disabled={connectMutation.isPending}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!username.trim() || connectMutation.isPending}
                  className="flex-1 py-2.5 bg-[#ffa116] text-black rounded-xl font-bold text-sm hover:bg-[#ffb03a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {connectMutation.isPending ? <><Loader2 size={16} className="animate-spin" /> Connecting</> : 'Connect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
