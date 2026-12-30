import CodeBlock from "@/components/guides/code_block";
import MarkdownContent from "@/components/shared/markdown_content";
import { getGuides } from "@/lib/guides";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface GuidePageProps {
  params: Promise<{ slug: string }>;
}

// Every guide is rendered while building. Any other address is a 404.
export const dynamicParams = false;

export const generateStaticParams = async () =>
  (await getGuides()).map(({ slug }) => ({ slug }));

const findGuide = async ({ params }: GuidePageProps) => {
  const { slug } = await params;
  const guide = (await getGuides()).find((g) => g.slug === slug);
  if (!guide) notFound();
  return guide;
};

export const generateMetadata = async (
  props: GuidePageProps,
): Promise<Metadata> => {
  const { title, summary } = await findGuide(props);
  return { title, description: summary };
};

const GuidePage = async (props: GuidePageProps) => {
  const { content } = await findGuide(props);

  return (
    <main className="pb-16">
      <MarkdownContent
        components={{ pre: CodeBlock }}
        className="space-y-4 wrap-break-word! [&_h1]:font-mono [&_h1]:text-3xl [&_h2]:border-b [&_h2]:pt-8 [&_h2]:pb-2 [&_h2]:font-mono [&_h2]:text-xl [&_h3]:pt-4 [&_h3]:text-lg [&_li]:my-1"
      >
        {content}
      </MarkdownContent>
    </main>
  );
};

export default GuidePage;
