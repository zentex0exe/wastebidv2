"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { User, Mail, Lock, Phone, ArrowRight, Loader2, CheckCircle2, Box } from 'lucide-react';
import { motion, Variants } from 'framer-motion';
import Link from 'next/link';
import Notification, { NotificationType } from '../../components/ui/Notification';

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [noti, setNoti] = useState({ show: false, type: 'success' as NotificationType, title: '', msg: '' });
  const [showConfirm, setShowConfirm] = useState(false);

  const [formData, setFormData] = useState({
    name: '', email: '', password: '', confirmPassword: '', phone: '', role: ''
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || isSuccess) return;

    const form = e.currentTarget;
    const pwInput = form.elements.namedItem('password') as HTMLInputElement;
    const confirmPwInput = form.elements.namedItem('confirmPassword') as HTMLInputElement;

    if (pwInput) pwInput.setCustomValidity("");
    if (confirmPwInput) confirmPwInput.setCustomValidity("");

    if (formData.password.length < 6) {
      if (pwInput) {
        pwInput.setCustomValidity("รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร");
        pwInput.reportValidity();
      }
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      if (confirmPwInput) {
        confirmPwInput.setCustomValidity("รหัสผ่านไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง");
        confirmPwInput.reportValidity();
      }
      return;
    }

    setShowConfirm(true);
  };

  const handleConfirmSubmit = async () => {
    setShowConfirm(false);
    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email, password: formData.password, options: { data: { username: formData.name } }
      });

      if (authError) {
        if (authError.message.includes('already registered') || authError.status === 400) throw new Error("อีเมลนี้ถูกใช้งานแล้ว");
        throw authError;
      }

      if (authData.user) {
        const { data: newUser, error: insertError } = await supabase.from('users').insert([{
          username: formData.name, email: formData.email.toLowerCase(), password_hash: 'managed_by_supabase_auth',
          phone: formData.phone, role: formData.role
        }]).select('id').single();
        if (insertError) throw insertError;

        if (newUser?.id) {
          // Explicitly create wallet in case DB trigger is missing
          await supabase.from('wallets').insert([{ user_id: newUser.id, balance: 0, held_balance: 0 }]).select().single();
        }
      }

      setIsSuccess(true);
      setNoti({ show: true, type: 'success', title: 'สำเร็จ', msg: 'สมัครสมาชิกเรียบร้อย' });
      setTimeout(() => router.push('/auth/login'), 2000);

    } catch (err: any) {
      setNoti({ show: true, type: 'error', title: 'ผิดพลาด', msg: err.message });
      setLoading(false);
    }
  };

  const fadeUp: Variants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100, damping: 15 } }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-slate-950 flex items-center justify-center px-6 py-20 font-sans relative overflow-hidden selection:bg-emerald-200 dark:selection:bg-emerald-900/50 transition-colors duration-500">

      {/* Premium Background Glow */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-300/20 dark:bg-emerald-900/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-teal-300/20 dark:bg-teal-900/20 blur-[120px] pointer-events-none" />

      {(loading || isSuccess) && <div className="fixed inset-0 z-[100] cursor-wait" />}

      <motion.div initial="hidden" animate="visible" variants={fadeUp} className={`w-full max-w-[480px] relative z-10 mt-20 transition-opacity duration-300 ${(loading || isSuccess) ? 'opacity-60' : 'opacity-100'}`}>
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl p-10 md:p-12 rounded-[40px] shadow-[0_20px_40px_rgba(0,0,0,0.04)] dark:shadow-none border border-white/60 dark:border-slate-800">

          <div className="text-center mb-10">
            <h1 className="text-3xl font-black text-slate-950 dark:text-white tracking-tight mb-2">Create Account</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {[
              { id: 'name', placeholder: 'ชื่อ-นามสกุล', icon: User, type: 'text' },
              { id: 'email', placeholder: 'อีเมล', icon: Mail, type: 'email' },
              { id: 'phone', placeholder: 'เบอร์โทรศัพท์', icon: Phone, type: 'tel' },
              { id: 'password', placeholder: 'รหัสผ่าน (6 ตัวขึ้นไป)', icon: Lock, type: 'password' },
              { id: 'confirmPassword', placeholder: 'ยืนยันรหัสผ่านอีกครั้ง', icon: Lock, type: 'password' },
            ].map((field) => (
              <div key={field.id} className="relative group">
                <field.icon className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
                <input
                  name={field.id} id={field.id}
                  type={field.type} required placeholder={field.placeholder} disabled={loading || isSuccess}
                  className="w-full bg-slate-50/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl pl-12 pr-6 py-4 outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-emerald-500 dark:focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 dark:focus:ring-emerald-900/30 transition-all font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  onChange={(e) => {
                    setFormData({ ...formData, [field.id]: e.target.value });
                    e.target.setCustomValidity("");
                  }}
                />
              </div>
            ))}

            {/* Premium Role Selector */}
            <div className="pt-2 pb-2">
              <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-widest mb-3 pl-1">I want to:</p>
              <div className="flex gap-2 bg-slate-100/50 dark:bg-slate-800/50 p-1.5 rounded-[20px] border border-slate-200/50 dark:border-slate-700/50">
                {['bidder', 'owner'].map((r) => (
                  <button
                    key={r} type="button" disabled={loading || isSuccess}
                    onClick={() => setFormData({ ...formData, role: r })}
                    className={`flex-1 py-3 rounded-[16px] text-xs font-bold uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 ${formData.role === r ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-md dark:shadow-none border border-slate-100 dark:border-slate-700' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                  >
                    {formData.role === r && <CheckCircle2 size={14} className="text-emerald-500" />}
                    {r === 'bidder' ? 'Bid & Buy' : 'Sell Materials'}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" disabled={loading || isSuccess} className="w-full bg-slate-950 dark:bg-emerald-600 text-white dark:text-slate-900 py-4 rounded-2xl font-bold text-sm tracking-wide hover:bg-emerald-600 dark:hover:bg-emerald-500 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-xl shadow-slate-900/10 dark:shadow-none mt-6 group">
              {(loading || isSuccess) ? <Loader2 className="animate-spin" size={18} /> : <>Create Account <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" /></>}
            </button>
          </form>

          <p className="text-center mt-10 text-sm font-medium text-slate-500 dark:text-slate-400">
            มีบัญชีอยู่แล้ว? <Link href="/auth/login" className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline ml-1">เข้าสู่ระบบ</Link>
          </p>
        </div>
      </motion.div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white dark:bg-slate-900 border border-transparent dark:border-slate-800 rounded-[32px] p-8 max-w-sm w-full shadow-2xl relative overflow-hidden"
          >
            <div className="w-16 h-16 bg-emerald-100/50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-xl font-black text-center text-slate-900 dark:text-white mb-2">
              {formData.role ? 'ยืนยันการสมัคร' : 'แจ้งเตือน'}
            </h3>
            <p className="text-sm text-center text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
              {formData.role ? (
                <>
                  คุณต้องการสร้างบัญชีในรูปแบบ<br />
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 text-base mt-1 block">
                    {formData.role === 'bidder' ? 'Bid & Buy' : 'Sell Materials'}
                  </span>
                </>
              ) : (
                <span className="text-rose-500 font-medium">คุณยังไม่ได้เลือกวัตถุประสงค์การใช้งาน (I Want to:)<br />กรุณากลับไปเลือกก่อน</span>
              )}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-3.5 rounded-2xl font-bold text-sm text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-[0.98] transition-all"
              >
                {formData.role ? 'ยกเลิก' : 'กลับไปเลือก'}
              </button>
              {formData.role && (
                <button
                  type="button"
                  onClick={handleConfirmSubmit}
                  className="flex-1 py-3.5 rounded-2xl font-bold text-sm text-white dark:text-slate-900 bg-slate-950 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 active:scale-[0.98] transition-all shadow-lg shadow-slate-900/10 dark:shadow-none"
                >
                  ยืนยันการสร้าง
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}

      <Notification isVisible={noti.show} onClose={() => setNoti({ ...noti, show: false })} type={noti.type} title={noti.title} message={noti.msg} />
    </div>
  );
}