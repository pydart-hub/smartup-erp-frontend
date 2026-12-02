export type StreamType = "Science" | "Commerce" | "Humanities";

export interface SubjectPrediction {
  code: string;
  name: string;
  isPractical: boolean;
  p1ce: number;
  p1te: number;
  p2ce: number;
  p2pe: number;
  p2te: number;
}

export type TargetStatus = "guaranteed" | "ok" | "hard" | "risk" | "impossible";

export interface TargetResult {
  needed: number;
  maxTe: number;
  status: TargetStatus;
}

export const STREAM_SUBJECTS: Record<StreamType, SubjectPrediction[]> = {
  Science: [
    { code: "ENG", name: "English", isPractical: false, p1ce: 20, p1te: 45, p2ce: 20, p2pe: 0, p2te: 80 },
    { code: "MAL", name: "Malayalam / Language", isPractical: false, p1ce: 20, p1te: 65, p2ce: 20, p2pe: 0, p2te: 75 },
    { code: "PHY", name: "Physics", isPractical: true, p1ce: 20, p1te: 25, p2ce: 20, p2pe: 40, p2te: 60 },
    { code: "CHE", name: "Chemistry", isPractical: true, p1ce: 20, p1te: 45, p2ce: 20, p2pe: 40, p2te: 55 },
    { code: "MAT", name: "Mathematics", isPractical: true, p1ce: 20, p1te: 45, p2ce: 20, p2pe: 40, p2te: 55 },
    { code: "CSC", name: "Computer Science / Bio", isPractical: true, p1ce: 20, p1te: 45, p2ce: 20, p2pe: 40, p2te: 55 },
  ],
  Commerce: [
    { code: "ENG", name: "English", isPractical: false, p1ce: 20, p1te: 45, p2ce: 20, p2pe: 0, p2te: 80 },
    { code: "MAL", name: "Malayalam / Language", isPractical: false, p1ce: 20, p1te: 65, p2ce: 20, p2pe: 0, p2te: 75 },
    { code: "BST", name: "Business Studies", isPractical: false, p1ce: 20, p1te: 55, p2ce: 20, p2pe: 0, p2te: 75 },
    { code: "ACC", name: "Accountancy (with CA)", isPractical: true, p1ce: 20, p1te: 45, p2ce: 20, p2pe: 40, p2te: 55 },
    { code: "ECO", name: "Economics", isPractical: false, p1ce: 20, p1te: 55, p2ce: 20, p2pe: 0, p2te: 75 },
    { code: "CA", name: "Computer Application", isPractical: true, p1ce: 20, p1te: 45, p2ce: 20, p2pe: 40, p2te: 55 },
  ],
  Humanities: [
    { code: "ENG", name: "English", isPractical: false, p1ce: 20, p1te: 45, p2ce: 20, p2pe: 0, p2te: 80 },
    { code: "MAL", name: "Malayalam / Language", isPractical: false, p1ce: 20, p1te: 65, p2ce: 20, p2pe: 0, p2te: 75 },
    { code: "HIS", name: "History", isPractical: false, p1ce: 20, p1te: 55, p2ce: 20, p2pe: 0, p2te: 75 },
    { code: "ECO", name: "Economics", isPractical: false, p1ce: 20, p1te: 55, p2ce: 20, p2pe: 0, p2te: 75 },
    { code: "POL", name: "Political Science", isPractical: false, p1ce: 20, p1te: 55, p2ce: 20, p2pe: 0, p2te: 75 },
    { code: "SOC", name: "Sociology / Optional", isPractical: false, p1ce: 20, p1te: 55, p2ce: 20, p2pe: 0, p2te: 75 },
  ],
};

export const ALL_SUBJECT_LABELS: Record<string, string> = {
  ENG: "English",
  MAL: "Malayalam / Language",
  PHY: "Physics",
  CHE: "Chemistry",
  MAT: "Mathematics",
  CSC: "Computer Science / Bio",
  BST: "Business Studies",
  ACC: "Accountancy (with CA)",
  ECO: "Economics",
  CA: "Computer Application",
  HIS: "History",
  POL: "Political Science",
  SOC: "Sociology / Optional",
};

export function normalizeStream(stream: string | null | undefined): StreamType {
  if (stream === "Commerce" || stream === "Humanities" || stream === "Science") {
    return stream;
  }
  return "Science";
}

export function getSubjectsForStream(stream: string | null | undefined): SubjectPrediction[] {
  const key = normalizeStream(stream);
  return STREAM_SUBJECTS[key].map((sub) => ({ ...sub }));
}

export function getP1MaxTotal(subjects: SubjectPrediction[]): number {
  return subjects.reduce((sum, sub) => sum + (sub.isPractical ? 80 : 100), 0);
}

export function parseIntSafe(value: string | null, fallback: number): number {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getCombinedTotal(sub: SubjectPrediction): number {
  return sub.p1ce + sub.p1te + sub.p2ce + sub.p2pe + sub.p2te;
}

export function getGradeLabel(total: number): string {
  if (total >= 180) return "A+";
  if (total >= 160) return "A";
  if (total >= 140) return "B+";
  if (total >= 120) return "B";
  if (total >= 100) return "C+";
  if (total >= 80) return "C";
  if (total >= 60) return "D+";
  return "D";
}

function classifyTarget(needed: number, maxTe: number): TargetResult {
  if (needed <= 0) return { needed: 0, maxTe, status: "guaranteed" };
  if (needed > maxTe) return { needed, maxTe, status: "impossible" };
  if (needed === maxTe) return { needed, maxTe, status: "risk" };
  if (needed >= maxTe * 0.85) return { needed, maxTe, status: "hard" };
  return { needed, maxTe, status: "ok" };
}

/**
 * Minimum Plus Two TE needed to achieve A+ (180/200 combined).
 */
export function getAplusTarget(sub: SubjectPrediction): TargetResult {
  const maxTe = sub.isPractical ? 60 : 80;
  const fixedTotal = sub.p1ce + sub.p1te + sub.p2ce + sub.p2pe;
  const needed = 180 - fixedTotal;
  return classifyTarget(needed, maxTe);
}

/**
 * Minimum Plus Two TE needed to pass under Kerala DHSE rules:
 * - At least 30% combined (60/200 across P1 + P2)
 * - At least 30% combined TE (36/120 for practical subjects, 48/160 for non-practical)
 */
export function getPassTarget(sub: SubjectPrediction): TargetResult {
  const maxTe = sub.isPractical ? 60 : 80;
  const fixedTotal = sub.p1ce + sub.p1te + sub.p2ce + sub.p2pe;
  const neededForCombined = 60 - fixedTotal;
  const minTotalTe = sub.isPractical ? 36 : 48;
  const neededForTe = minTotalTe - sub.p1te;
  const needed = Math.max(neededForCombined, neededForTe);
  return classifyTarget(needed, maxTe);
}

/**
 * Returns clean paths on the predictor.* subdomain (e.g. /mark-entry)
 * and prefixed paths on the main ERP domain (e.g. /plus-two-predictor/mark-entry).
 */
export function getPredictorPath(subPath: string): string {
  const normalized = subPath.startsWith("/") ? subPath : `/${subPath}`;
  if (typeof window !== "undefined" && window.location.hostname.toLowerCase().startsWith("predictor.")) {
    return normalized === "/" ? "/" : normalized;
  }
  return normalized === "/" ? "/plus-two-predictor" : `/plus-two-predictor${normalized}`;
}
