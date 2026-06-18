import React, { useState } from 'react';
import { ArrowRight, Loader2, Unlink, AlertTriangle, ExternalLink, Plus, ChevronUp, ChevronDown, Copy, Check } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';

export function PlatformProfilesCard({ 
  activeView, 
  onSelectView 
}: { 
  activeView?: string; 
  onSelectView?: (view: string) => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isExpanded, setIsExpanded] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const { data: profiles, isLoading, error: queryError } = useQuery({
    queryKey: ['platform-profiles'],
    queryFn: async () => {
      const res = await api.get('/platforms/profiles');
      return res.data;
    }
  });

  const connectMutation = useMutation({
    mutationFn: async ({ platform, username }: { platform: string, username: string }) => {
      const res = await api.post(`/platforms/${platform}/connect`, { username });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-profiles'] });
      setModalOpen(false);
      setUsername('');
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to connect. Please check the link or handle.');
    }
  });

  const verifyMutation = useMutation({
    mutationFn: async (platform: string) => {
      const res = await api.post(`/platforms/${platform}/verify`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-profiles'] });
      setVerifyModalOpen(false);
      setError('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Verification failed. Make sure you set the code correctly.');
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

  const handleOpenModal = (platform?: string) => {
    setSelectedPlatform(platform || null);
    setUsername('');
    setError('');
    setModalOpen(true);
  };

  const extractHandle = (input: string) => {
    let handle = input.trim();
    if (handle.endsWith('/')) {
      handle = handle.slice(0, -1);
    }
    if (handle.includes('/')) {
      const parts = handle.split('/');
      handle = parts[parts.length - 1];
    }
    return handle;
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlatform || !username.trim()) return;
    const handle = extractHandle(username);
    connectMutation.mutate({ platform: selectedPlatform, username: handle });
  };

  const platformsConfig = [
    { id: 'leetcode', name: 'LeetCode', color: '#ffa116', icon: 'https://upload.wikimedia.org/wikipedia/commons/1/19/LeetCode_logo_black.png' },
    { id: 'codeforces', name: 'CodeForces', color: '#3b82f6', icon: 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Codeforces_logo.svg' },
    { id: 'codechef', name: 'CodeChef', color: '#8B4513', icon: 'https://cdn.codechef.com/images/cc-logo.svg' }
  ];

  const expectedCode = user?.id ? `MIRAI-${user.id.slice(-6).toUpperCase()}` : '';

  if (isLoading) {
    return <div className="bg-surface rounded-xl overflow-hidden shadow-sm h-48 animate-pulse" />;
  }

  const allConnected = platformsConfig.every(c => profiles?.[c.id]);

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-center cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
          <span className="text-lg font-bold text-on-surface">Problem Solving Stats</span>
          {isExpanded ? <ChevronUp size={20} className="text-on-surface-variant" /> : <ChevronDown size={20} className="text-on-surface-variant" />}
        </div>
        
        {isExpanded && (
          <div className="flex flex-col gap-3">
            {platformsConfig.map(config => {
              const profile = profiles?.[config.id];
              if (!profile) return null; // Only show connected profiles in this list as per Codolio design
              
              return (
                <div 
                  key={config.id} 
                  onClick={() => {
                    if (profile && onSelectView) {
                      onSelectView(config.id);
                    }
                  }}
                  className={`flex items-center justify-between p-3 rounded-xl bg-surface-container-low transition-colors cursor-pointer hover:bg-surface-container ${activeView === config.id ? 'border border-[#ffa116]' : 'border border-transparent'}`}
                >
                  <div className="flex items-center gap-3">
                    <img src={config.icon} alt={config.name} className="w-6 h-6 object-contain" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                    <span className={`text-base font-bold ${config.id === 'leetcode' ? 'text-[#ffa116]' : 'text-on-surface'}`}>{config.name}</span>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {!profile.isVerified && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPlatform(config.id);
                          setVerifyModalOpen(true);
                        }}
                        className="text-[#9ea3b0] hover:text-[#ffb03a] transition-colors"
                        title="Profile not verified. Click to verify."
                      >
                        <AlertTriangle size={20} fill="#9ea3b0" stroke="#fff" />
                      </button>
                    )}
                    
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
                      className="text-[#9ea3b0] hover:text-on-surface transition-colors"
                    >
                      <ExternalLink size={20} />
                    </button>
                  </div>
                </div>
              );
            })}

            {!allConnected && (
              <button 
                onClick={() => handleOpenModal()}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-[#E7A372] text-[#E7A372] hover:bg-[#E7A372]/10 transition-colors font-bold mt-2"
              >
                <Plus size={20} />
                Add Platform
              </button>
            )}
          </div>
        )}
      </div>

      {/* Connect Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-low border border-outline-variant rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-on-surface mb-2">Connect Platform</h3>
            <p className="text-on-surface-variant text-sm mb-6">Select a platform and enter your profile link or handle.</p>
            
            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleConnect} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1.5 uppercase tracking-wider">Platform</label>
                <select
                  value={selectedPlatform || ''}
                  onChange={(e) => setSelectedPlatform(e.target.value)}
                  className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-2.5 text-on-surface outline-none focus:border-[#ffa116] transition-colors appearance-none"
                  required
                >
                  <option value="" disabled>Select a platform</option>
                  {platformsConfig.map(p => (
                    <option key={p.id} value={p.id} disabled={!!profiles?.[p.id]}>{p.name} {profiles?.[p.id] ? '(Connected)' : ''}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface-variant mb-1.5 uppercase tracking-wider">Profile Handle</label>
                <div className="flex w-full bg-surface border border-outline-variant rounded-xl overflow-hidden focus-within:border-[#ffa116] transition-colors">
                  <span className="px-3 py-2.5 text-on-surface-variant bg-surface-container-low border-r border-outline-variant whitespace-nowrap select-none text-sm flex items-center">
                    {selectedPlatform === 'leetcode' ? 'https://leetcode.com/u/' : 
                     selectedPlatform === 'codeforces' ? 'https://codeforces.com/profile/' : 
                     selectedPlatform === 'codechef' ? 'https://www.codechef.com/users/' : 'Select a platform first'}
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={!selectedPlatform}
                    className="flex-1 bg-transparent px-3 py-2.5 text-on-surface outline-none text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="harshtripathi"
                    autoFocus
                  />
                </div>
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
                  disabled={!username.trim() || !selectedPlatform || connectMutation.isPending}
                  className="flex-1 py-2.5 bg-[#ffa116] text-black rounded-xl font-bold text-sm hover:bg-[#ffb03a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {connectMutation.isPending ? <><Loader2 size={16} className="animate-spin" /> Connecting</> : 'Connect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verify Modal */}
      {verifyModalOpen && selectedPlatform && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-low border border-outline-variant rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-on-surface mb-2">Verify {platformsConfig.find(p => p.id === selectedPlatform)?.name} Profile</h3>
            
            <div className="bg-[#ffa116]/10 border border-[#ffa116]/30 p-4 rounded-xl mb-6">
              <p className="text-sm text-on-surface mb-2">
                Go to the following page while logged in to {platformsConfig.find(p => p.id === selectedPlatform)?.name}:
              </p>
              {(() => {
                const profile = profiles?.[selectedPlatform];
                const settingsUrl = selectedPlatform === 'leetcode' ? 'https://leetcode.com/profile/' : 
                                    selectedPlatform === 'codeforces' ? 'https://codeforces.com/settings/social' : 
                                    selectedPlatform === 'codechef' && profile ? `https://www.codechef.com/users/${profile.username}` : '';
                return (
                  <>
                    <a href={settingsUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#ffa116] text-black rounded-xl font-bold text-sm hover:bg-[#ffb03a] transition-colors mb-2 text-center px-4">
                      {selectedPlatform === 'codechef' 
                        ? 'Open CodeChef Profile (Then click Edit)' 
                        : `Open ${platformsConfig.find(p => p.id === selectedPlatform)?.name} Settings`} <ExternalLink size={16} className="shrink-0" />
                    </a>
                    <a href={settingsUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1 text-sm text-[#ffa116] hover:underline mb-4">
                      {settingsUrl} <ExternalLink size={14} />
                    </a>
                  </>
                );
              })()}

              <hr className="border-outline-variant/50 my-4" />

              <p className="text-sm text-on-surface mb-2">
                This is where you can edit your profile details. To verify this account belongs to you, temporarily set your 
                <strong> {selectedPlatform === 'leetcode' ? 'Real Name' : selectedPlatform === 'codeforces' ? 'First Name' : 'Name'} </strong> 
                to:
              </p>
              <div className="bg-surface p-3 rounded-lg flex justify-between items-center border border-outline-variant my-3 group">
                <span className="font-mono text-xl font-bold tracking-wider text-[#ffa116] flex-1 text-center pl-8">
                  {expectedCode}
                </span>
                <button
                  onClick={() => handleCopy(expectedCode)}
                  className="p-2 hover:bg-surface-container-high rounded-md transition-colors text-on-surface-variant hover:text-on-surface flex items-center justify-center shrink-0"
                  title="Copy code"
                >
                  {copied ? <Check size={18} className="text-[#2cbb5d]" /> : <Copy size={18} />}
                </button>
              </div>
              <p className="text-xs text-on-surface-variant">
                After changing it, wait a moment and click Verify below. You can change it back to your real name after verification.
              </p>
            </div>
            
            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs font-medium">
                {error}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setVerifyModalOpen(false);
                  setError('');
                }}
                className="flex-1 py-2.5 bg-surface text-on-surface rounded-xl font-bold text-sm hover:bg-surface-container-high transition-colors"
                disabled={verifyMutation.isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => verifyMutation.mutate(selectedPlatform)}
                disabled={verifyMutation.isPending}
                className="flex-1 py-2.5 bg-[#ffa116] text-black rounded-xl font-bold text-sm hover:bg-[#ffb03a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {verifyMutation.isPending ? <><Loader2 size={16} className="animate-spin" /> Verifying</> : 'Verify Profile'}
              </button>
            </div>
            
            <div className="mt-4 pt-4 border-t border-outline-variant text-center">
              <button 
                onClick={() => {
                  disconnectMutation.mutate(selectedPlatform);
                  setVerifyModalOpen(false);
                }}
                className="text-xs font-medium text-red-400 hover:text-red-300 transition-colors flex items-center justify-center gap-1 mx-auto"
              >
                <Unlink size={12} /> Disconnect Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
