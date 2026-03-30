"use client";
import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  User as UserIcon, Mail, Shield, 
  Calendar, LogOut, ArrowLeft, Wallet, 
  Settings, Camera, CheckCircle2, Loader2, Phone, Edit2, Save, X, ArrowLeftRight
} from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ username: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [showConfirmSwitch, setShowConfirmSwitch] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('wastebid_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setUser(parsed);
      fetchWallet(parsed.id);
    }
  }, []);

  const fetchWallet = async (uid: any) => {
    const { data } = await supabase.from('wallets').select('*').eq('user_id', uid).single();
    setWallet(data);
  };

  const handleLogout = () => {
    if (confirm("คุณต้องการออกจากระบบใช่หรือไม่?")) {
      localStorage.removeItem('wastebid_user');
      window.location.href = '/';
    }
  };

  const handleEditClick = () => {
    setEditForm({ username: user.username || '', phone: user.phone || '' });
    setIsEditing(true);
  };

  const handleConfirmSwitchRole = async () => {
    setShowConfirmSwitch(false);
    setSwitchingRole(true);

    const newRole = user.role === 'owner' ? 'bidder' : 'owner';
    const roleName = newRole === 'owner' ? 'Sell Materials' : 'Bid & Buy';
    
    try {
      const { error } = await supabase
        .from('users')
        .update({ role: newRole })
        .eq('id', user.id);

      if (error) throw error;

      const updatedUser = { ...user, role: newRole };
      setUser(updatedUser);
      localStorage.setItem('wastebid_user', JSON.stringify(updatedUser));
      window.dispatchEvent(new Event('userUpdated'));

      // บังคับรีเฟรชหน้าเพื่อให้ Navbar ล่าสุดดึงข้อมูลใหม่
      window.location.reload(); 
    } catch (err: any) {
      alert("Error: " + err.message);
      setSwitchingRole(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ username: editForm.username, phone: editForm.phone })
        .eq('id', user.id);

      if (error) throw error;

      const updatedUser = { ...user, username: editForm.username, phone: editForm.phone };
      setUser(updatedUser);
      localStorage.setItem('wastebid_user', JSON.stringify(updatedUser));
      window.dispatchEvent(new Event('userUpdated'));
      
      setIsEditing(false);
      alert('บันทึกการแก้ไขสำเร็จ!');
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // 🔥 ฟังก์ชันอัปโหลดรูปโปรไฟล์
  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('กรุณาเลือกรูปภาพ');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      // 1. อัปโหลดรูปขึ้น Supabase Storage (Bucket ชื่อ avatars)
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // 2. ดึง Public URL ของรูปที่เพิ่งอัปโหลด
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // 3. อัปเดตข้อมูลในตาราง users
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      // 4. อัปเดต State และ LocalStorage
      const updatedUser = { ...user, avatar_url: publicUrl };
      setUser(updatedUser);
      localStorage.setItem('wastebid_user', JSON.stringify(updatedUser));

      // 5. ส่งสัญญาณไปบอก Navbar ให้เปลี่ยนรูปตามทันที
      window.dispatchEvent(new Event('userUpdated'));

      alert('อัปเดตรูปโปรไฟล์สำเร็จ!');
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="bg-[#FAFAFA] dark:bg-slate-950 min-h-screen font-sans pb-20 pt-32 selection:bg-emerald-200 dark:selection:bg-emerald-900/50 transition-colors duration-500">
      <main className="max-w-3xl mx-auto px-6">
        
        <div className="flex items-center gap-4 mb-10">
          <Link href="/dashboard" className="p-3 bg-white dark:bg-slate-900 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-all">
             <ArrowLeft size={20} />
          </Link>
          <div>
             <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Account Settings</p>
             <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">My Profile.</h1>
          </div>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-[0_4px_20px_rgb(0,0,0,0.02)] dark:shadow-none overflow-hidden mb-8 relative"
        >
          <div className="h-40 bg-slate-50 dark:bg-slate-800/50 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 dark:bg-emerald-500/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
            <div className="absolute inset-0 opacity-[0.03] dark:opacity-10" style={{ backgroundImage: 'radial-gradient(circle, #000 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
          </div>

          <div className="px-8 md:px-12 pb-12 relative">
            {/* Avatar Section */}
            <div className="relative -mt-20 mb-6 inline-block">
              <div className="w-36 h-36 rounded-[32px] bg-slate-100 dark:bg-slate-800 border-8 border-white dark:border-slate-900 shadow-lg overflow-hidden flex items-center justify-center relative">
                {uploading ? (
                   <Loader2 className="animate-spin text-emerald-500" size={32} />
                ) : user.avatar_url ? (
                  <img src={user.avatar_url} className="w-full h-full object-cover" />
                ) : (
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-full h-full object-cover bg-slate-50 dark:bg-slate-800" />
                )}
              </div>
              
              {/* ซ่อน Input ไฟล์ไว้ */}
              <input 
                type="file" 
                accept="image/*" 
                ref={fileInputRef} 
                onChange={uploadAvatar} 
                className="hidden" 
              />
              
              <button 
                onClick={() => fileInputRef.current?.click()} 
                disabled={uploading}
                className="absolute bottom-2 right-2 p-3 bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-900 rounded-2xl shadow-md border-4 border-white dark:border-slate-900 hover:bg-emerald-600 dark:hover:bg-emerald-400 transition-colors disabled:opacity-50"
              >
                <Camera size={16} />
              </button>
            </div>

            {/* Rest of Profile Content */}
            <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">{user.username}</h2>
                  <CheckCircle2 size={24} className="text-blue-500 fill-blue-50 dark:fill-slate-900" />
                  {!isEditing && (
                    <button onClick={handleEditClick} className="ml-1 p-2 bg-slate-100/80 dark:bg-slate-800 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors shadow-sm" title="Edit Profile">
                      <Edit2 size={16} />
                    </button>
                  )}
                </div>
                <div className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-1.5 rounded-full">
                  <Shield size={14} className="text-emerald-600 dark:text-emerald-400" />
                  <p className="text-emerald-700 dark:text-emerald-400 font-bold uppercase tracking-widest text-[10px]">
                    {user.role} Member
                  </p>
                </div>
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 flex items-center gap-4 min-w-[200px]">
                <div className="w-12 h-12 bg-white dark:bg-slate-900 rounded-xl shadow-sm flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <Wallet size={20} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Balance</p>
                  <p className="text-xl font-black text-slate-900 dark:text-white tabular-nums">฿{wallet?.balance?.toLocaleString() || '0'}</p>
                </div>
              </div>
            </div>

            {isEditing ? (
              <div className="bg-slate-50 dark:bg-slate-800/30 p-6 md:p-8 rounded-[32px] border border-slate-200 dark:border-slate-800 mb-8 w-full max-w-xl">
                 <div className="flex justify-between items-center mb-6">
                   <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2"><Edit2 size={18} className="text-emerald-500" /> แก้ไขข้อมูลส่วนตัว</h3>
                   <button onClick={() => setIsEditing(false)} className="text-slate-400 hover:text-rose-500 p-2 bg-white dark:bg-slate-900 rounded-full shadow-sm border border-slate-100 dark:border-slate-800 transition-all"><X size={16}/></button>
                 </div>
                 
                 <div className="space-y-5">
                   <div>
                     <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2 px-1">Full Name</label>
                     <input type="text" value={editForm.username} onChange={e => setEditForm({...editForm, username: e.target.value})} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-3.5 outline-none focus:border-emerald-500 focus:ring-4 ring-emerald-50 dark:ring-emerald-900/30 font-bold text-slate-900 dark:text-white transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600" placeholder="ชื่อ-นามสกุล" />
                   </div>

                   <div>
                     <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2 px-1">Phone Number</label>
                     <input type="text" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-3.5 outline-none focus:border-emerald-500 focus:ring-4 ring-emerald-50 dark:ring-emerald-900/30 font-bold text-slate-900 dark:text-white transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600" placeholder="เบอร์โทรศัพท์" />
                   </div>

                   <button onClick={handleSaveProfile} disabled={saving} className="w-full mt-2 bg-slate-900 dark:bg-emerald-600 text-white dark:text-slate-900 font-bold py-4 rounded-2xl hover:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xl shadow-slate-900/10 dark:shadow-none active:scale-[0.98] transition-all flex items-center justify-center gap-2">
                     {saving ? <Loader2 size={18} className="animate-spin"/> : <Save size={18}/>} Save Changes
                   </button>
                 </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InfoItem icon={<UserIcon className="text-slate-400" />} label="Full Name" value={user.username || '-'} />
                <InfoItem icon={<Phone className="text-slate-400" />} label="Phone Number" value={user.phone || '-'} />
                <InfoItem icon={<Mail className="text-slate-400" />} label="Email Address" value={user.email || '-'} />
                <InfoItem icon={<Settings className="text-slate-400" />} label="Account Type" value={user.role === 'owner' ? 'Seller Account' : 'Bidder Account'} />
                <div className="md:col-span-2">
                   <InfoItem icon={<Calendar className="text-slate-400" />} label="Joined Date" value={new Date(user.created_at || Date.now()).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' })} />
                </div>
              </div>
            )}

            <div className="h-px bg-slate-100 dark:bg-slate-800 my-10" />

            <div className="flex flex-col gap-4">
              <button 
                onClick={() => setShowConfirmSwitch(true)}
                disabled={switchingRole}
                className="w-full py-5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors shadow-sm disabled:opacity-50"
              >
                {switchingRole ? <Loader2 size={18} className="animate-spin" /> : <ArrowLeftRight size={18} />}
                Switch to {user.role === 'owner' ? 'Bid & Buy' : 'Sell Materials'} Mode
              </button>

              <button 
                onClick={handleLogout}
                className="w-full py-5 bg-white dark:bg-slate-900 border border-rose-100 dark:border-rose-900/50 text-rose-500 rounded-2xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 transition-colors shadow-sm"
              >
                <LogOut size={18} />
                Sign Out Securely
              </button>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Confirmation Modal สำหรับสลับโหมด */}
      {showConfirmSwitch && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }} 
            animate={{ opacity: 1, scale: 1, y: 0 }} 
            className="bg-white dark:bg-slate-900 rounded-[32px] p-8 max-w-sm w-full shadow-2xl relative overflow-hidden border dark:border-slate-800"
          >
            <div className="w-16 h-16 bg-blue-100/50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-6 text-blue-600 dark:text-blue-400">
              <ArrowLeftRight size={32} />
            </div>
            <h3 className="text-xl font-black text-center text-slate-900 mb-2">
              ยืนยันการสลับโหมด
            </h3>
            <p className="text-sm text-center text-slate-500 mb-8 leading-relaxed">
              คุณต้องการสลับโหมดบัญชีเป็น<br/>
              <span className="font-bold text-emerald-600 text-base mt-2 block">
                {user.role === 'owner' ? 'Bid & Buy' : 'Sell Materials'}
              </span>
            </p>
            <div className="flex gap-3">
              <button 
                type="button"
                onClick={() => setShowConfirmSwitch(false)}
                className="flex-1 py-3.5 rounded-2xl font-bold text-sm text-slate-500 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] transition-all"
              >
                ยกเลิก
              </button>
              <button 
                type="button"
                onClick={handleConfirmSwitchRole}
                className="flex-1 py-3.5 rounded-2xl font-bold text-sm text-white bg-slate-950 hover:bg-emerald-600 active:scale-[0.98] transition-all shadow-lg shadow-slate-900/10"
              >
                ยืนยันสลับโหมด
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}

function InfoItem({ icon, label, value }: any) {
  return (
    <div className="flex items-center gap-4 p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-[0_2px_10px_rgb(0,0,0,0.01)] dark:shadow-none">
      <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl">{icon}</div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
        <p className="font-bold text-slate-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}