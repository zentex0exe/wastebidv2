"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { Package, DollarSign, Clock, MapPin, Tag, AlignLeft, Image as ImageIcon, Sparkles, ArrowRight, CheckCircle2, Scale } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/app/components/ui/Button';
import { Card } from '@/app/components/ui/Card';
import { Input, TextArea } from '@/app/components/ui/Input';
import { useModal } from '@/app/components/providers/ModalProvider';

const LocationPickerMap = dynamic(() => import('../../components/LocationPickerMap'), {
    ssr: false,
    loading: () => (
        <div className="h-[300px] w-full bg-slate-50 dark:bg-slate-800 animate-pulse rounded-[24px] flex flex-col items-center justify-center text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700">
            <MapPin className="mb-2 w-6 h-6 text-slate-300 dark:text-slate-600" />
            Loading Premium Map...
        </div>
    ),
});

const CATEGORIES = ["Metal", "Plastic", "Paper", "Electronic", "Other"];

export default function CreateListingPage() {
    const router = useRouter();
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const { showAlert, showConfirm } = useModal();

    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    const [coords, setCoords] = useState<{ lat: number, lng: number } | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        category: 'Metal',
        location: '',
        starting_price: '',
        min_increment: '',
        buy_it_now_price: '',
        end_time: '',
        weight: '',
        contact_info: '',
    });

    useEffect(() => {
        try {
            const saved = localStorage.getItem('wastebid_user');
            if (saved) {
                const user = JSON.parse(saved);
                if (user.role !== 'owner') {
                    router.push('/');
                } else {
                    setCurrentUser(user);
                }
            } else {
                router.push('/auth/login');
            }
        } catch (e) {
            router.push('/auth/login');
        }
    }, [router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleMapChange = async (newCoords: { lat: number; lng: number }) => {
        setCoords(newCoords);
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${newCoords.lat}&lon=${newCoords.lng}&accept-language=th`);
            const data = await res.json();
            if (data.address) {
                const a = data.address;
                const addressParts = [
                    a.house_number || a.building || '',
                    a.road ? `ถ.${a.road}` : '',
                    a.suburb || a.subdistrict || a.village || '',
                    a.city_district || a.district || '',
                    a.province || a.city || '',
                    a.postcode || ''
                ].filter(p => p !== '');
                setFormData(prev => ({ ...prev, location: addressParts.join(' ') || data.display_name }));
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) return;
        if (!coords) return showAlert({ title: "แจ้งเตือน", message: "📍 กรุณาปักหมุดตำแหน่งนัดรับบนแผนที่", type: 'error' });

        const endTimestamp = new Date(formData.end_time).getTime();
        const nowTimestamp = new Date().getTime();
        if (endTimestamp <= nowTimestamp) {
            return showAlert({ title: "แจ้งเตือน", message: "⏰ วันเวลาสิ้นสุดประมูลต้องเป็นเวลาในอนาคตเท่านั้น", type: 'error' });
        }

        showConfirm({
            title: "ยืนยันการลงประมูล",
            message: "ตรวจสอบข้อมูลให้ถูกต้องครบถ้วน คุณต้องการลงประมูลสินค้านี้ใช่หรือไม่?",
            confirmText: "ลงประมูล",
            onConfirm: async () => {
                setLoading(true);

                let imageUrl = "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?q=80&w=800";

                if (imageFile) {
                    const fileName = `listing_${Date.now()}_${Math.random()}.${imageFile.name.split('.').pop()}`;
                    const bucket = 'avatars';
                    const { data: uploadData, error: uploadError } = await supabase.storage.from(bucket).upload(`listings/${fileName}`, imageFile);

                    if (!uploadError) {
                        const { data } = supabase.storage.from(bucket).getPublicUrl(`listings/${fileName}`);
                        imageUrl = data.publicUrl;
                    } else {
                        console.error("Upload Error:", uploadError);
                    }
                }

                let finalDescription = formData.description;
                if (formData.weight) finalDescription = `น้ำหนักประเมิน: ${formData.weight} kg\n\n${finalDescription}`;
                if (formData.contact_info) finalDescription = `${finalDescription}\n\n ข้อมูลติดต่อ \n${formData.contact_info}`;

                const newListing = {
                    owner_id: currentUser.id,
                    title: formData.title,
                    description: finalDescription,
                    category: formData.category,
                    location: formData.location,
                    lat: coords.lat,
                    lng: coords.lng,
                    start_price: parseFloat(formData.starting_price),
                    current_price: parseFloat(formData.starting_price),
                    min_increment: parseFloat(formData.min_increment),
                    buy_it_now_price: formData.buy_it_now_price ? parseFloat(formData.buy_it_now_price) : null,
                    end_time: new Date(formData.end_time).toISOString(),
                    status: 'open',
                    version: 1,
                    image_urls: [imageUrl],
                };

                const { data, error } = await supabase.from('waste_listings').insert([newListing]).select().single();

                setLoading(false);
                if (error) {
                    showAlert({ title: "เกิดข้อผิดพลาด", message: error.message, type: 'error' });
                } else {
                    setSuccess(true);
                    setTimeout(() => {
                        router.push(`/listings/${data.id}`);
                    }, 1500);
                }
            }
        });
    };

    if (success) {
        return (
            <div className="min-h-screen bg-[#FAFAFA] dark:bg-slate-950 flex flex-col items-center justify-center transition-colors duration-500">
                <Card className="p-12 text-center max-w-sm">
                    <CheckCircle2 size={80} className="text-emerald-500 dark:text-emerald-400 mx-auto mb-6" />
                    <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">Listing Created!</h2>
                    <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed">Your asset is now live on the marketplace.</p>
                </Card>
            </div>
        );
    }

    return (
        <div className="bg-[#FAFAFA] dark:bg-slate-950 min-h-screen pt-42 pb-60 px-6 md:px-12 transition-colors duration-500">
            <div className="max-w-7xl mx-auto">

                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
                    <h1 className="text-5xl md:text-6xl lg:text-7xl font-black text-slate-950 dark:text-white tracking-tight leading-[1.1]">
                        Sell your <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500 text-6xl md:text-7xl lg:text-8xl">Materials.</span>
                    </h1>
                </motion.div>

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
                        <div className="lg:col-span-8 space-y-16">
                            <Card className="p-10 md:p-14 rounded-[40px] border-slate-100/50 dark:border-slate-800/50 shadow-sm">
                                <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-10 flex items-center gap-4">
                                    <Package className="text-emerald-500 w-8 h-8" /> Basic Information
                                </h3>
                                <div className="space-y-10">
                                    <Input
                                        label="Listing Title"
                                        name="title"
                                        value={formData.title}
                                        onChange={handleChange}
                                        required
                                        placeholder="e.g., 500kg of Recycled Copper Wire"
                                        icon={<Tag size={20} />}
                                    />

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-2 w-full">
                                            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest pl-1">Category</label>
                                            <div className="relative">
                                                <select name="category" value={formData.category} onChange={handleChange} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-4 px-4 transition-all outline-none focus:bg-white dark:focus:bg-slate-800 focus:ring-4 ring-emerald-50 dark:ring-emerald-900/30 focus:border-emerald-500 text-slate-900 dark:text-white font-medium">
                                                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <Input
                                            label="Estimated Weight (kg)"
                                            name="weight"
                                            type="number"
                                            value={formData.weight}
                                            onChange={handleChange}
                                            required
                                            placeholder="e.g., 500"
                                            icon={<Scale size={20} />}
                                        />
                                    </div>

                                    <Input
                                        label="Location Text"
                                        name="location"
                                        value={formData.location}
                                        onChange={handleChange}
                                        required
                                        placeholder="Auto-filled from map..."
                                        icon={<MapPin size={20} />}
                                    />

                                    <div className="space-y-3">
                                        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest pl-1 flex justify-between items-center">
                                            <span>Pin Location</span>
                                            {!coords && <span className="text-rose-500 font-black">* Required</span>}
                                        </label>
                                        <div className="rounded-[32px] overflow-hidden border border-slate-200 dark:border-slate-700 shadow-inner relative z-0">
                                            <LocationPickerMap value={coords} onChange={handleMapChange} />
                                        </div>
                                    </div>

                                    <TextArea
                                        label="Description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        required
                                        rows={4}
                                        placeholder="Describe the material quality, quantity, and pickup conditions..."
                                        icon={<AlignLeft size={20} />}
                                    />

                                    <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
                                        <Input
                                            label="Contact Information"
                                            name="contact_info"
                                            value={formData.contact_info}
                                            onChange={handleChange}
                                            required
                                            placeholder="Phone number, Line ID, or Facebook..."
                                            icon={<Tag size={20} className="text-emerald-500" />}
                                        />
                                        <p className="mt-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">
                                            This will be shown to potential bidders
                                        </p>
                                    </div>
                                </div>
                            </Card>

                            <Card className="p-10 md:p-14 rounded-[40px] border-slate-100/50 dark:border-slate-800/50 shadow-sm">
                                <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-10 flex items-center gap-4">
                                    <DollarSign className="text-emerald-500 w-8 h-8" /> Pricing & Auction Rules
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <Input
                                        type="number"
                                        label="Starting Price (฿)"
                                        name="starting_price"
                                        value={formData.starting_price}
                                        onChange={handleChange}
                                        required
                                        placeholder="0.00"
                                        className="font-black text-2xl"
                                    />
                                    <Input
                                        type="number"
                                        label="Min. Increment (฿)"
                                        name="min_increment"
                                        value={formData.min_increment}
                                        onChange={handleChange}
                                        required
                                        placeholder="100.00"
                                        className="font-black text-2xl"
                                    />
                                    <Input
                                        type="number"
                                        label="Buy It Now Price (฿) (Optional)"
                                        name="buy_it_now_price"
                                        value={formData.buy_it_now_price}
                                        onChange={handleChange}
                                        placeholder="0.00"
                                        className="font-black text-2xl text-amber-500"
                                    />
                                    <Input
                                        type="datetime-local"
                                        label="End Time"
                                        name="end_time"
                                        value={formData.end_time}
                                        onChange={handleChange}
                                        required
                                        min={new Date().toISOString().slice(0, 16)}
                                        icon={<Clock size={20} />}
                                    />
                                </div>
                            </Card>
                        </div>

                        <div className="lg:col-span-4 space-y-12 relative">
                            <div className="sticky top-40 space-y-12">
                                <div className="bg-slate-950 p-10 rounded-[48px] text-white shadow-2xl relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
                                    <h3 className="text-2xl font-extrabold mb-8 flex items-center gap-4">
                                        <ImageIcon className="text-emerald-400 w-6 h-6" /> Media
                                    </h3>

                                    <label className="border-2 border-dashed border-white/20 rounded-3xl p-8 flex flex-col items-center justify-center text-center bg-white/5 hover:bg-white/10 transition-colors cursor-pointer group relative overflow-hidden min-h-[200px]">
                                        {imagePreview ? (
                                            <>
                                                <img src={imagePreview} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity" />
                                                <div className="relative z-10 flex flex-col items-center">
                                                    <div className="w-14 h-14 bg-slate-900/80 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform backdrop-blur-md">
                                                        <ImageIcon className="text-white w-6 h-6" />
                                                    </div>
                                                    <p className="font-bold text-sm mb-1 drop-shadow-md">Change Image</p>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform relative z-10">
                                                    <Sparkles className="text-emerald-400 w-6 h-6" />
                                                </div>
                                                <p className="font-bold text-sm mb-1 relative z-10">Upload Image</p>
                                                <p className="text-xs text-slate-400 relative z-10">PNG, JPG up to 5MB</p>
                                            </>
                                        )}
                                        <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                                    </label>
                                </div>

                                <Button
                                    type="submit"
                                    loading={loading}
                                    variant="emerald"
                                    size="xl"
                                    className="w-full"
                                    rightIcon={<ArrowRight className="group-hover:translate-x-2 transition-transform" />}
                                >
                                    Publish Listing
                                </Button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}