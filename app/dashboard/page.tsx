"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, AlertCircle, ArrowRight, MapPin, Search, TrendingUp, Activity, Package, Trophy } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { motion } from 'framer-motion';
import { Button } from '@/app/components/ui/Button';
import { Card, PremiumCard } from '@/app/components/ui/Card';
import { Input } from '@/app/components/ui/Input';

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('wastebid_user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.error("Failed to parse user from localStorage", e);
    } finally {
      setLoading(false);
    }
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-slate-950 flex items-center justify-center font-sans">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-slate-200 dark:border-slate-800 border-t-emerald-500 rounded-full animate-spin" />
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Loading Workspace</p>
      </div>
    </div>
  );

  if (!user) return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-slate-950 flex flex-col items-center justify-center font-sans px-6">
      <Card className="w-full max-w-md p-12 text-center space-y-6">
        <AlertCircle size={48} className="text-rose-400 mx-auto" />
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">Access Denied</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Please sign in to view your dashboard.</p>
        </div>
        <Button asChild className="w-full">
           <Link href="/auth/login">Sign In Now</Link>
        </Button>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-slate-950 font-sans pb-32 pt-32 transition-colors duration-500">
      <div className="relative z-10">
        {user.role === 'owner' ? <OwnerDashboardView user={user} /> : <BidderDashboardView user={user} />}
      </div>
    </div>
  );
}

// ==========================================================
// 🏭 [VIEW] สำหรับ "ผู้ขาย" (Owner)
// ==========================================================
function OwnerDashboardView({ user }: { user: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchOwnerData = async () => {
      if (!user?.id) return;
      setFetching(true);
      const { data } = await supabase.from('waste_listings').select('*').eq('owner_id', user.id).order('created_at', { ascending: false });
      setItems(data || []);
      setFetching(false);
    };
    fetchOwnerData();
  }, [user.id]);

  const filteredItems = items.filter(item => {
    const isEnded = item.status === 'closed' || item.status === 'cancelled' || new Date(item.end_time) <= new Date();
    if (activeTab === 'active') return !isEnded;
    if (activeTab === 'ended') return isEnded;
    return true;
  });

  const displayItems = filteredItems.filter(i => 
    i.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    i.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalRevenue = items.reduce((acc, curr) => {
    const isEnded = curr.status === 'closed' || curr.status === 'cancelled' || new Date(curr.end_time) <= new Date();
    const hasWinner = curr.current_bidder_id != null; 
    if (isEnded && hasWinner) return acc + Number(curr.current_price);
    return acc;
  }, 0);

  const activeCount = items.filter(i => i.status === 'open' && new Date(i.end_time) > new Date()).length;

  return (
    <main className="max-w-7xl mx-auto px-6 md:px-12">
      <div className="mb-12 space-y-8">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-widest border border-emerald-100 dark:border-emerald-900/50 mb-4">
              <Activity size={14} /> <span>Seller Workspace</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tighter leading-tight">
              Hello, {user.username}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium text-lg">Here's an overview of your marketplace activities.</p>
          </div>
          <Link href="/listings/create" className="shrink-0 w-full md:w-auto">
            <Button variant="emerald" leftIcon={<Plus size={18} />} className="w-full md:w-auto">
              Create Listing
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <Card className="p-6 md:p-8">
            <div className="flex items-center gap-3 mb-4 text-slate-500 dark:text-slate-400">
              <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl"><Package size={20} /></div>
              <span className="text-[11px] font-bold uppercase tracking-widest">Total Listings</span>
            </div>
            <p className="text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tighter">{items.length}</p>
          </Card>
          <Card className="p-6 md:p-8 border-emerald-100 dark:border-emerald-900/50 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 to-teal-50/50 dark:from-emerald-950/20 dark:to-teal-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4 text-emerald-600 dark:text-emerald-400">
                <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl"><Activity size={20} /></div>
                <span className="text-[11px] font-bold uppercase tracking-widest">Active Live</span>
              </div>
              <p className="text-4xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums tracking-tighter">{activeCount}</p>
            </div>
          </Card>
          <Card className="p-6 md:p-8">
            <div className="flex items-center gap-3 mb-4 text-amber-600 dark:text-amber-400">
              <div className="p-2.5 bg-amber-100 dark:bg-amber-900/30 rounded-xl"><Trophy size={20} /></div>
              <span className="text-[11px] font-bold uppercase tracking-widest">Completed</span>
            </div>
            <p className="text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tighter">{items.length - activeCount}</p>
          </Card>
          <Card className="p-6 md:p-8 relative overflow-hidden bg-slate-900 text-white">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4 text-slate-300">
                <div className="p-2.5 bg-white/10 rounded-xl"><TrendingUp size={20} /></div>
                <span className="text-[11px] font-bold uppercase tracking-widest">Total Revenue</span>
              </div>
              <p className="text-4xl font-black text-white tabular-nums tracking-tighter">฿{totalRevenue.toLocaleString()}</p>
            </div>
          </Card>
        </div>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 mb-8">
        <div className="flex p-1.5 rounded-full bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/50 dark:border-slate-700/50 w-full md:w-auto overflow-x-auto no-scrollbar">
          <TabBtn label="All Items" active={activeTab === 'all'} onClick={() => setActiveTab('all')} count={items.length} />
          <TabBtn label="Live Now" active={activeTab === 'active'} onClick={() => setActiveTab('active')} count={activeCount} />
          <TabBtn label="Completed" active={activeTab === 'ended'} onClick={() => setActiveTab('ended')} count={items.length - activeCount} />
        </div>
        <div className="w-full md:w-80">
          <Input 
            icon={<Search size={18} />} 
            placeholder="Search your listings..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {fetching ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-36 rounded-[24px] bg-slate-100 dark:bg-slate-800 animate-pulse border border-slate-200 dark:border-slate-800" />)}
        </div>
      ) : displayItems.length === 0 ? (
        <Card className="text-center py-20">
          <Package size={48} className="text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-xl font-bold text-slate-900 dark:text-white mb-2">No listings found</p>
          <p className="text-slate-500 font-medium">Create a new listing to start selling your materials.</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {displayItems.map((item) => <OwnerAuctionCard key={item.id} item={item} />)}
        </div>
      )}
    </main>
  );
}

