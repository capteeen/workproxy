import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CvTool from "./CvTool";

export const metadata: Metadata = {
  title: "Tailor your CV",
  description:
    "Upload your CV and tailor it for a job or an AI training platform. Real employers, titles, dates, and education stay as you confirm them.",
  alternates: { canonical: "/cv" },
};

export default function CvPage() {
  return (
    <>
      <Navbar />
      <CvTool />
      <Footer />
    </>
  );
}
