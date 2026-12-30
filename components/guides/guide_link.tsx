import { BookOpen } from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";

/** Opens in a new tab, so that nothing on the current page is lost. */
const GuideLink = ({
  slug,
  children,
}: {
  /** The name of a file in the guides directory, without ".md". */
  slug: string;
  children: ReactNode;
}) => (
  <Link
    href={`/guides/${slug}`}
    target="_blank"
    className="inline-flex items-center gap-1.5 font-mono text-sm text-blue-600 hover:underline dark:text-blue-400"
  >
    <BookOpen className="size-4 shrink-0" />
    {children}
  </Link>
);

export default GuideLink;