// ==========================================================
// 🛒 [VIEW] สำหรับ "ผู้ประมูล" (Bidder)
// ==========================================================
function BidderDashboardView({ user }: { user: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [stats, setStats] = useState({ bids: 0, wins: 0 });

  useEffect(() => {
    const loadStats = async () => {
      const [bidsRes, winsRes] = await Promise.all([
        supabase.from('bid_logs').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('waste_listings').select('*', { count: 'exact', head: true }).in('status', ['closed', 'sold', 'completed']).eq('current_bidder_id', user.id),
      ]);
      setStats({ bids: bidsRes.count ?? 0, wins: winsRes.count ?? 0 });
    };
    loadStats();
  }, [user.id]);

  useEffect(() => {
    const fetchData = async () => {
      setFetching(true);
      const { data: logs } = await supabase.from('bid_logs').select('listing_id').eq('user_id', user.id);
      const ids = [...new Set((logs || []).map((r: any) => r.listing_id))];
      
      if (ids.length === 0) { 
          setItems([]); 
          setFetching(false); 
          return; 
      }
      
      const { data } = await supabase.from('waste_listings').select('*').in('id', ids).order('end_time', { ascending: false });
      setItems(data || []);
      setFetching(false);
    };
    fetchData();
  }, [user.id]);

  const filteredItems = items.filter(item => {
    const isEnded = item.status === 'closed' || item.status === 'sold' || item.status === 'cancelled' || new Date(item.end_time) <= new Date();
    if (activeTab === 'active') return !isEnded;
    if (activeTab === 'ended') return isEnded;
    return true;
  });

  const displayItems = searchQuery.trim() === '' ? filteredItems : filteredItems.filter((i) => 
    i.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    i.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <main className="max-w-7xl mx-auto px-6 md:px-12">
      <div className="mb-12 space-y-8">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase tracking-widest border border-blue-100 dark:border-blue-900/50 mb-4">
              <Package size={14} /> <span>Bidder Portal</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tighter leading-tight">
              Hello, {user.username}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium text-lg">Discover new materials and track your auction activities.</p>
          </div>
          <Link href="/marketplace" className="shrink-0 w-full md:w-auto">
            <Button variant="emerald" leftIcon={<Search size={18} />} className="w-full md:w-auto">
              Explore Market
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
          <Card className="p-6 md:p-8">
            <div className="flex items-center gap-3 mb-4 text-slate-500 dark:text-slate-400">
              <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl"><Activity size={20} /></div>
              <span className="text-[11px] font-bold uppercase tracking-widest">Total Bids Placed</span>
            </div>
            <p className="text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tighter">{stats.bids.toLocaleString()}</p>
          </Card>
          <Card className="p-6 md:p-8 border-blue-100 dark:border-blue-900/50 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-50/50 dark:from-blue-950/20 dark:to-indigo-900/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4 text-blue-600 dark:text-blue-400">
                <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-xl"><Trophy size={20} /></div>
                <span className="text-[11px] font-bold uppercase tracking-widest">Auctions Won</span>
              </div>
              <p className="text-4xl font-black text-blue-600 dark:text-blue-400 tabular-nums tracking-tighter">{stats.wins.toLocaleString()}</p>
            </div>
          </Card>
          <Card className="p-6 md:p-8 relative overflow-hidden bg-slate-900 text-white">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4 text-slate-300">
                <div className="p-2.5 bg-white/10 rounded-xl"><TrendingUp size={20} /></div>
                <span className="text-[11px] font-bold uppercase tracking-widest">Market Status</span>
              </div>
              <p className="text-4xl font-black text-white tabular-nums tracking-tighter">Active</p>
            </div>
          </Card>
        </div>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 mb-8">
        <div className="flex p-1.5 rounded-full bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/50 dark:border-slate-700/50 w-full md:w-auto overflow-x-auto no-scrollbar">
          <TabBtn label="All Bids" active={activeTab === 'all'} onClick={() => setActiveTab('all')} count={items.length} />
          <TabBtn label="Active Bids" active={activeTab === 'active'} onClick={() => setActiveTab('active')} count={items.filter(i => i.status === 'open' && new Date(i.end_time) > new Date()).length} />
          <TabBtn label="Ended" active={activeTab === 'ended'} onClick={() => setActiveTab('ended')} count={items.filter(i => i.status === 'closed' || i.status === 'sold' || i.status === 'cancelled' || new Date(i.end_time) <= new Date()).length} />
        </div>
        <div className="w-full md:w-80">
          <Input 
            icon={<Search size={18} />} 
            placeholder="Search materials..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {fetching ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-36 rounded-[24px] bg-slate-100 dark:bg-slate-800 animate-pulse border border-slate-200 dark:border-slate-800" />)}
        </div>
      ) : displayItems.length === 0 ? (
        <Card className="text-center py-20">
          <Package size={48} className="text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-xl font-bold text-slate-900 dark:text-white mb-2">No items found</p>
          <p className="text-slate-500 font-medium">Try adjusting your search criteria or explore the market later.</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {displayItems.map((item) => <BidderAuctionCard key={item.id} item={item} />)}
        </div>
      )}
    </main>
  );
}

