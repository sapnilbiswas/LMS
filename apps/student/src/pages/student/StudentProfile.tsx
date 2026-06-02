import { useState, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api/axios';
import { User, Mail, Camera, Edit2, Save, X, BookOpen, Loader2 } from 'lucide-react';

export function StudentProfile() {
  const { user, setUser } = useAuth();
  
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getDicebearAvatar = (name: string) => {
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`;
  };

  const currentAvatar = user?.avatarUrl || getDicebearAvatar(user?.name || 'Student');

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { data } = await api.put('/auth/me', {
        bio,
        avatarUrl: avatarUrl.trim() === '' ? undefined : avatarUrl
      });
      setUser(data.user);
      setIsEditing(false);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setBio(user?.bio || '');
    setAvatarUrl(user?.avatarUrl || '');
    setIsEditing(false);
  };

  const handleAvatarClick = () => {
    if (isEditing && !isUploadingAvatar) {
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const { data } = await api.post('/auth/upload-avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUser(data.user);
      setAvatarUrl(data.user.avatarUrl || '');
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to upload image');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-background text-on-background">
      <div className="max-w-3xl mx-auto space-y-8 pb-12">
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">My Profile</h1>
            <p className="text-on-surface-variant mt-1">Manage your personal information and bio</p>
          </div>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-on-primary px-4 py-2 rounded-xl font-bold transition-all"
            >
              <Edit2 size={18} />
              Edit Profile
            </button>
          )}
        </div>

        <div className="bg-surface border border-outline-variant rounded-3xl overflow-hidden shadow-2xl relative">
          <div className="h-32 bg-gradient-to-r from-surface-container-highest to-tertiary/40"></div>
          
          <div className="px-8 pb-8 relative">
            <div className="flex justify-between items-end -mt-16 mb-6">
              <div 
                className={`relative group ${isEditing ? 'cursor-pointer' : ''}`} 
                onClick={handleAvatarClick}
              >
                <img 
                  src={isEditing && avatarUrl ? avatarUrl : currentAvatar} 
                  alt="Profile Avatar" 
                  className="w-32 h-32 rounded-full border-4 border-outline bg-surface-container-high object-cover"
                  referrerPolicy="no-referrer"
                />
                {isEditing && (
                  <div className={`absolute inset-0 flex items-center justify-center bg-black/50 rounded-full border-4 border-outline transition-opacity ${isUploadingAvatar ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                    {isUploadingAvatar ? <Loader2 className="text-on-background animate-spin" size={24} /> : <Camera className="text-on-background" size={24} />}
                  </div>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  accept="image/*" 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <label className="text-xs font-bold text-outline uppercase tracking-wider mb-2 flex items-center gap-2">
                    <User size={14} /> Full Name
                  </label>
                  <div className="text-lg font-bold text-on-background bg-surface-container-high p-3 rounded-xl border border-outline-variant">
                    {user?.name}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-outline uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Mail size={14} /> Email Address
                  </label>
                  <div className="text-lg font-bold text-on-background bg-surface-container-high p-3 rounded-xl border border-outline-variant">
                    {user?.email}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {isEditing && (
                  <div>
                    <label className="text-xs font-bold text-primary-container uppercase tracking-wider mb-2 flex items-center gap-2">
                      <Camera size={14} /> Profile Picture
                    </label>
                    <div className="text-sm text-on-surface-variant bg-surface-container-high p-4 rounded-xl border border-outline-variant">
                      Click on your avatar above to upload a new profile picture directly.
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-outline uppercase tracking-wider mb-2 flex items-center gap-2">
                    <BookOpen size={14} /> About Me (Bio)
                  </label>
                  {isEditing ? (
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Write a little bit about yourself, your favorite programming languages, or your goals!"
                      rows={5}
                      className="w-full bg-surface-container-high border border-outline-variant focus:border-primary-container focus:ring-1 focus:ring-primary-container rounded-xl p-3 text-on-background transition-all resize-none outline-none"
                    />
                  ) : (
                    <div className="text-on-surface-variant bg-surface-container-high p-4 rounded-xl border border-outline-variant min-h-[120px] whitespace-pre-wrap">
                      {user?.bio || <span className="text-outline italic">No bio provided yet. Click 'Edit Profile' to add one!</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="mt-8 pt-6 border-t border-outline-variant flex justify-end gap-3">
                <button
                  onClick={handleCancel}
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl font-bold text-on-surface-variant hover:text-on-background hover:bg-surface-container-high transition-all flex items-center gap-2"
                >
                  <X size={18} /> Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl font-bold bg-primary hover:bg-primary-hover text-on-primary transition-all flex items-center gap-2"
                >
                  <Save size={18} /> {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
            
          </div>
        </div>

      </div>
    </div>
  );
}
