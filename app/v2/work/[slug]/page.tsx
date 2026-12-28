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
  const doc = loadFiles().find((x) => x.slug === slug && x.compartment === "work");
  if (!doc) notFound();
  return <CaseStudyScroll doc={doc} />;
}
