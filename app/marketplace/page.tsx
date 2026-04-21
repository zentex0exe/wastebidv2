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
        <div className="bg-[#FAFAFA] dark:bg-slate-950 min-h-screen font-sans pt-42 px-6 md:px-12 pb-40 transition-colors duration-500">
            <div className="max-w-7xl mx-auto">

                {/* --- Premium Header Section --- */}
                <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-12">
                    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                        <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-slate-950 dark:text-white tracking-tight leading-[1.1]">
                            Discover <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500 text-6xl md:text-7xl lg:text-8xl">Materials.</span>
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
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4 mb-16 overflow-x-auto pb-4 no-scrollbar">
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                            <div key={i} className="animate-pulse bg-white dark:bg-slate-900 rounded-[32px] p-4 border border-slate-100 dark:border-slate-800 aspect-[3/4]" />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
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
        <Card className="p-4 group h-full flex flex-col border-slate-100/50 dark:border-slate-800/50 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 dark:hover:shadow-emerald-900/10 transition-all duration-500 rounded-[32px]">
            <Link href={`/listings/${item.id}`} className="flex flex-col h-full">
                {/* Image */}
                <div className="relative w-full aspect-[4/3] rounded-[28px] overflow-hidden bg-slate-100 dark:bg-slate-800 mb-6">
                    <img
                        src={item.image_urls?.[0] || "https://images.unsplash.com/photo-1558610530-5896a2472648?q=80&w=800"}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000 ease-out"
                        alt={item.title}
                    />
                    <div className="absolute top-4 left-4 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-4 py-2 rounded-full shadow-sm border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] font-black text-slate-900 dark:text-white uppercase tracking-widest">{item.category}</p>
                    </div>
                </div>

                {/* Content */}
                <div className="px-4 pb-4 flex flex-col flex-1 justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 mb-3">
                            <MapPin size={14} />
                            <p className="text-[11px] font-bold uppercase tracking-widest truncate">{item.location}</p>
                        </div>
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-xl line-clamp-2 leading-tight mb-6 group-hover:text-emerald-600 dark:group-hover:text-emerald-500 transition-colors">
                            {item.title}
                        </h3>
                    </div>

                    <div className="flex justify-between items-end pt-6 border-t border-slate-50 dark:border-slate-800 mt-auto">
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Current Bid</p>
                            <p className="text-3xl font-black text-slate-950 dark:text-white tabular-nums tracking-tighter">
                                ฿{Number(item.current_price).toLocaleString()}
                            </p>
                        </div>
                        <div className="w-12 h-12 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 group-hover:bg-emerald-600 dark:group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500 shadow-sm">
                            <ArrowUpRight size={24} strokeWidth={2.5} />
                        </div>
                    </div>
                </div>
            </Link>
        </Card>
    );
}
