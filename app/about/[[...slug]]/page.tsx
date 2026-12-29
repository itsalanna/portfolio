import { notFound } from "next/navigation";
import CaseStudyScroll from "@/components/CaseStudyScroll";
import { loadFiles } from "@/lib/content";

export function generateStaticParams() {
  return [{ slug: [] }];
}
export const dynamicParams = false;
export const metadata = { title: "About & Resume — Alanna’s Portfolio" };

export default function About() {
  const all = loadFiles();
  const doc = all.find((x) => x.compartment === "about");
  if (!doc) notFound();
  const others = all
    .filter((f) => f.compartment !== "about" && !f.comingSoon)
    .map((f) => ({ title: f.title, href: f.route }));
  return <CaseStudyScroll doc={doc} variant="page" others={others} />;
}