// ==========================================================
// 🎨 Sub-Components
// ==========================================================
function TabBtn({ label, active, onClick, count }: { label: string; active: boolean; onClick: () => void; count?: number; }) {
  return (
    <button onClick={onClick} className={`relative px-6 py-3 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-2 shrink-0 ${active ? 'text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>
      {active && <motion.div layoutId="dashboard-tab" className="absolute inset-0 bg-slate-950 dark:bg-slate-800 rounded-full -z-10" />}
      <span className="relative z-10">{label}</span>
      {count !== undefined && <span className={`relative z-10 tabular-nums text-[9px] px-2 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>{count}</span>}
    </button>
  );
}

function OwnerAuctionCard({ item }: { item: any }) {
  const isEnded = item.status === 'closed' || item.status === 'cancelled' || new Date(item.end_time) <= new Date();
  return (
    <Card className="group p-4 flex flex-col md:flex-row items-center gap-6 transition-all hover:bg-slate-50 dark:hover:bg-slate-900/50">
      <div className="relative w-full md:w-48 h-32 shrink-0 rounded-[20px] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img src={item.image_urls?.[0]} alt="" className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${isEnded ? 'opacity-60 grayscale' : ''}`} />
        <div className={`absolute top-3 left-3 px-2 py-1 rounded-md text-[8px] font-black uppercase tracking-widest backdrop-blur-md ${isEnded ? 'bg-slate-900/80 text-white' : 'bg-white/90 dark:bg-slate-950/90 text-emerald-600 dark:text-emerald-400 border border-white/20 shadow-sm'}`}>
          {item.status === 'cancelled' ? 'Cancelled' : isEnded ? 'Ended' : 'Live Now'}
        </div>
      </div>
      <div className="flex-1 flex flex-col md:flex-row items-start md:items-center justify-between w-full gap-4">
        <div className="flex flex-col gap-1.5 flex-1">
          <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
            <span>{item.category}</span> &bull; <span>{item.location}</span>
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white leading-tight line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-500 transition-colors">{item.title}</h3>
        </div>
        <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto shrink-0 gap-4 md:gap-2">
          <div className="text-left md:text-right">
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Current Bid</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tighter">฿{Number(item.current_price).toLocaleString()}</p>
          </div>
          <Link href={`/listings/${item.id}`}>
            <Button variant="secondary" size="sm" rightIcon={<ArrowRight size={14} />} className="w-auto">
              {isEnded ? 'View Details' : 'Manage'}
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}

function BidderAuctionCard({ item }: { item: any }) {
  const isEnded = item.status === 'closed' || item.status === 'sold' || item.status === 'cancelled' || new Date(item.end_time) <= new Date();
  return (
    <Card className="group p-4 flex flex-col md:flex-row items-center gap-6 transition-all hover:bg-slate-50 dark:hover:bg-slate-900/50">
      <div className="relative w-full md:w-48 h-32 shrink-0 rounded-[20px] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img src={item.image_urls?.[0]} alt="" className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${isEnded ? 'opacity-60 grayscale' : ''}`} />
        <div className={`absolute top-3 left-3 px-2 py-1 rounded-md text-[8px] font-black uppercase tracking-widest backdrop-blur-md ${isEnded ? 'bg-slate-900/80 text-white' : 'bg-white/90 dark:bg-slate-950/90 text-emerald-600 dark:text-emerald-400 border border-white/20 shadow-sm'}`}>
          {item.status === 'cancelled' ? 'Cancelled' : isEnded ? 'Ended' : item.category}
        </div>
      </div>
      <div className="flex-1 flex flex-col md:flex-row items-start md:items-center justify-between w-full gap-4">
        <div className="flex flex-col gap-1.5 flex-1">
          <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
            <MapPin size={12} className="inline" /> {item.location}
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white leading-tight line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-500 transition-colors">{item.title}</h3>
        </div>
        <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto shrink-0 gap-4 md:gap-2">
          <div className="text-left md:text-right">
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Current Bid</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tighter">฿{Number(item.current_price).toLocaleString()}</p>
          </div>
          <Link href={`/listings/${item.id}`}>
            <Button size="sm" variant={isEnded ? 'secondary' : 'emerald'} rightIcon={<ArrowRight size={14} />} className="w-auto">
              {isEnded ? 'View Details' : 'Place Bid'}
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}