"use client";
import { use } from 'react';
import Link from 'next/link';
import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Loader2, Minus, Plus, Wallet, ChevronLeft, Activity, Phone, Mail, Zap, ShieldCheck, Timer, ArrowRight, XCircle, Scale } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/app/components/ui/Button';
import { Card } from '@/app/components/ui/Card';
import { useModal } from '@/app/components/providers/ModalProvider';

const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1558610530-5896a2472648?q=80&w=800";

export default function AuctionDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const id = resolvedParams.id;
    const router = useRouter();

    const [currentUser, setCurrentUser] = useState<any>(null);
    const [userWallet, setUserWallet] = useState<any>(null);
    const [item, setItem] = useState<any>(null);
    const [bidLogs, setBidLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [bidding, setBidding] = useState(false);
    const resolvingRef = React.useRef(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [bidAmount, setBidAmount] = useState(0);
    const { showAlert, showConfirm } = useModal();

    const fetchWallet = useCallback(async (uid: number) => {
        const { data } = await supabase.from('wallets').select('*').eq('user_id', uid).single();
        if (data) setUserWallet(data);
    }, []);

    const fetchAuctionData = useCallback(async () => {
        const numericId = parseInt(id, 10);
        const { data: listingData } = await supabase.from('waste_listings').select('*').eq('id', numericId).single();
        if (!listingData) return router.push('/dashboard');

        const { data: ownerData } = await supabase.from('users').select('*').eq('id', listingData.owner_id).single();
        const { data: logsData } = await supabase.from('bid_logs').select('*, user:users!user_id(*)').eq('listing_id', numericId).order('created_at', { ascending: false });

        setItem({ ...listingData, owner: ownerData });
        setBidLogs(logsData || []);
        setBidAmount(Number(listingData.current_price) + Number(listingData.min_increment));
        setLoading(false);
    }, [id, router]);

    useEffect(() => {
        const numericId = parseInt(id, 10);
        const channel = supabase.channel(`auction-${numericId}`)
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'waste_listings', filter: `id=eq.${numericId}` }, () => fetchAuctionData())
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bid_logs', filter: `listing_id=eq.${numericId}` }, () => fetchAuctionData())
            .subscribe();

        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        fetchAuctionData();

        const saved = localStorage.getItem('wastebid_user');
        if (saved) {
            const u = JSON.parse(saved);
            setCurrentUser(u);
            fetchWallet(u.id);
        }

        return () => { supabase.removeChannel(channel); clearInterval(timer); };
    }, [id, fetchAuctionData, fetchWallet]);

    // Auto-resolve auction when time expires
    useEffect(() => {
        if (!item || item.status !== 'open') return;

        const hasEnded = new Date(item.end_time).getTime() <= currentTime.getTime();
        if (hasEnded && !resolvingRef.current) {
            resolvingRef.current = true;
            supabase.rpc('resolve_auction', { arg_listing_id: item.id }).then(({ error }) => {
                if (!error) {
                    fetchAuctionData();
                }
                resolvingRef.current = false;
            });
        }
    }, [item, currentTime, fetchAuctionData]);

    const handleBuyNow = async () => {
        if (!currentUser) return showAlert({ title: "แจ้งเตือน", message: "Please login to buy items", type: 'error' });
        if (currentUser.role !== 'bidder') return showAlert({ title: "แจ้งเตือน", message: "Only Bidder accounts can buy items", type: 'error' });

        showConfirm({
            title: "ยืนยันการซื้อ",
            message: `ยืนยันการซื้อสินค้าในราคา ฿${Number(item?.buy_it_now_price).toLocaleString()} ใช่หรือไม่?`,
            confirmText: "ซื้อสินค้า",
            onConfirm: async () => {
                const { error } = await supabase.rpc('buy_now', { arg_listing_id: item.id });

                if (error) {
                    showAlert({ title: "เกิดข้อผิดพลาด", message: error.message, type: 'error' });
                } else {
                    // สร้างการแจ้งเตือนไปหาผู้ขาย
                    await supabase.from('notifications').insert({
                        user_id: item.owner_id,
                        type: 'wallet',
                        title: 'รายการถูกสั่งซื้อ (Buy Now)',
                        message: `ผู้ใช้ซื้อสินค้า "${item.title}" ของคุณทันทีในราคา ฿${Number(item?.buy_it_now_price).toLocaleString()}`
                    });

                    showAlert({ title: "สำเร็จ", message: "สั่งซื้อสำเร็จ!", type: 'success' });
                    router.push('/dashboard/my_bid');
                }
            }
        });
    };

    const handlePlaceBid = async () => {
        if (!currentUser) return showAlert({ title: "แจ้งเตือน", message: "Please login to place bids", type: 'error' });
        if (currentUser.role !== 'bidder') return showAlert({ title: "แจ้งเตือน", message: "Only Bidder accounts can participate in auctions", type: 'error' });
        if (bidAmount <= item.current_price) return showAlert({ title: "แจ้งเตือน", message: "Bid must be higher than current price", type: 'error' });

        showConfirm({
            title: "ยืนยันการประมูล",
            message: `คุณจะลงประมูลในราคา ฿${Number(bidAmount).toLocaleString()} จริงใช่ไหม?`,
            confirmText: "ยืนยันการประมูล",
            onConfirm: async () => {
                setBidding(true);
                const { error } = await supabase.rpc('place_bid', {
                    arg_listing_id: item.id,
                    arg_bid_amount: bidAmount,
                    arg_current_version: item.version
                });

                if (error) {
                    showAlert({ title: "เกิดข้อผิดพลาด", message: error.message, type: 'error' });
                } else {
                    showAlert({ title: "สำเร็จ", message: "ประมูลสำเร็จ!", type: 'success' });
                }
                setBidding(false);
            }
        });
    };

    const handleCancelAuction = async () => {
        showConfirm({
            title: "ยกเลิกการประมูล",
            message: "ยืนยันการยกเลิกการประมูล? การกระทำนี้ไม่สามารถย้อนกลับได้",
            confirmText: "ยกเลิกประมูล",
            type: 'error',
            onConfirm: async () => {
                setLoading(true);
                const { error } = await supabase.from('waste_listings')
                    .update({ status: 'cancelled' })
                    .eq('id', item.id)
                    .eq('owner_id', currentUser.id);

                if (error) {
                    showAlert({ title: "เกิดข้อผิดพลาด", message: error.message, type: 'error' });
                    setLoading(false);
                } else {
                    showAlert({ title: "สำเร็จ", message: "ยกเลิกการประมูลสำเร็จ!", type: 'success' });
                    fetchAuctionData();
                }
            }
        });
    };

    if (loading || !item) {
        return (
            <div className="min-h-screen bg-[#FAFAFA] dark:bg-slate-950 flex flex-col items-center justify-center gap-4 transition-colors duration-500">
                <Loader2 className="animate-spin text-emerald-500" size={40} />
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Syncing Auction Data...</p>
            </div>
        );
    }

    const isAuctionActive = item?.status === 'open' && new Date(item.end_time).getTime() > currentTime.getTime();
    const isBidder = currentUser?.role === 'bidder';
    const canBuyNow = item?.buy_it_now_price && isAuctionActive && isBidder && currentUser?.id !== item?.owner_id && Number(item.current_price) < Number(item.buy_it_now_price);

    const getTimeLeft = () => {
        const diff = new Date(item.end_time).getTime() - currentTime.getTime();
        if (diff <= 0) return "Ended";
        const h = Math.floor(diff / (1000 * 60 * 60)).toString().padStart(2, '0');
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)).toString().padStart(2, '0');
        const s = Math.floor((diff % (1000 * 60)) / 1000).toString().padStart(2, '0');
        return `${h}:${m}:${s}`;
    };

    const renderDescription = (text: string) => {
        if (!text) return null;
        const lines = text.split('\n').map(l => l.trim()).filter(l => l !== '');

        // Find general description lines (those that aren't weight or contact info)
        const weightLine = lines.find(l => l.includes('น้ำหนักประเมิน:'));
        const contactLines = lines.slice(lines.findIndex(l => l === 'ข้อมูลติดต่อ'));
        const descriptionLines = lines.filter(l =>
            !l.includes('น้ำหนักประเมิน:') &&
            l !== 'ข้อมูลติดต่อ' &&
            !contactLines.includes(l)
        );

        return (
            <div className="space-y-8">
                {/* 1. Weight Badge */}
                {weightLine && (
                    <div className="inline-flex items-center gap-4 px-6 py-3 bg-white dark:bg-slate-900/50 rounded-3xl border border-slate-100 dark:border-white/5 shadow-sm">
                        <span className="text-slate-900 dark:text-white font-medium text-lg tracking-tight">
                            {weightLine.replace('น้ำหนักประเมิน:', 'น้ำหนัก :')}
                        </span>
                    </div>
                )}

                {/* 2. General Description */}
                {descriptionLines.length > 0 && (
                    <div className="space-y-4">
                        <h4 className="text-[16px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500 flex items-center gap-3">
                            <div className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                            Description
                        </h4>
                        <div className="items-center gap-4 px-6 py-3 bg-white dark:bg-slate-900/50 rounded-3xl border border-slate-100 dark:border-white/5 shadow-sm">
                            <div className="space-y-4">
                                {descriptionLines.map((line, i) => (
                                    <p key={i} className="text-slate-900 dark:text-white font-medium text-xl tracking-tight">
                                        {line}
                                    </p>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. Contact Section */}
                {contactLines.length > 0 && (
                    <div className="space-y-4">
                        <h4 className="text-[16px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500 flex items-center gap-3">
                            <div className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                            Contact
                        </h4>
                        <div className="grid grid-cols-1 gap-4">
                            {contactLines.filter(l => l !== 'ข้อมูลติดต่อ').map((line, i) => (
                                <div key={i} className="items-center gap-4 px-6 py-3 bg-white dark:bg-slate-900/50 rounded-3xl border border-slate-100 dark:border-white/5 shadow-sm">
                                    <p className="text-slate-950 dark:text-white font-medium text-xl tracking-tight">{line}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="bg-[#FAFAFA] dark:bg-slate-950 min-h-screen font-sans pb-32 pt-32 px-6 lg:px-12 transition-colors duration-500">
            <main className="max-w-7xl mx-auto">
                <div className="flex items-center justify-between mb-10">
                    <Button variant="ghost" onClick={() => router.back()} leftIcon={<ChevronLeft size={20} />}>
                        Back
                    </Button>
                    <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full shadow-sm">
                        <div className={`w-2 h-2 rounded-full ${isAuctionActive ? 'bg-emerald-500 animate-pulse' : item?.status === 'cancelled' ? 'bg-slate-500' : 'bg-rose-500'}`} />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-900 dark:text-white">
                            {isAuctionActive ? 'Live Auction' : item?.status === 'cancelled' ? 'Cancelled' : 'Closed'}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                    <div className="lg:col-span-7 space-y-10">
                        <Card className="p-4" animate={false}>
                            <div className="aspect-[4/3] rounded-[24px] overflow-hidden relative">
                                <img src={item?.image_urls?.[0] || DEFAULT_IMAGE} className="w-full h-full object-cover" alt={item?.title} />
                                <div className="absolute top-6 left-6 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-white/20">
                                    <p className="text-[10px] font-bold text-slate-900 dark:text-white uppercase tracking-widest">{item?.category}</p>
                                </div>
                            </div>
                        </Card>

                        <div className="px-4">
                            <h1 className="text-4xl md:text-5xl font-black text-slate-950 dark:text-white tracking-tighter leading-tight mb-6">{item?.title}</h1>
                            <div className="flex flex-wrap items-center gap-4 mb-8">
                                <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${item?.lat},${item?.lng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-3 rounded-2xl shadow-sm group hover:border-emerald-500/50 hover:shadow-md transition-all cursor-pointer"
                                >
                                    <div className="w-8 h-8 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
                                        <MapPin size={18} />
                                    </div>
                                    <span className="text-sm font-bold text-slate-700 dark:text-slate-300 group-hover:text-emerald-500 transition-colors">{item?.location}</span>
                                </a>
                            </div>
                            <div className="mb-10">
                                {renderDescription(item?.description)}
                            </div>

                            <Card className="flex items-center justify-between p-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative border-2 border-slate-50 dark:border-slate-800 shadow-sm">
                                        <img src={item?.owner?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${item?.owner?.username}`} className="w-full h-full object-cover" />
                                        <div className="absolute bottom-0 right-0 bg-emerald-500 p-1 rounded-full border-2 border-white dark:border-slate-900"><ShieldCheck size={12} color="white" /></div>
                                    </div>
                                    <div>
                                        <p className="font-black text-slate-900 dark:text-white text-lg tracking-tight">{item?.owner?.username}</p>
                                        <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Verified Seller</p>
                                    </div>
                                </div>
                            </Card>
                        </div>
                    </div>

                    <div className="lg:col-span-5 space-y-8">
                        {canBuyNow && currentUser?.id !== item?.owner_id && (
                            <motion.button onClick={handleBuyNow} className="w-full relative overflow-hidden group rounded-[32px] bg-gradient-to-r from-amber-400 to-orange-500 p-1 shadow-lg shadow-orange-500/20">
                                <div className="bg-white dark:bg-slate-900 rounded-[28px] p-6 flex items-center justify-between group-hover:bg-amber-50/50 dark:group-hover:bg-amber-900/10 transition-colors">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center"><Zap size={24} /></div>
                                        <div className="text-left">
                                            <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">Buy It Now</p>
                                            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">฿{Number(item?.buy_it_now_price).toLocaleString()}</p>
                                        </div>
                                    </div>
                                    <ArrowRight className="text-amber-500 w-6 h-6 group-hover:translate-x-2 transition-transform" />
                                </div>
                            </motion.button>
                        )}

                        <div className="bg-slate-950 rounded-[40px] p-10 text-white shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
                            <div className="relative z-10">
                                <div className="flex justify-between items-end mb-10 border-b border-white/10 pb-8">
                                    <div>
                                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2">Current Bid</p>
                                        <h2 className="text-5xl md:text-6xl font-black tracking-tighter text-white tabular-nums">฿{Number(item?.current_price).toLocaleString()}</h2>
                                    </div>
                                    <div className="text-right">
                                        <Timer size={20} className="text-emerald-400 mb-2 ml-auto" />
                                        <p className="text-2xl font-black tabular-nums tracking-tighter text-emerald-400">{getTimeLeft()}</p>
                                    </div>
                                </div>

                                {isAuctionActive && isBidder && currentUser?.id !== item?.owner_id ? (
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between bg-white/5 border border-white/10 p-2 rounded-full">
                                            <button onClick={() => setBidAmount(prev => Math.max(item.current_price + item.min_increment, prev - item.min_increment))} className="w-14 h-14 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"><Minus size={20} /></button>
                                            <div className="text-center flex-1">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Your Offer</p>
                                                <span className="text-3xl font-black tabular-nums tracking-tighter">฿{bidAmount.toLocaleString()}</span>
                                            </div>
                                            <button onClick={() => setBidAmount(prev => prev + item.min_increment)} className="w-14 h-14 bg-emerald-500 hover:bg-emerald-400 rounded-full flex items-center justify-center text-white transition-colors"><Plus size={20} /></button>
                                        </div>
                                        <Button onClick={handlePlaceBid} loading={bidding} size="lg" variant="emerald" className="w-full text-base py-8 rounded-[32px]">
                                            Place Bid Now
                                        </Button>
                                    </div>
                                ) : isAuctionActive && currentUser?.id === item?.owner_id ? (
                                    <div className="space-y-6">
                                        <div className="py-8 text-center bg-white/5 rounded-[32px] border border-white/10 backdrop-blur-sm px-6">
                                            <p className="text-sm font-black uppercase tracking-widest text-emerald-400 mb-4">You are the Owner</p>
                                            {bidLogs.length === 0 ? (
                                                <Button onClick={handleCancelAuction} variant="danger" size="lg" className="w-full text-base py-6 rounded-[32px]" leftIcon={<XCircle size={20} />}>
                                                    Cancel Auction
                                                </Button>
                                            ) : (
                                                <div className="px-4 py-3 bg-white/10 rounded-2xl">
                                                    <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest leading-relaxed">
                                                        Auction has active bids and cannot be cancelled.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ) : isAuctionActive && !currentUser ? (
                                    <div className="space-y-6">
                                        <Button onClick={() => router.push('/auth/login')} size="lg" variant="emerald" className="w-full text-base py-8 rounded-[32px]">
                                            Please Login or Register to bid
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="py-12 text-center bg-white/5 rounded-[32px] border border-white/10 backdrop-blur-sm">
                                        <p className="text-sm font-black uppercase tracking-widest text-emerald-400">{item?.status === 'sold' ? 'Sold Out' : item?.status === 'cancelled' ? 'Auction Cancelled' : 'Bidding Closed'}</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <Card className="p-8">
                            <h3 className="font-black text-slate-900 dark:text-white text-xs uppercase tracking-widest mb-6 flex items-center gap-2"><Activity size={18} className="text-emerald-500" /> Bidding History</h3>
                            <div className="space-y-4 max-h-[570px] overflow-y-auto no-scrollbar pr-2">
                                <AnimatePresence mode='popLayout'>
                                    {bidLogs.length > 0 ? bidLogs.map((log, i) => (
                                        <motion.div key={log.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className={`flex items-center gap-4 p-4 rounded-2xl ${i === 0 ? 'bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50' : 'bg-slate-50 dark:bg-slate-800'}`}>
                                            <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 font-black text-xs">
                                                {log.user?.username?.[0]?.toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-center gap-2">
                                                    <p className="text-xs font-black text-slate-900 dark:text-white truncate">{log.user?.username}</p>
                                                    <p className={`text-sm font-black tabular-nums shrink-0 ${i === 0 ? 'text-emerald-600' : 'text-slate-500 dark:text-slate-400'}`}>฿{Number(log.amount).toLocaleString()}</p>
                                                </div>
                                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{new Date(log.created_at).toLocaleTimeString()}</p>
                                            </div>
                                        </motion.div>
                                    )) : (
                                        <div className="text-center py-10">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No bids yet</p>
                                        </div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </Card>
                    </div>
                </div>
            </main>
        </div>
    );
}