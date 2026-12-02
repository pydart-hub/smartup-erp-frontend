"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  SubjectPrediction,
  getSubjectsForStream,
  normalizeStream,
  parseIntSafe,
  getCombinedTotal,
  getGradeLabel,
  getAplusTarget,
  getPassTarget,
  getPredictorPath,
} from "@/lib/predictor/calculations";

const Background3D = dynamic(
  () => import("@/components/predictor/Background3D"),
  { ssr: false }
);

function PlusTwoPredictorSummaryContent() {
  const searchParams = useSearchParams();
  const userName = searchParams.get("name") || "Student";
  const stream = normalizeStream(searchParams.get("stream"));
  const [loading, setLoading] = useState(true);

  const [subjects, setSubjects] = useState<SubjectPrediction[]>(() =>
    getSubjectsForStream(stream)
  );

  // Load marks from query params on mount
  useEffect(() => {
    setSubjects(
      getSubjectsForStream(stream).map((sub) => ({
        ...sub,
        p1te: parseIntSafe(searchParams.get(`p1_${sub.code}_te`), sub.p1te),
        p1ce: parseIntSafe(searchParams.get(`p1_${sub.code}_ce`), sub.p1ce),
        p2te: parseIntSafe(searchParams.get(`p2_${sub.code}_te`), sub.p2te),
        p2ce: parseIntSafe(searchParams.get(`p2_${sub.code}_ce`), sub.p2ce),
      }))
    );

    // Simulate analysis loading screen
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, [searchParams, stream]);

  const getGradeStyle = (grade: string) => {
    if (grade === "A+") return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    if (grade === "A") return "bg-emerald-50/50 text-emerald-600 border border-emerald-100";
    if (grade.startsWith("B")) return "bg-blue-50 text-blue-700 border border-blue-200";
    if (grade.startsWith("C")) return "bg-yellow-50 text-yellow-700 border border-yellow-200";
    return "bg-red-50 text-red-700 border border-red-200";
  };

  // Counts
  const totalAPlus = subjects.filter((sub) => getGradeLabel(getCombinedTotal(sub)) === "A+").length;
  const doublePasses = subjects.filter((sub) => {
    const passTarget = getPassTarget(sub);
    return passTarget.status !== "impossible" && sub.p2te >= passTarget.needed;
  }).length;

  // Share functionality
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Summary link copied to clipboard!");
  };

  const handleShareWhatsApp = () => {
    const text = `Hey! Here is my Plus Two Mark Prediction Summary on SmartUp:\n- A+ on target: ${totalAPlus}/6\n- Double Pass: ${doublePasses}/6\nCheck it out here: ${window.location.href}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleHelpWhatsApp = () => {
    const text = `Hi SmartUp! I am ${userName}. I completed the SmartUp Plus Two Grade Predictor. My target is ${totalAPlus}/6 A+. I'd like help from SmartUp to reach my goals!`;
    window.open(`https://wa.me/919656885566?text=${encodeURIComponent(text)}`, "_blank");
  };

  // Loading Screen Overlay
  if (loading) {
    return (
      <div className="min-h-screen relative flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
        <Background3D />
        
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-lg bg-white border border-slate-100 p-8 rounded-3xl shadow-lg flex flex-col items-center justify-center text-center space-y-6"
        >
          <div className="text-[11px] font-bold text-purple-600 uppercase tracking-widest leading-none bg-purple-50 px-3 py-1 rounded-full">
            powered by smartup
          </div>

          <div className="w-24 h-24 relative flex items-center justify-center mt-2">
            <video
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-contain"
            >
              <source src="/logo-look.webm" type="video/webm" />
            </video>
          </div>

          <div className="space-y-2 mt-4">
            <h3 className="text-lg font-black text-slate-800">
              Preparing your personalized summary...
            </h3>
            <p className="text-sm text-slate-400">
              Crunching your marks and your path to A+
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  // Loaded Summary View
  return (
    <div className="min-h-screen relative py-8 px-4 sm:px-6 lg:px-8 font-sans text-slate-800 overflow-x-hidden">
      <Background3D />

      <div className="max-w-2xl mx-auto space-y-6 relative z-10">
        {/* Top Header */}
        <div className="flex justify-between items-center">
          <Link href={getPredictorPath("/")} className="flex items-center gap-2">
            <Image
              src="/smartup-logo-v2.png"
              alt="SmartUp"
              width={30}
              height={30}
              className="object-contain block flex-shrink-0 drop-shadow-sm"
            />
            <span className="text-slate-800 text-md tracking-[0.15em] uppercase leading-none font-black drop-shadow-sm">
              SMART UP
            </span>
          </Link>
          <div className="text-[11px] font-bold text-purple-600 uppercase tracking-widest leading-none bg-purple-50 px-3 py-1.5 rounded-full">
            powered by smartup
          </div>
        </div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white border border-slate-100 p-6 md:p-8 rounded-3xl shadow-xl shadow-purple-500/5 space-y-6"
        >
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400">
              YOUR PERSONALIZED SUMMARY
            </span>
            <h2 className="text-2xl font-black text-slate-800 leading-tight">
              {totalAPlus === 6 
                ? `A clean A+ sweep is within reach, ${userName.toUpperCase()}`
                : `You are on target for success, ${userName.toUpperCase()}`}
            </h2>
          </div>

          {/* Stats Boxes */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-purple-50/40 border border-purple-100 rounded-2xl">
              <div className="text-2xl font-black text-purple-700">{totalAPlus}/6</div>
              <div className="text-xs font-semibold text-purple-600/80">A+ on target</div>
            </div>
            <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl">
              <div className="text-2xl font-black text-emerald-700">{doublePasses}/6</div>
              <div className="text-xs font-semibold text-emerald-600/80">double pass</div>
            </div>
          </div>

          {/* Subject Grid List */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
              Subject by subject
            </h3>
            
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl bg-slate-50/30 overflow-hidden">
              {subjects.map((sub) => {
                const total = getCombinedTotal(sub);
                const grade = getGradeLabel(total);
                const aplus = getAplusTarget(sub);
                const pass = getPassTarget(sub);
                return (
                  <div key={sub.code} className="flex justify-between items-center px-4 py-3 hover:bg-white/40 transition gap-3">
                    <span className="font-extrabold text-sm text-slate-700 flex-shrink-0">{sub.name}</span>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      {/* Pass target badge */}
                      {pass.status === "guaranteed" ? (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">Pass: Secured</span>
                      ) : pass.status === "impossible" ? (
                        <span className="text-[10px] font-bold text-red-500 bg-red-50 border border-red-200 px-2 py-0.5 rounded-lg">Pass: Needs Imp.</span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-lg">Pass: {pass.needed}/{pass.maxTe}</span>
                      )}
                      {/* A+ target badge */}
                      {aplus.status === "guaranteed" && (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">✓ A+ Secured</span>
                      )}
                      {aplus.status === "ok" && (
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-lg">Need {aplus.needed}/{aplus.maxTe} for A+</span>
                      )}
                      {aplus.status === "hard" && (
                        <span className="text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">⚡ Need {aplus.needed}/{aplus.maxTe}</span>
                      )}
                      {aplus.status === "risk" && (
                        <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-lg">⚠ {aplus.needed}/{aplus.maxTe} — RISKY</span>
                      )}
                      {aplus.status === "impossible" && (
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-lg">✕ A+ not reachable</span>
                      )}
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${getGradeStyle(grade)}`}>
                        {grade}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bullet Point Summary Container */}
          <div className="p-5 bg-purple-50/20 border border-purple-100 rounded-2xl space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1.5 text-purple-700 font-extrabold text-sm">
                ✦ {userName.toUpperCase()}'S SUMMARY
              </div>
              <span className="text-[10px] font-bold text-purple-600 uppercase tracking-widest leading-none bg-purple-50 px-2 py-1 rounded-full border border-purple-100">
                {stream}
              </span>
            </div>

            <div className="font-black text-sm text-slate-800 leading-snug">
              {userName}: Staying on Top of Your Plus Two {stream} Aspirations
            </div>

            <ul className="space-y-2.5 text-xs text-slate-600 list-disc pl-4 leading-relaxed">
              {subjects.map((sub) => {
                const aplus = getAplusTarget(sub);
                const pass = getPassTarget(sub);
                const passNote =
                  pass.status === "guaranteed"
                    ? "Pass is already secured."
                    : pass.status === "impossible"
                      ? "Needs Plus One improvement to reach pass marks."
                      : `Minimum ${pass.needed}/${pass.maxTe} in Plus Two TE needed to pass.`;

                let aplusNote = "";
                if (aplus.status === "guaranteed") {
                  aplusNote = "You have already secured A+!";
                } else if (aplus.status === "impossible") {
                  aplusNote = "A+ is not reachable for this subject.";
                } else {
                  const labText = sub.isPractical ? "40 Lab and " : "";
                  const riskText = aplus.status === "risk" ? " It is risky!" : "";
                  aplusNote = `With ${labText}20 CE in Plus Two, you need ${aplus.needed} marks in Plus Two TE for A+.${riskText}`;
                }

                return (
                  <li key={sub.code}>
                    <span className="font-extrabold text-slate-700">{sub.name}</span>: Scored {sub.p1te} in Plus One TE (with {sub.p1ce} CE). {passNote} {aplusNote}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Share Block */}
          <div className="pt-4 border-t border-slate-100 flex flex-col items-center gap-3">
            <span className="text-xs text-slate-400 font-bold">
              Share your forecast with friends
            </span>
            
            <div className="flex w-full gap-3">
              <button
                onClick={handleShareWhatsApp}
                className="flex-1 py-3 bg-[#25d366] hover:bg-[#20ba59] text-white font-extrabold rounded-2xl transition text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-green-500/10"
              >
                Share on WhatsApp
              </button>
              <button
                onClick={handleCopyLink}
                className="flex-1 py-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-2xl transition text-sm cursor-pointer shadow-sm"
              >
                Copy Link
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function PlusTwoPredictorSummary() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50 font-sans text-slate-400">
        Loading summary report...
      </div>
    }>
      <PlusTwoPredictorSummaryContent />
    </Suspense>
  );
}
