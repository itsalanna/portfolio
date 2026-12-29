import { notFound } from "next/navigation";
import CaseStudyScroll from "@/components/CaseStudyScroll";
import { loadFiles } from "@/lib/content";

export const metadata = { title: "References — Alanna’s Portfolio" };

export default function References() {
  const all = loadFiles();
  const doc = all.find((x) => x.slug === "references");
  if (!doc) notFound();
  const others = all
    .filter((f) => f.slug !== "references" && !f.comingSoon)
    .map((f) => ({ title: f.title, href: f.route }));
  return <CaseStudyScroll doc={doc} variant="page" others={others} />;
}
