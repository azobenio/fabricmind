import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { getExamBankInfo } from "@/lib/examQuestions";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  // Counted on the server so the question bank is not shipped with the home page.
  const practiceQuestionCount =
    getExamBankInfo("DP-600").totalQuestions + getExamBankInfo("DP-700").totalQuestions;

  return <LandingPage practiceQuestionCount={practiceQuestionCount} />;
}
