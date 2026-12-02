"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  SubjectPrediction,
  getSubjectsForStream,
  getP1MaxTotal,
  normalizeStream,
  parseIntSafe,
  getCombinedTotal,
  getGradeLabel,
  getAplusTarget,
  getPassTarget,
  getPredictorPath,
  TargetResult,
} from "@/lib/predictor/calculations";

const Background3D = dynamic(
  () => import("@/components/predictor/Background3D"),
  { ssr: false }
);

function getGradeBadgeColor(label: string): string {
  switch (label) {
    case "A+": return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "A": return "bg-green-50 text-green-700 border border-green-200";
    case "B+": return "bg-blue-50 text-blue-700 border border-blue-200";
    case "B": return "bg-indigo-50 text-indigo-700 border border-indigo-200";
    case "C+": return "bg-yellow-50 text-yellow-700 border border-yellow-200";
    case "C": return "bg-orange-50 text-orange-700 border border-orange-200";
    case "D+": return "bg-amber-50 text-amber-700 border border-amber-200";
    default: return "bg-red-50 text-red-700 border border-red-200";
  }
}

function TargetBadge({ target, goalLabel }: { target: TargetResult; goalLabel: "Pass" | "A+" }) {
  switch (target.status) {
    case "guaranteed":
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
          ✓ {goalLabel} Secured
        </span>
      );
    case "ok":
      return (
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-100">
            Need {target.needed}/{target.maxTe}
          </span>
          <div className="text-[9px] text-slate-400 text-center">for {goalLabel}</div>
        </div>
      );
    case "hard":
      return (
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
            ⚡ {target.needed}/{target.maxTe}
          </span>
          <div className="text-[9px] text-amber-500 text-center font-semibold">Challenging</div>
        </div>
      );
    case "risk":
      return (
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold bg-red-50 text-red-700 border border-red-200">
            ⚠ {target.needed}/{target.maxTe}
          </span>
          <div className="text-[9px] text-red-500 text-center font-bold">RISKY — Full marks!</div>
        </div>
      );
    case "impossible":
      return (
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold bg-slate-100 text-slate-500 border border-slate-200">
            ✕ Not possible
          </span>
          <div className="text-[9px] text-slate-400 text-center">{goalLabel} not reachable</div>
        </div>
      );
  }
}

function PlusTwoPredictorResultsContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const userName = searchParams.get("name") || "Student";
  const stream = normalizeStream(searchParams.get("stream"));
  const [savedToDb, setSavedToDb] = useState(false);

  const [subjects, setSubjects] = useState<SubjectPrediction[]>(() =>
    getSubjectsForStream(stream)
  );
  const [p2TeInputs, setP2TeInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(getSubjectsForStream(stream).map((s) => [s.code, String(s.p2te)]))
  );

  // Load marks from query params on mount or stream change
  useEffect(() => {
    const streamSubjects = getSubjectsForStream(stream);
    setSubjects(
      streamSubjects.map((sub) => ({
        ...sub,
        p1te: parseIntSafe(searchParams.get(`p1_${sub.code}_te`), sub.p1te),
        p1ce: parseIntSafe(searchParams.get(`p1_${sub.code}_ce`), sub.p1ce),
      }))
    );
    setP2TeInputs(
      Object.fromEntries(streamSubjects.map((s) => [s.code, String(s.p2te)]))
    );
  }, [searchParams, stream]);

  // Auto-save submission once per unique result page visit
  useEffect(() => {
    const pageId = Array.isArray(params?.id) ? params.id[0] : params?.id;
    if (!pageId) return;

    const sessionKey = `predictor_saved_${pageId}`;
    if (typeof window !== "undefined" && sessionStorage.getItem(sessionKey)) return;
    if (savedToDb) return;

    const name = searchParams.get("name") || "";
    const phone = searchParams.get("phone") || "";
    const district = searchParams.get("district") || "";

    if (!name || !phone) return;

    const streamSubjects = getSubjectsForStream(stream);
    const marks: Record<string, { p1te: number; p1ce: number }> = {};
    for (const sub of streamSubjects) {
      const te = searchParams.get(`p1_${sub.code}_te`);
      const ce = searchParams.get(`p1_${sub.code}_ce`);
      if (te !== null && ce !== null) {
        marks[sub.code] = {
          p1te: parseIntSafe(te, 0),
          p1ce: parseIntSafe(ce, 20),
        };
      }
    }

    if (Object.keys(marks).length === 0) return;

    setSavedToDb(true);
    fetch("/api/predictor/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, district, stream, marks }),
    })
      .then((res) => {
        if (res.ok) {
          if (typeof window !== "undefined") {
            sessionStorage.setItem(sessionKey, "1");
          }
        } else {
          console.error("[predictor] Save failed with status:", res.status);
          setSavedToDb(false);
        }
      })
      .catch((err) => {
        console.error("[predictor] Save network error:", err);
        setSavedToDb(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleP2TeInputChange = (code: string, isPractical: boolean, rawValue: string) => {
    if (rawValue === "") {
      setP2TeInputs((prev) => ({ ...prev, [code]: "" }));
      setSubjects((prev) =>
        prev.map((sub) => (sub.code === code ? { ...sub, p2te: 0 } : sub))
      );
      return;
    }

    const parsed = Number.parseInt(rawValue, 10);
    if (!Number.isFinite(parsed)) return;

    const maxTe = isPractical ? 60 : 80;
    const clamped = Math.min(Math.max(0, parsed), maxTe);
    setP2TeInputs((prev) => ({ ...prev, [code]: String(clamped) }));
    setSubjects((prev) =>
      prev.map((sub) => (sub.code === code ? { ...sub, p2te: clamped } : sub))
    );
  };

  const handleP2TeBlur = (code: string) => {
    setP2TeInputs((prev) => {
      if (prev[code] === "") {
        return { ...prev, [code]: "0" };
      }
      return prev;
    });
  };

  const p1Total = subjects.reduce((sum, sub) => sum + sub.p1ce + sub.p1te, 0);
  const p1MaxTotal = getP1MaxTotal(subjects);
  const p1Percentage = ((p1Total / p1MaxTotal) * 100).toFixed(1);

  return (
    <div className="min-h-screen relative py-12 px-4 sm:px-6 lg:px-8 font-sans text-slate-800 overflow-x-hidden">
      <Background3D />

      <div className="max-w-5xl mx-auto space-y-8 relative z-10">
        {/* Top Header Navigation */}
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
          <Link
            href={getPredictorPath("/")}
            className="text-xs bg-white/70 hover:bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl text-slate-700 transition shadow-sm"
          >
            ← Back
          </Link>
        </div>

        {/* Top Header Card */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/70 backdrop-blur-xl border border-white/80 rounded-3xl p-8 text-center space-y-3 shadow-[0_8px_32px_0_rgba(124,58,237,0.06)]"
        >
          <div className="text-slate-400 font-medium uppercase tracking-wider text-xs">Your Plus One Percentage</div>
          <div className="text-5xl font-black text-[#5f2ea8] drop-shadow-sm">
            {p1Percentage}%
          </div>
          <div className="text-sm text-slate-500">{p1Total} / {p1MaxTotal} marks</div>
        </motion.div>

        {/* Results Body Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white/75 backdrop-blur-xl border border-white/80 rounded-3xl p-6 md:p-8 space-y-6 shadow-[0_8px_32px_0_rgba(124,58,237,0.06)]"
        >
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-800">
              {userName}, here&apos;s your <span className="text-[#5f2ea8] font-extrabold">Plus Two Mark Prediction</span>
            </h1>
            <p className="text-xs text-slate-400">CHANGE PLUS TWO TE MARKS TO SEE PREDICTED GRADES, PASS TARGETS &amp; A+ TARGETS</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold text-xs uppercase">
                  <th className="py-4">Subject</th>
                  <th className="py-4">CE</th>
                  <th className="py-4">PE</th>
                  <th className="py-4">TE (Predict)</th>
                  <th className="py-4">Total</th>
                  <th className="py-4 text-center">Grade</th>
                  <th className="py-4 text-center">Pass Target</th>
                  <th className="py-4 text-center">A+ Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {subjects.map((sub, index) => {
                  const total = getCombinedTotal(sub);
                  const gradeLabel = getGradeLabel(total);
                  const maxTe = sub.isPractical ? 60 : 80;
                  const passTarget = getPassTarget(sub);
                  const aplus = getAplusTarget(sub);

                  return (
                    <motion.tr
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 0.1 * index }}
                      key={sub.code}
                      className="hover:bg-slate-50/50 transition"
                    >
                      <td className="py-4 font-semibold text-slate-800">
                        <div className="text-sm font-black text-slate-800">{sub.name}</div>
                        <div className="flex flex-col gap-0.5 mt-1 font-normal text-[10px]">
                          <div className="text-slate-500">
                            <span className="font-semibold text-slate-600">Plus One:</span> TE {sub.p1te}/{maxTe} · CE {sub.p1ce}/20
                          </div>
                          <div className="text-purple-600">
                            <span className="font-semibold text-purple-700">Plus Two:</span> CE {sub.p2ce}/20 {sub.isPractical && `· Lab ${sub.p2pe}/40`} · Pass {passTarget.status === "impossible" ? "—" : `${passTarget.needed}/${maxTe}`} · A+ {aplus.status === "impossible" ? "—" : `${aplus.needed}/${maxTe}`}
                          </div>
                        </div>
                      </td>
                      <td className="py-4">{sub.p2ce}</td>
                      <td className="py-4 text-slate-400">{sub.isPractical ? sub.p2pe : "—"}</td>
                      <td className="py-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max={maxTe}
                            value={p2TeInputs[sub.code] ?? String(sub.p2te)}
                            onChange={(e) => handleP2TeInputChange(sub.code, sub.isPractical, e.target.value)}
                            onBlur={() => handleP2TeBlur(sub.code)}
                            className="w-16 p-1.5 bg-white border border-slate-200 rounded-lg text-center focus:ring-2 focus:ring-[#5f2ea8] focus:border-transparent text-slate-800 transition focus:outline-none shadow-sm"
                          />
                          <span className="text-xs text-slate-400">/ {maxTe}</span>
                        </div>
                      </td>
                      <td className="py-4 font-bold text-slate-800">{total}</td>
                      <td className="py-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getGradeBadgeColor(gradeLabel)}`}>
                          {gradeLabel}
                        </span>
                      </td>
                      <td className="py-4 text-center">
                        <TargetBadge target={passTarget} goalLabel="Pass" />
                      </td>
                      <td className="py-4 text-center">
                        <TargetBadge target={aplus} goalLabel="A+" />
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Action Buttons */}
          <div className="mt-6">
            <button
              onClick={() => {
                const randomId = Math.random().toString(36).substring(2, 10);
                const query = new URLSearchParams();
                query.set("name", userName);

                searchParams.forEach((val, key) => {
                  if (!key.startsWith("p1_") && key !== "name") {
                    query.set(key, val);
                  }
                });

                subjects.forEach((sub) => {
                  query.set(`p1_${sub.code}_te`, sub.p1te.toString());
                  query.set(`p1_${sub.code}_ce`, sub.p1ce.toString());
                  query.set(`p2_${sub.code}_te`, sub.p2te.toString());
                });

                router.push(`${getPredictorPath(`/summary/${randomId}`)}?${query.toString()}`);
              }}
              className="w-full py-4 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-extrabold rounded-2xl transition shadow-lg shadow-purple-500/15 text-sm tracking-wider cursor-pointer text-center"
            >
              Get personalized summary →
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function PlusTwoPredictorResults() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-slate-50 font-sans text-slate-400">
        Loading prediction results...
      </div>
    }>
      <PlusTwoPredictorResultsContent />
    </Suspense>
  );
}
