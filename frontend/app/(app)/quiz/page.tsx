import { Suspense } from "react";
import type { Metadata } from "next";
import { QuizView } from "@/components/quiz/QuizView";

export const metadata: Metadata = {
  title: "DP-600 & DP-700 practice quiz",
  description:
    "Practice for the Microsoft Fabric DP-600 and DP-700 certifications with original questions linked to Microsoft Learn, or AI-generated quizzes.",
};

export default function QuizPage() {
  return (
    <Suspense fallback={null}>
      <QuizView />
    </Suspense>
  );
}
