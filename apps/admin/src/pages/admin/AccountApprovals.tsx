import { useState, useEffect } from 'react';
import { api } from '../../api/axios';
import { Check, X, Loader2, UserX } from 'lucide-react';

export function AccountApprovals() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/admin/users/pending');
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleApprove = async (userId: string) => {
    if (!confirm('Are you sure you want to approve this student?')) return;
    try {
      await api.post(`/admin/users/${userId}/approve`);
      setUsers(users.filter(u => u.id !== userId));
    } catch (err) {
      alert('Failed to approve');
    }
  };

  const handleReject = async (userId: string) => {
    if (!confirm('Are you sure you want to reject this student?')) return;
    try {
      await api.post(`/admin/users/${userId}/reject`);
      setUsers(users.filter(u => u.id !== userId));
    } catch (err) {
      alert('Failed to reject');
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-indigo-500" size={32} /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-[#f0f0f0] tracking-tight">Account Approvals</h1>
      <p className="text-[#8a8a8a] text-sm">Review students who have registered for your college and are pending approval.</p>

      {users.length === 0 ? (
        <div className="bg-[#1f1f1f] rounded-xl border border-[#3e3e3e]/50 p-12 flex flex-col items-center justify-center text-center shadow-lg">
          <div className="bg-[#2a2a2a] p-4 rounded-full mb-4 shadow-inner">
            <UserX size={32} className="text-[#8a8a8a]" />
          </div>
          <h3 className="text-lg font-bold text-[#f0f0f0]">No pending approvals</h3>
          <p className="text-[#8a8a8a] text-sm mt-1 max-w-sm">All student accounts have been reviewed. Check back later when new students register.</p>
        </div>
      ) : (
        <div className="bg-[#1f1f1f] rounded-xl border border-[#3e3e3e]/50 overflow-hidden shadow-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#2a2a2a] border-b border-[#3e3e3e]/50 text-[#8a8a8a] text-xs font-semibold tracking-wider uppercase">
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Registered On</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, idx) => (
                <tr key={user.id} className={`hover:bg-[#2a2a2a]/50 transition-colors ${idx !== users.length - 1 ? 'border-b border-[#3e3e3e]/50' : ''}`}>
                  <td className="p-4">
                    <div className="font-semibold text-[#f0f0f0] text-sm">{user.name}</div>
                  </td>
                  <td className="p-4 text-[#8a8a8a] text-sm">{user.email}</td>
                  <td className="p-4 text-[#8a8a8a] text-sm">{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td className="p-4 flex gap-2 justify-end">
                    <button
                      onClick={() => handleApprove(user.id)}
                      className="p-2 bg-[#00441b]/50 text-[#2cbb5d] rounded-lg hover:bg-[#006d2c] transition-colors border border-[#2cbb5d]/20"
                      title="Approve"
                    >
                      <Check size={18} />
                    </button>
                    <button
                      onClick={() => handleReject(user.id)}
                      className="p-2 bg-red-900/20 text-red-400 rounded-lg hover:bg-red-900/40 transition-colors border border-red-500/20"
                      title="Reject"
                    >
                      <X size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
