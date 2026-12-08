import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PlatformsExplorer from "./PlatformsExplorer";

export const metadata: Metadata = {
  title: "Platforms",
  description:
    "Browse platforms built around AI training, model evaluation, data annotation, and specialist remote work.",
  alternates: { canonical: "/platforms" },
};

export default function PlatformsPage() {
  return (
    <>
      <Navbar />
      <PlatformsExplorer />
      <Footer />
    </>
  );
}
