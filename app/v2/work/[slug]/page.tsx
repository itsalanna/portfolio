import { notFound } from "next/navigation";
import CaseStudyScroll from "@/components/CaseStudyScroll";
import { loadFiles } from "@/lib/content";

export function generateStaticParams() {
  return loadFiles()
    .filter((f) => f.compartment === "work")
    .map((f) => ({ slug: f.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = loadFiles().find((x) => x.slug === slug);
  return { title: f ? `${f.title} — Alanna’s Portfolio` : "Alanna’s Portfolio" };
}

export default async function V2Work({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const all = loadFiles();
  const doc = all.find((x) => x.slug === slug && x.compartment === "work");
  if (!doc) notFound();
  // every other folder, to pick from in the rail's "+ More pages" menu
  const others = all
    .filter((f) => f.slug !== slug && !f.comingSoon)
    .map((f) => ({ title: f.title, href: f.compartment === "work" ? `/v2/work/${f.slug}` : `/v2/${f.slug}` }));
  return <CaseStudyScroll doc={doc} others={others} indexHref="/v2" />;
}
