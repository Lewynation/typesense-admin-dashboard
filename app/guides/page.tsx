import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getGuides } from "@/lib/guides";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Guides" };

const GuidesPage = async () => {
  const guides = await getGuides();

  return (
    <main className="space-y-4">
      <h1 className="font-mono text-2xl font-bold">Guides</h1>
      {guides.map(({ slug, title, summary }) => (
        <Link key={slug} href={`/guides/${slug}`} className="block">
          <Card className="hover:bg-accent/50">
            <CardHeader>
              <CardTitle className="font-mono">{title}</CardTitle>
              <CardDescription className="leading-relaxed">
                {summary}
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      ))}
    </main>
  );
};

export default GuidesPage;
