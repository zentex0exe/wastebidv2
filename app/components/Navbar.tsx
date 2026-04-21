"use client";

import { useState, useEffect, useRef } from 'react';
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home, ShoppingBag, PlusSquare, User,
  Bell, Box, Wallet, AlertCircle, Trophy,
  ArrowDownRight, CheckCircle2, Gavel, Trash2
} from "lucide-react";
import { supabase } from '@/lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import { th } from 'date-fns/locale';

export default function Navbar() {
  const pathname = usePathname();
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Notification States
  const [isNotiOpen, setIsNotiOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadUserData = async () => {
      const savedUser = localStorage.getItem('wastebid_user');
      if (savedUser) {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);

        const { data, error } = await supabase.from('wallets').select('balance').eq('user_id', user.id).single();
        if (data && !error) {
          setWalletBalance(data.balance);
        } else {
          setWalletBalance(0);
        }

        fetchNotifications(user.id);
      }
    };

    loadUserData();
    window.addEventListener('userUpdated', loadUserData);

    const savedUser = localStorage.getItem('wastebid_user');
    let walletChannel: any;
    let notiChannel: any;

    if (savedUser) {
      const user = JSON.parse(savedUser);
      walletChannel = supabase.channel('wallet_nav_updates')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'wallets', filter: `user_id=eq.${user.id}` }, (payload) => {
          setWalletBalance(payload.new.balance);
        }).subscribe();

      notiChannel = supabase.channel('noti_nav_updates')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
          fetchNotifications(user.id);
        }).subscribe();
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (notiRef.current && !notiRef.current.contains(event.target as Node)) {
        setIsNotiOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener('userUpdated', loadUserData);
      if (walletChannel) supabase.removeChannel(walletChannel);
      if (notiChannel) supabase.removeChannel(notiChannel);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const fetchNotifications = async (userId: any) => {
    const cleanId = Number(userId);
    if (!cleanId) return;
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', cleanId)
      .order('created_at', { ascending: false });

    if (data) {
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.is_read).length);
    }
  };

  const markAllAsRead = async () => {
    if (!currentUser) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', currentUser.id).eq('is_read', false);
    fetchNotifications(currentUser.id);
  };

  const markAsRead = async (notiId: number) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', notiId);
    fetchNotifications(currentUser.id);
  };

  const deleteReadNotifications = async () => {
    if (!currentUser) return;
    await supabase.from('notifications').delete().eq('user_id', currentUser.id).eq('is_read', true);
    fetchNotifications(currentUser.id);
  };

  const navItems = [
    { name: "Home", href: "/", icon: <Home className="w-5 h-5" /> },
    { name: "Market", href: "/marketplace", icon: <ShoppingBag className="w-5 h-5" /> },
    ...(currentUser?.role === 'owner' ? [{ name: "Sell", href: "/listings/create", icon: <PlusSquare className="w-5 h-5" /> }] : []),
    ...(currentUser?.role === 'bidder' ? [{ name: "My Bids", href: "/dashboard/my_bid", icon: <Gavel className="w-5 h-5" /> }] : []),
    { name: "Dashboard", href: "/dashboard", icon: <User className="w-5 h-5" /> },
  ];

  const avatarImage = currentUser?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.username || 'wastebid'}`;

  const getNotiStyle = (type: string) => {
    switch (type) {
      case 'outbid': return { icon: <AlertCircle className="text-rose-500 w-5 h-5" />, bg: 'bg-rose-50' };
      case 'won': return { icon: <Trophy className="text-amber-500 w-5 h-5" />, bg: 'bg-amber-50' };
      case 'wallet': return { icon: <ArrowDownRight className="text-emerald-500 w-5 h-5" />, bg: 'bg-emerald-50' };
      default: return { icon: <CheckCircle2 className="text-blue-500 w-5 h-5" />, bg: 'bg-blue-50' };
    }
  };

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
      // ขยาย max-width จาก 5xl เป็น 6xl และดันลงมาจากขอบนิดหน่อย
      className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] w-[95%] max-w-6xl"
    >
      {/* เพิ่ม padding แนวตั้ง py-3.5 และแนวนอน px-5 */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl border border-slate-200/60 dark:border-slate-800 shadow-[0_8px_30px_rgba(0,0,0,0.08)] dark:shadow-none rounded-full px-5 py-3.5 flex items-center justify-between relative">

        {/* Logo - ขยายขนาด Icon และ Text */}
        <Link href="/" className="flex items-center gap-3 pl-2 group">
          <div className="w-10 h-10 bg-slate-900 dark:bg-emerald-500 rounded-full flex items-center justify-center text-white dark:text-slate-900 shadow-lg">
            <Box className="w-5 h-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white hidden sm:block">
            WasteBid.
          </span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-1 lg:gap-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative px-3 lg:px-5 py-2 lg:py-2.5 text-sm lg:text-base font-semibold transition-all rounded-full flex items-center gap-1.5 lg:gap-2.5 z-10 shrink-0 ${isActive ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
              >
                {isActive && (
                  <motion.div layoutId="navbar-active" className="absolute inset-0 bg-slate-100 dark:bg-slate-800 rounded-full -z-10" transition={{ duration: 0.3 }} />
                )}
                <span className="relative z-10 flex items-center">{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 lg:gap-4 pr-1" ref={notiRef}>

          {/* Notification Bell - ขยายขนาดปุ่ม */}
          <button
            onClick={() => setIsNotiOpen(!isNotiOpen)}
            className={`w-11 h-11 flex items-center justify-center rounded-full transition-all relative ${isNotiOpen ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white dark:border-slate-900 animate-pulse"></span>
            )}
          </button>

          {/* Notification Dropdown */}
          <AnimatePresence>
            {isNotiOpen && (
              <motion.div
                initial={{ opacity: 0, y: 15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 15, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="absolute right-0 top-20 w-[360px] sm:w-[400px] bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xl rounded-[32px] overflow-hidden z-50 flex flex-col"
              >
                <div className="px-7 py-6 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Notifications</h3>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button onClick={markAllAsRead} className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest hover:bg-emerald-50 dark:hover:bg-emerald-900/30 px-2 py-1.5 rounded-lg transition-colors">
                        อ่านทั้งหมด
                      </button>
                    )}
                    {notifications.some(n => n.is_read) && (
                      <button onClick={deleteReadNotifications} className="text-[10px] font-bold text-rose-500 dark:text-rose-400 uppercase tracking-widest hover:bg-rose-50 dark:hover:bg-rose-900/30 px-2 py-1.5 rounded-lg transition-colors flex items-center gap-1" title="ลบที่อ่านแล้ว">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <div className="max-h-[400px] overflow-y-auto no-scrollbar">
                  {notifications.length > 0 ? notifications.map((noti) => {
                    const style = getNotiStyle(noti.type);
                    return (
                      <div
                        key={noti.id}
                        onClick={() => { if (!noti.is_read) markAsRead(noti.id); }}
                        className={`px-7 py-5 flex gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer border-b border-slate-50 dark:border-slate-800 last:border-0 relative ${!noti.is_read ? 'bg-slate-50/50 dark:bg-slate-800/30' : 'bg-white dark:bg-slate-900 opacity-70 hover:opacity-100'}`}
                      >
                        {!noti.is_read && (
                          <div className="absolute left-2.5 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                        )}
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${style.bg} dark:bg-slate-800 shadow-sm border border-white/50 dark:border-slate-700`}>
                          {style.icon}
                        </div>
                        <div className="flex-1 pr-2">
                          <p className={`text-sm font-extrabold tracking-tight ${noti.type === 'outbid' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>{noti.title || 'Notification'}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2 mt-0.5">{noti.message}</p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 font-bold uppercase tracking-wider">{formatDistanceToNow(new Date(noti.created_at), { addSuffix: true, locale: th })}</p>
                        </div>
                      </div>
                    )
                  }) : (
                    <div className="py-14 text-center text-slate-400">
                      <p className="text-xs font-bold uppercase tracking-widest">No notifications</p>
                    </div>
                  )}
                </div>
                <div className="p-5 bg-slate-50 border-t border-slate-100 dark:bg-slate-800 dark:border-slate-700 text-center">
                  <Link href="/dashboard" onClick={() => setIsNotiOpen(false)} className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest hover:text-slate-900 dark:hover:text-white transition-colors">
                    View All
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Wallet - ย้ายมาอยู่ข้างโปรไฟล์ */}
          {walletBalance !== null && (
            <Link href="/dashboard/wallet" className="flex items-center gap-2 px-3 lg:px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-all shadow-sm shrink-0">
              <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-sm lg:text-base font-bold text-slate-900 dark:text-white tabular-nums">฿{walletBalance.toLocaleString()}</span>
            </Link>
          )}

          {/* User Profile Avatar */}
          <Link href={currentUser ? "/dashboard/profile" : "/auth/login"} className="w-10 h-10 rounded-full overflow-hidden border-2 border-slate-200 hover:border-emerald-500 transition-all bg-slate-50 shadow-sm shrink-0">
            <img src={avatarImage} alt="Profile" className="w-full h-full object-cover" />
          </Link>
        </div>
      </div>
    </motion.nav>
  );
}