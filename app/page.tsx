"use client";

import Link from "next/link";
import { motion, Variants } from "framer-motion";
import { ArrowRight, Zap, ShieldCheck, TrendingUp, Search, Building2, MapPin } from "lucide-react";

export default function HomePage() {
  // --- Animation Variants (The "Premium Motion" Logic) ---

  // 1. Container Variants for Staggering Children
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15, // Delay between each child
        delayChildren: 0.3,
      },
    },
  };

  // 2. Individual Item Variants (Fade Up & Scale)
  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 40, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring", // Use spring for natural bounce
        stiffness: 100,
        damping: 15,
        duration: 0.8,
      },
    },
  };

  // 3. Floating Action Bar Animation
  const floatingBarVariants: Variants = {
    hidden: { opacity: 0, y: 50, scale: 0.9 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 120,
        damping: 12,
        delay: 0.8, // Appears last for emphasis
      },
    },
    hover: {
      y: -5, // Subtle float up on hover
      boxShadow: "0 25px 50px -12px rgba(16, 185, 129, 0.25)", // Emerald shadow
      transition: { type: "spring", stiffness: 400, damping: 10 },
    },
  };

  return (
    <main className="min-h-screen bg-white dark:bg-slate-950 text-slate-950 dark:text-white selection:bg-emerald-100 dark:selection:bg-emerald-900/50 overflow-hidden relative transition-colors duration-500">
      {/* Background Graphic Element - Large, Subtle */}
      <div className="absolute top-0 right-0 w-[60%] h-[100vh] bg-[#F7FDF9] dark:bg-slate-900/40 rounded-l-[100px] z-0 pointer-events-none transition-colors duration-500" />

      {/* --- HERO SECTION --- */}
      <motion.section
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="relative pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto z-10"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
          {/* Left Side: Headlines & Text */}
          <div className="md:col-span-8 flex flex-col items-start">
            <motion.div
              variants={itemVariants}
              className="mb-6 flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/50 text-sm font-semibold text-emerald-700 dark:text-emerald-400 shadow-inner"
            >
              <Building2 className="w-4 h-4" />
              <span>THE DIGITAL MARKETPLACE FOR SUSTAINABILITY</span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="text-6xl md:text-8xl font-black tracking-tighter text-slate-950 dark:text-white mb-8 leading-[0.95]"
            >
              Maximize Value. <br />
              <span className="text-emerald-600 dark:text-emerald-400">Eliminate</span> Waste.
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-xl md:text-2xl text-slate-600 dark:text-slate-400 mb-12 max-w-2xl font-normal leading-relaxed"
            >
              WasteBid is the premier auction platform transforming industrial
              by-products into raw resources. Connect, bid, and trade with verified
              global partners instantly.
            </motion.p>
          </div>
        </div>

        {/* --- Dribbble-Style FLOATING ACTION BAR (Logic preserved) --- */}
        <motion.div
          variants={floatingBarVariants}
          whileHover="hover"
          className="absolute left-1/2 -translate-x-1/2 bottom-[-40px] w-[90%] max-w-5xl bg-slate-950 dark:bg-slate-900 rounded-[32px] p-4 flex flex-col md:flex-row items-center gap-4 shadow-2xl shadow-slate-300 dark:shadow-emerald-500/20 border border-transparent dark:border-slate-800"
        >
          {/* Visual Only: Icon & Text */}
          <div className="flex items-center gap-4 text-white flex-1 px-4 border-b md:border-b-0 md:border-r border-slate-700 dark:border-slate-800 pb-4 md:pb-0 w-full md:w-auto">
            <Search className="w-8 h-8 text-emerald-400" />
            <div className="flex flex-col">
              <span className="text-sm text-slate-400 font-medium">Search Materials</span>
              <span className="text-lg font-semibold tracking-tight text-white">Metal, Plastic, Paper...</span>
            </div>
          </div>

          {/* Visual Only: Location Icon & Text */}
          <div className="flex items-center gap-4 text-white flex-1 px-4 border-b md:border-b-0 md:border-r border-slate-700 dark:border-slate-800 pb-4 md:pb-0 w-full md:w-auto">
            <MapPin className="w-8 h-8 text-emerald-400" />
            <div className="flex flex-col">
              <span className="text-sm text-slate-400 font-medium">Location</span>
              <span className="text-lg font-semibold tracking-tight text-white">Global Listings</span>
            </div>
          </div>

          {/* Actual LOGIC BUTTONS */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-center">
            <Link
              href="/marketplace"
              className="px-8 py-5 bg-emerald-600 text-white rounded-2xl font-bold flex items-center gap-2 hover:bg-emerald-500 transition-colors group text-lg"
            >
              Explore Market
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </motion.div>
      </motion.section>


    </main>
  );
}