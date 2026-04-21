"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Sparkles, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Card } from '@/app/components/ui/Card';
import { Button } from '@/app/components/ui/Button';
import { Input } from '@/app/components/ui/Input';

const CAT_MAP = [
    { label: "All Assets", value: "All" },
    { label: "Metals", value: "Metal" },
    { label: "Plastics", value: "Plastic" },
    { label: "Paper", value: "Paper" },
    { label: "Electronics", value: "Electronic" },
    { label: "Others", value: "Other" }
];

export default function MarketplacePage() {
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCat, setSelectedCat] = useState("All");

    const fetchItems = async () => {
        const { data } = await supabase
            .from('waste_listings')
            .select('*')
            .eq('status', 'open')
            .order('created_at', { ascending: false });
        setItems(data || []);
        setLoading(false);
    };

    useEffect(() => { fetchItems(); }, []);

    const filtered = useMemo(() => {
        return items.filter(i =>
            (selectedCat === "All" || i.category === selectedCat) &&
            (i.title.toLowerCase().includes(searchTerm.toLowerCase()) || i.location?.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [items, searchTerm, selectedCat]);

    return (
        <div className="bg-[#FAFAFA] dark:bg-slate-950 min-h-screen font-sans pt-32 px-6 md:px-12 pb-32 transition-colors duration-500">
            <div className="max-w-7xl mx-auto">

                {/* --- Premium Header Section --- */}
                <header className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-8">
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-widest border border-emerald-100 dark:border-emerald-900/50">
                            <Sparkles size={14} /> <span>Live Marketplace</span>
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black text-slate-950 dark:text-white tracking-tighter leading-[0.9]">
                            Discover <br /> <span className="text-emerald-600 dark:text-emerald-400 text-6xl md:text-8xl">Materials.</span>
                        </h1>
                    </motion.div>

                    <div className="w-full md:max-w-md">
                        <Input
                            placeholder="Search by name or location..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            icon={<Search size={20} strokeWidth={2.5} />}
                        />
                    </div>
                </header>

                {/* --- Categories Filter (Pill style) --- */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 mb-12 overflow-x-auto pb-4 no-scrollbar">
                    {CAT_MAP.map((c) => (
                        <button
                            key={c.value}
                            onClick={() => setSelectedCat(c.value)}
                            className={`px-6 py-3 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300 whitespace-nowrap border ${selectedCat === c.value
                                ? 'bg-slate-950 dark:bg-emerald-600 text-white dark:text-slate-900 border-slate-950 dark:border-emerald-600 shadow-lg shadow-slate-900/20'
                                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border-slate-200 dark:border-slate-800 shadow-sm'
                                }`}
                        >
                            {c.label}
                        </button>
                    ))}
                </motion.div>

                {/* --- Listing Grid --- */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                            <div key={i} className="animate-pulse bg-white dark:bg-slate-900 rounded-[32px] p-4 border border-slate-100 dark:border-slate-800 aspect-[3/4]" />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                        <AnimatePresence mode='popLayout'>
                            {filtered.length > 0 ? filtered.map((item) => (
                                <ListingItem key={item.id} item={item} />
                            )) : (
                                <div className="col-span-full py-32 flex flex-col items-center justify-center text-center">
                                    <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mb-6 border border-slate-100 dark:border-slate-800">
                                        <Search size={32} className="text-slate-300 dark:text-slate-600" />
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">No Items Found</h3>
                                    <p className="text-slate-500 dark:text-slate-400 font-medium">Try adjusting your search or filter criteria.</p>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    );
}

function ListingItem({ item }: { item: any }) {
    return (
        <Card className="p-3 group h-full flex flex-col">
            <Link href={`/listings/${item.id}`} className="flex flex-col h-full">
                {/* Image */}
                <div className="relative w-full aspect-[4/3] rounded-[24px] overflow-hidden bg-slate-100 dark:bg-slate-800 mb-5">
                    <img
                        src={item.image_urls?.[0] || "https://images.unsplash.com/photo-1558610530-5896a2472648?q=80&w=800"}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        alt={item.title}
                    />
                    <div className="absolute top-3 left-3 bg-white/90 dark:bg-slate-950/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm border border-white/20">
                        <p className="text-[9px] font-black text-slate-900 dark:text-white uppercase tracking-widest">{item.category}</p>
                    </div>
                </div>

                {/* Content */}
                <div className="px-3 pb-3 flex flex-col flex-1 justify-between">
                    <div>
                        <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 mb-2">
                            <MapPin size={14} />
                            <p className="text-[11px] font-bold uppercase tracking-tight truncate">{item.location}</p>
                        </div>
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-lg line-clamp-2 leading-tight mb-4 group-hover:text-emerald-600 dark:group-hover:text-emerald-500 transition-colors">
                            {item.title}
                        </h3>
                    </div>

                    <div className="flex justify-between items-end pt-4 border-t border-slate-50 dark:border-slate-800/50 mt-auto">
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Current Bid</p>
                            <p className="text-2xl font-black text-slate-950 dark:text-white tabular-nums tracking-tighter">
                                ฿{Number(item.current_price).toLocaleString()}
                            </p>
                        </div>
                        <div className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 group-hover:bg-emerald-600 dark:group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
                            <ArrowUpRight size={20} strokeWidth={2.5} />
                        </div>
                    </div>
                </div>
            </Link>
        </Card>
    );
}
