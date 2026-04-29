"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Plus, ArrowUpRight, History,
    X, ArrowDownRight, Info,
    ShieldCheck, Banknote, QrCode, CheckCircle2, Zap
} from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Button } from '@/app/components/ui/Button';
import { Input } from '@/app/components/ui/Input';
import { useModal } from '@/app/components/providers/ModalProvider';

export default function WalletPage() {
    const [user, setUser] = useState<any>(null);
    const [wallet, setWallet] = useState<any>(null);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [showModal, setShowModal] = useState<'deposit' | 'withdraw' | null>(null);
    const [modalStep, setModalStep] = useState<'form' | 'qr' | 'otp' | 'processing' | 'success'>('form');
    const [otpCode, setOtpCode] = useState('');
    const { showAlert } = useModal();

    // Form States
    const [amount, setAmount] = useState('');
    const [bankInfo, setBankInfo] = useState({ name: '', accNo: '' });

    const fetchData = useCallback(async (uid: string | number) => {
        const numericId = Number(uid);

        // Fetch Wallet
        const { data: w } = await supabase.from('wallets').select('*').eq('user_id', numericId).single();
        setWallet(w);

        // Fetch Transactions
        const { data: t } = await supabase.from('transactions').select('*').eq('user_id', numericId).order('created_at', { ascending: false });
        setTransactions(t || []);
    }, []);

    useEffect(() => {
        const savedUser = localStorage.getItem('wastebid_user');
        if (savedUser) {
            const parsed = JSON.parse(savedUser);
            setUser(parsed);
            fetchData(parsed.id);

            const channel = supabase.channel(`wallet-${parsed.id}`)
                .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'wallets', filter: `user_id=eq.${parsed.id}` }, () => {
                    fetchData(parsed.id);
                })
                .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'transactions', filter: `user_id=eq.${parsed.id}` }, () => {
                    fetchData(parsed.id);
                })
                .subscribe();

            return () => { supabase.removeChannel(channel); };
        }
    }, [fetchData]);

    const resetModal = () => {
        setShowModal(null);
        setModalStep('form');
        setAmount('');
        setOtpCode('');
        setBankInfo({ name: '', accNo: '' });
    };

    const handleFormSubmit = () => {
        if (!bankInfo.name.trim()) return showAlert({ title: 'กรุณาเลือกธนาคาร', message: 'โปรดเลือกธนาคารก่อนดำเนินการต่อ', type: 'error' });
        if (bankInfo.accNo.length < 10) return showAlert({ title: 'เลขบัญชีไม่ถูกต้อง', message: 'กรุณากรอกเลขบัญชีให้ครบถ้วน (อย่างน้อย 10 หลัก)', type: 'error' });
        const numAmount = parseFloat(amount);
        if (!numAmount || numAmount <= 0) return showAlert({ title: 'จำนวนเงินไม่ถูกต้อง', message: 'กรุณากรอกจำนวนเงินที่ถูกต้อง', type: 'error' });
        
        if (showModal === 'withdraw' && numAmount > (wallet?.balance || 0)) {
            resetModal();
            return showAlert({ title: 'ยอดเงินไม่เพียงพอ', message: 'ยอดเงินในบัญชีของคุณไม่เพียงพอสำหรับการถอน', type: 'error' });
        }

        setModalStep(showModal === 'deposit' ? 'qr' : 'otp');
    };

    const executeTransaction = async () => {
        setModalStep('processing');

        // Mock secure gateway delay
        await new Promise(resolve => setTimeout(resolve, 2500));

        const numAmount = parseFloat(amount);
        const rpcName = showModal === 'deposit' ? 'deposit_funds' : 'withdraw_funds';
        const description = showModal === 'deposit'
            ? `Deposit via ${bankInfo.name} (${bankInfo.accNo})`
            : `Withdrawal to ${bankInfo.name} (${bankInfo.accNo})`;

        const { error } = await supabase.rpc(rpcName, {
            arg_amount: numAmount,
            arg_description: description
        });

        if (error) {
            showAlert({ title: 'เกิดข้อผิดพลาด', message: error.message, type: 'error' });
            setModalStep('form');
        } else {
            setModalStep('success');
            fetchData(user.id);
        }
    };

    if (!user) return null;

    return (
        <div className="bg-[#FAFAFA] dark:bg-slate-950 min-h-screen font-sans pt-42 pb-40 px-6 md:px-12 transition-colors duration-500 relative overflow-hidden">
            <main className="max-w-6xl mx-auto relative z-10">
                <header className="flex flex-col md:flex-row md:items-end justify-between gap-12 mb-12">
                    <div className="flex flex-col items-start gap-8">
                        <div className="space-y-4">
                            <h1 className="text-5xl md:text-7xl font-black text-slate-950 dark:text-white tracking-tighter uppercase">
                                My <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">Wallet</span>
                            </h1>
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-13">
                    {/* The Digital Card */}
                    <div className="lg:col-span-7 perspective-1000">
                        <motion.div
                            initial={{ rotateX: 10, rotateY: -5, opacity: 0 }}
                            animate={{ rotateX: 0, rotateY: 0, opacity: 1 }}
                            transition={{ duration: 0.8 }}
                            className="w-full aspect-[1.7/1.1] rounded-[40px] p-10 relative overflow-hidden shadow-2xl shadow-emerald-900/10 dark:shadow-emerald-500/20 border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 backdrop-blur-2xl flex flex-col justify-between group"
                        >
                            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/5 via-transparent to-blue-500/5 pointer-events-none" />
                            <div className="absolute -top-[50%] -left-[50%] w-[200%] h-[200%] bg-gradient-to-br from-emerald-500/10 to-transparent rotate-45 transform group-hover:translate-x-[50%] transition-transform duration-1000 pointer-events-none" />

                            <div className="relative z-10 flex justify-between items-start">
                                <div className="space-y-2">
                                    <p className="text-slate-400 dark:text-slate-500 font-bold text-[11px] uppercase tracking-widest">Available Balance</p>
                                    <h2 className="text-5xl md:text-7xl font-black tracking-tight tabular-nums text-slate-950 dark:text-white">
                                        ฿{wallet?.balance?.toLocaleString() || '0'}
                                    </h2>
                                </div>
                            </div>

                            <div className="relative z-10 flex justify-between items-end">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">Card Holder</p>
                                    <p className="text-xl font-black tracking-tight text-slate-950 dark:text-white uppercase">{user.username}</p>
                                </div>
                                <div className="text-right">
                                    <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-full border border-emerald-100 dark:border-emerald-500/20">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Verified Account</p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>

                    {/* Held Funds & Actions */}
                    <div className="lg:col-span-5 flex flex-col gap-6">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-white dark:bg-slate-900/50 backdrop-blur-xl rounded-[40px] p-10 border border-slate-100 dark:border-white/5 flex-1 flex flex-col justify-center shadow-sm"
                        >
                            <div className="relative z-10">
                                <div className="flex items-center gap-2 mb-3">
                                    <p className="text-slate-400 dark:text-slate-500 font-bold text-[11px] uppercase tracking-widest">Held Funds</p>
                                    <Info size={16} className="text-slate-400" />
                                </div>
                                <h3 className="text-5xl font-black text-slate-950 dark:text-white tabular-nums mb-4 tracking-tight">
                                    ฿{wallet?.held_balance?.toLocaleString() || '0'}
                                </h3>
                                <p className="text-[11px] text-slate-500 font-medium uppercase tracking-widest leading-relaxed">
                                    Locked for active bids and escrow.
                                </p>
                            </div>
                        </motion.div>

                        <div className="grid grid-cols-2 gap-4">
                            {user.role === 'bidder' && (
                                <motion.button
                                    whileHover={{ scale: 1.05, y: -4 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => setShowModal('deposit')}
                                    className="bg-gradient-to-br from-emerald-500 to-teal-600 p-8 rounded-[32px] shadow-2xl shadow-emerald-500/40 flex flex-col items-start gap-6 text-left group border border-white/20 transition-all relative overflow-hidden"
                                >
                                    <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                    <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center text-white backdrop-blur-md shadow-inner">
                                        <Plus size={28} strokeWidth={3} />
                                    </div>
                                    <div className="relative z-10">
                                        <span className="block font-black text-2xl text-white mb-1 tracking-tight uppercase">Deposit</span>
                                        <span className="text-[11px] font-bold text-emerald-100/80 uppercase tracking-widest">Add Funds to Wallet</span>
                                    </div>
                                </motion.button>
                            )}
                            <motion.button
                                whileHover={{ scale: 1.05, y: -4 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setShowModal('withdraw')}
                                className={`bg-white dark:bg-slate-900 backdrop-blur-xl p-8 rounded-[32px] border border-slate-200 dark:border-white/10 hover:border-emerald-500/50 transition-all shadow-xl shadow-slate-200/50 dark:shadow-none flex flex-col items-start gap-6 text-left group ${user.role === 'owner' ? 'col-span-2' : ''}`}
                            >
                                <div className="w-14 h-14 bg-slate-100 dark:bg-white/10 rounded-2xl flex items-center justify-center text-slate-600 dark:text-white backdrop-blur-sm">
                                    <ArrowUpRight size={28} strokeWidth={3} />
                                </div>
                                <div>
                                    <span className="block font-black text-2xl text-slate-950 dark:text-white mb-1 tracking-tight uppercase">Withdraw</span>
                                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Transfer Out</span>
                                </div>
                            </motion.button>
                        </div>
                    </div>
                </div>

                {/* Transaction History */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="bg-white dark:bg-slate-900 rounded-[48px] border border-slate-100 dark:border-white/5 overflow-hidden shadow-sm"
                >
                    <div className="p-10 md:px-14 border-b border-slate-50 dark:border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <History size={24} className="text-emerald-500" />
                            <h3 className="font-black text-slate-950 dark:text-white text-[11px] uppercase tracking-[0.2em]">Recent Activity</h3>
                        </div>
                    </div>
                    <div className="divide-y divide-slate-50 dark:divide-white/5">
                        {transactions.length > 0 ? transactions.map(t => (
                            <div key={t.id} className="p-8 md:px-14 flex flex-col md:flex-row md:justify-between md:items-center gap-6 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group">
                                <div className="flex items-center gap-6">
                                    <div className={`w-14 h-14 rounded-[20px] flex items-center justify-center shrink-0 shadow-sm ${t.type === 'escrow_hold' ? 'bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400' : t.amount > 0 ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-slate-50 dark:bg-white/10 text-slate-500 dark:text-slate-400'}`}>
                                        {t.type === 'escrow_hold' ? <ShieldCheck size={24} /> : t.amount > 0 ? <ArrowDownRight size={24} /> : <ArrowUpRight size={24} />}
                                    </div>
                                    <div>
                                        <p className="font-extrabold text-slate-950 dark:text-white text-lg mb-1 tracking-tight leading-none">{t.description}</p>
                                        <p className="text-[11px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest">
                                            {t.type === 'escrow_hold' ? 'Pending in Escrow • ' : ''}
                                            {new Date(t.created_at).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-left md:text-right">
                                    <p className={`text-2xl font-black tabular-nums tracking-tighter ${t.type === 'escrow_hold' ? 'text-amber-500 dark:text-amber-400' : t.amount > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-950 dark:text-white'}`}>
                                        {t.amount > 0 ? '+' : ''}฿{Math.abs(t.amount).toLocaleString()}
                                    </p>
                                </div>
                            </div>
                        )) : (
                            <div className="py-32 flex flex-col items-center justify-center opacity-50">
                                <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                                    <Banknote size={40} className="text-slate-300 dark:text-slate-600" />
                                </div>
                                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">No transactions yet</p>
                            </div>
                        )}
                    </div>
                </motion.div>
            </main>

            {/* Modal */}
            <AnimatePresence>
                {showModal && (
                    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={resetModal}
                            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-slate-900 w-full max-w-md rounded-[40px] p-10 md:p-12 relative z-10 shadow-2xl shadow-emerald-500/10 border border-white/10"
                        >
                            <div className="flex justify-between items-start mb-8">
                                <div>
                                    <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-2">
                                        {modalStep === 'form' ? 'Secure Payment' : modalStep === 'success' ? 'Completed' : 'Verification'}
                                    </p>
                                    <h2 className="text-3xl font-black text-white tracking-tight">
                                        {showModal === 'deposit' ? 'Deposit' : 'Withdraw'}
                                    </h2>
                                </div>
                                <button onClick={resetModal} className="p-3 bg-white/5 hover:bg-rose-500 hover:text-white text-slate-400 rounded-full transition-all">
                                    <X size={20} />
                                </button>
                            </div>

                            <AnimatePresence mode="wait">
                                {modalStep === 'form' && (
                                    <motion.div key="form" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Bank Name</label>
                                            <div className="relative">
                                                <select
                                                    value={bankInfo.name}
                                                    onChange={e => setBankInfo({ ...bankInfo, name: e.target.value })}
                                                    className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl text-sm font-bold text-white outline-none focus:ring-4 ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none cursor-pointer"
                                                >
                                                    <option value="" disabled>Select Bank...</option>
                                                    <option value="Bangkok Bank (BBL)">Bangkok Bank (BBL)</option>
                                                    <option value="Kasikorn Bank (KBANK)">Kasikorn Bank (KBANK)</option>
                                                    <option value="Krung Thai Bank (KTB)">Krung Thai Bank (KTB)</option>
                                                    <option value="Siam Commercial Bank (SCB)">Siam Commercial Bank (SCB)</option>
                                                    <option value="UOB">UOB</option>
                                                </select>
                                            </div>
                                        </div>

                                        <Input
                                            label="Account Number"
                                            placeholder="10-15 digits"
                                            value={bankInfo.accNo}
                                            onChange={e => setBankInfo({ ...bankInfo, accNo: e.target.value.replace(/\D/g, '') })}
                                        />

                                        <Input
                                            label="Amount (THB)"
                                            type="number"
                                            placeholder="0.00"
                                            value={amount}
                                            onChange={e => setAmount(e.target.value)}
                                            icon={<span className="font-black text-lg">฿</span>}
                                        />

                                        <Button
                                            onClick={handleFormSubmit}
                                            variant="emerald"
                                            size="lg"
                                            className="w-full text-base py-8 rounded-3xl"
                                        >
                                            {showModal === 'deposit' ? 'Proceed to QR Scan' : 'Request OTP'}
                                        </Button>
                                    </motion.div>
                                )}

                                {modalStep === 'qr' && (
                                    <motion.div key="qr" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center text-center space-y-6">
                                        <div className="w-48 h-48 bg-white p-4 rounded-3xl shadow-sm flex items-center justify-center">
                                            <QrCode size={160} className="text-slate-900" strokeWidth={1} />
                                        </div>
                                        <div>
                                            <p className="font-black text-lg text-white">Scan to Pay ฿{amount}</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Mock PromptPay Demo</p>
                                        </div>
                                        <Button onClick={executeTransaction} variant="emerald" className="w-full py-6">Simulate Successful Transfer</Button>
                                    </motion.div>
                                )}

                                {modalStep === 'otp' && (
                                    <motion.div key="otp" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center text-center space-y-6">
                                        <div className="w-20 h-20 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center mb-2">
                                            <ShieldCheck size={40} />
                                        </div>
                                        <div>
                                            <p className="font-black text-xl text-white">Enter OTP Code</p>
                                            <p className="text-xs font-medium text-slate-400 mt-2">Sent to your registered device</p>
                                        </div>
                                        <Input
                                            placeholder="Try: 123456"
                                            value={otpCode}
                                            onChange={e => setOtpCode(e.target.value)}
                                            className="text-center font-black tracking-[0.5em] text-2xl bg-slate-800 text-white border-slate-700"
                                            maxLength={6}
                                        />
                                        <Button onClick={() => {
                                            if (otpCode !== '123456') return alert("Invalid OTP! Try 123456 for demo.");
                                            executeTransaction();
                                        }} variant="emerald" className="w-full py-6">Verify OTP</Button>
                                    </motion.div>
                                )}

                                {modalStep === 'processing' && (
                                    <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-12 flex flex-col items-center justify-center text-center space-y-6">
                                        <div className="relative">
                                            <div className="w-24 h-24 border-4 border-emerald-500/20 rounded-full" />
                                            <div className="absolute top-0 left-0 w-24 h-24 border-4 border-transparent border-t-emerald-500 rounded-full animate-spin" />
                                            <ShieldCheck size={32} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-500" />
                                        </div>
                                        <div>
                                            <p className="font-black text-xl text-white">Verifying Transaction</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2 animate-pulse">Connecting to Secure Gateway...</p>
                                        </div>
                                    </motion.div>
                                )}

                                {modalStep === 'success' && (
                                    <motion.div key="success" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="py-8 flex flex-col items-center justify-center text-center space-y-6">
                                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }} className="w-32 h-32 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center">
                                            <CheckCircle2 size={64} strokeWidth={2.5} />
                                        </motion.div>
                                        <div>
                                            <p className="font-black text-3xl text-white tracking-tight">Success!</p>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Your wallet balance has been updated</p>
                                        </div>
                                        <Button onClick={resetModal} className="w-full py-6">Back to Wallet</Button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

function LockIcon(props: any) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
    );
}