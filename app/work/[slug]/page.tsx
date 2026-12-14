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

export default function WorkFile() {
  return null; // the persistent Shell in the layout opens the file for this URL
}
