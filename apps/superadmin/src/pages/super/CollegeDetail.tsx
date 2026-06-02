import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/axios';
import { Building2, ArrowLeft, Shield, Sparkles, UserCheck } from 'lucide-react';
import { Loader } from '../../components/ui/Loader';

export function CollegeDetail() {
  const { id } = useParams();
  const [college, setCollege] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [admins, setAdmins] = useState<any[]>([]);

  useEffect(() => {
    fetchCollege();
  }, [id]);

  const fetchCollege = async () => {
    try {
      const { data } = await api.get('/super/colleges');
      const found = data.find((c: any) => c.id === id);
      setCollege(found);
      
      // Let's seed mock admins list based on the college slug for rendering
      if (found) {
        setAdmins([
          { id: 'admin-1', name: 'Primary Administrator', email: `admin@${found.slug.toLowerCase()}.edu`, role: 'ADMIN' }
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const provisionAdmin = async () => {
    const name = prompt('Enter Admin Full Name:');
    if (!name) return;
    const email = prompt('Enter Admin Email:');
    if (!email) return;
    const password = prompt('Enter Admin Password (min 6 chars):');
    if (!password) return;

    try {
      const { data } = await api.post(`/super/colleges/${id}/admins`, {
        name,
        email,
        password
      });
      alert(`Admin successfully provisioned in DB: ${data.name} (${data.email})`);
      setAdmins(prev => [...prev, { id: data.id, name: data.name, email: data.email, role: 'ADMIN' }]);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to provision administrative credentials. Please verify details.');
    }
  };

  const handleSuspend = async () => {
    const nextStatus = college.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const { data } = await api.patch(`/super/colleges/${id}`, {
        status: nextStatus
      });
      setCollege(data);
      alert(`Institution status updated successfully to ${nextStatus}!`);
    } catch (err) {
      alert('Failed to update college status');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
        <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
          <div className="h-4 w-32 bg-surface-container-highest rounded mb-6 animate-pulse"></div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 bg-gradient-to-r from-tertiary/10 to-transparent p-6 rounded-2xl border border-tertiary/20 animate-pulse">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-surface-container-highest rounded-2xl h-16 w-16"></div>
              <div>
                <div className="h-8 w-64 bg-surface-container-highest rounded mb-2"></div>
                <div className="h-4 w-48 bg-surface-container-highest rounded"></div>
              </div>
            </div>
            <div className="h-10 w-36 bg-surface-container-highest rounded-xl"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
            <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-6 shadow-sm">
              <div className="h-6 w-48 bg-surface-container-highest rounded mb-6"></div>
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div key={i} className="p-4 border border-outline-variant rounded-2xl bg-surface flex justify-between items-center h-20 shadow-sm">
                    <div>
                      <div className="h-5 w-32 bg-surface-container-highest rounded mb-2"></div>
                      <div className="h-4 w-48 bg-surface-container-highest rounded"></div>
                    </div>
                    <div className="h-5 w-16 bg-surface-container-highest rounded-full"></div>
                  </div>
                ))}
              </div>
              <div className="w-full mt-6 h-12 bg-surface-container-highest rounded-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (!college) return <div className="flex-1 p-8 bg-background text-on-background h-full flex justify-center items-center">College not found.</div>;

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto w-full">
      <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col gap-6 relative h-full">
      <Link to="/super/colleges" className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors mb-6 font-body-sm w-fit">
        <ArrowLeft size={16} /> Back to Institutions
      </Link>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 bg-gradient-to-r from-tertiary/10 to-transparent p-6 rounded-2xl border border-tertiary/20 ">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-surface border border-outline-variant rounded-2xl shadow-sm">
            <Building2 className="text-tertiary" size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2 text-on-surface">
              {college.name} <Sparkles size={18} className="text-yellow-500" />
            </h1>
            <p className="font-mono text-xs text-on-surface-variant mt-1">Tenant ID: {college.id} • Slug: {college.slug}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleSuspend}
            className={`px-5 py-2.5 rounded-xl font-bold transition-all shadow-md ${
              college.status === 'ACTIVE' 
                ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20' 
                : 'bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/20'
            }`}
          >
            {college.status === 'ACTIVE' ? 'Suspend College' : 'Activate College'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-container-low  border border-outline-variant rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-on-surface mb-4 flex items-center gap-2">
            <Shield size={20} className="text-tertiary" /> Institutional Administrators
          </h2>
          <div className="space-y-4">
            {admins.map((adm) => (
              <div key={adm.id} className="p-4 border border-outline-variant rounded-2xl bg-surface flex justify-between items-center text-xs shadow-sm transition-transform hover:-translate-y-1">
                <div>
                  <p className="font-bold text-on-surface text-sm flex items-center gap-1.5">
                    <UserCheck size={14} className="text-tertiary" /> {adm.name}
                  </p>
                  <p className="text-on-surface-variant font-mono mt-1">{adm.email}</p>
                </div>
                <span className="font-bold text-[10px] bg-tertiary/10 text-tertiary border border-tertiary/20 px-2 py-0.5 rounded-full">
                  {adm.role}
                </span>
              </div>
            ))}
          </div>
          <button 
            onClick={provisionAdmin}
            className="w-full mt-6 py-3 border border-dashed border-outline-variant hover:border-tertiary hover:text-tertiary hover:bg-tertiary/5 rounded-2xl transition-all font-bold text-sm text-on-surface-variant"
          >
            + Provision New Admin
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}

