import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SmartUp Plus Two Mark Predictor — Check A+ & Pass Targets",
  description:
    "Enter your Plus One marks to calculate the exact Plus Two Theory Exam marks needed to pass and score A+ in every subject.",
  openGraph: {
    title: "SmartUp Plus Two Mark Predictor",
    description:
      "Calculate your Plus Two pass & A+ target marks from your Plus One result.",
    type: "website",
  },
};

export default function PlusTwoPredictorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
