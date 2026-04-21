"use client";
import React, { createContext, useContext, useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, ArrowLeftRight } from 'lucide-react';

type ModalOptions = {
    title: string;
    message: string;
    type?: 'success' | 'error' | 'info' | 'confirm' | 'switch';
    onConfirm?: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
};

type ModalContextType = {
    showAlert: (options: ModalOptions) => void;
    showConfirm: (options: ModalOptions) => void;
};

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function ModalProvider({ children }: { children: ReactNode }) {
    const [modal, setModal] = useState<ModalOptions | null>(null);

    const showAlert = (options: ModalOptions) => {
        setModal({ ...options, type: options.type || 'info' });
    };

    const showConfirm = (options: ModalOptions) => {
        setModal({ ...options, type: options.type || 'confirm' });
    };

    const handleClose = () => setModal(null);

    const handleConfirm = () => {
        if (modal?.onConfirm) modal.onConfirm();
        handleClose();
    };

    const handleCancel = () => {
        if (modal?.onCancel) modal.onCancel();
        handleClose();
    };

    return (
        <ModalContext.Provider value={{ showAlert, showConfirm }}>
            {children}
            <AnimatePresence>
                {modal && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 10 }} 
                            animate={{ opacity: 1, scale: 1, y: 0 }} 
                            exit={{ opacity: 0, scale: 0.95, y: 10 }}
                            className="bg-white dark:bg-slate-900 rounded-[32px] p-8 max-w-sm w-full shadow-2xl relative overflow-hidden border dark:border-slate-800"
                        >
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${
                                modal.type === 'success' ? 'bg-emerald-100/50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' :
                                modal.type === 'error' ? 'bg-rose-100/50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400' :
                                modal.type === 'switch' ? 'bg-blue-100/50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' :
                                'bg-blue-100/50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                            }`}>
                                {modal.type === 'success' && <CheckCircle2 size={32} />}
                                {modal.type === 'error' && <AlertTriangle size={32} />}
                                {modal.type === 'confirm' && <Info size={32} />}
                                {modal.type === 'switch' && <ArrowLeftRight size={32} />}
                                {modal.type === 'info' && <Info size={32} />}
                            </div>
                            
                            <h3 className="text-xl font-black text-center text-slate-900 dark:text-white mb-2">
                                {modal.title}
                            </h3>
                            {modal.type === 'switch' ? (
                                <div className="text-sm text-center text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
                                    คุณต้องการสลับโหมดบัญชีเป็น<br/>
                                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-base mt-2 block">
                                        {modal.message}
                                    </span>
                                </div>
                            ) : (
                                <p className="text-sm text-center text-slate-500 dark:text-slate-400 mb-8 leading-relaxed whitespace-pre-wrap">
                                    {modal.message}
                                </p>
                            )}
                            
                            <div className="flex gap-3">
                                {modal.onConfirm && (
                                    <button 
                                        type="button"
                                        onClick={handleCancel}
                                        className="flex-1 py-3.5 rounded-2xl font-bold text-sm text-slate-500 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 active:scale-[0.98] transition-all"
                                    >
                                        {modal.cancelText || 'ยกเลิก'}
                                    </button>
                                )}
                                <button 
                                    type="button"
                                    onClick={handleConfirm}
                                    className={`flex-1 py-3.5 rounded-2xl font-bold text-sm text-white active:scale-[0.98] transition-all shadow-lg ${
                                        modal.type === 'error' ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-500/20' :
                                        modal.type === 'switch' || modal.type === 'confirm' ? 'bg-slate-950 dark:bg-emerald-600 hover:bg-emerald-600 dark:hover:bg-emerald-500 shadow-slate-900/10' :
                                        'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20'
                                    }`}
                                >
                                    {modal.confirmText || 'ตกลง'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </ModalContext.Provider>
    );
}

export const useModal = () => {
    const context = useContext(ModalContext);
    if (!context) throw new Error("useModal must be used within ModalProvider");
    return context;
};
