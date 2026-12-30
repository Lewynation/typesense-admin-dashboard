import { ThemeModeToggle } from "@/components/shared/theme_mode_toggle";
import Link from "next/link";
import { ReactNode } from "react";

/** Outside the dashboard group, whose session check would stop static pages. */
const GuidesLayout = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto max-w-3xl px-6 py-6">
    <header className="flex items-center justify-between pb-8 font-mono text-sm">
      <nav className="flex gap-4">
        <Link href="/" className="hover:underline">
          Dashboard
        </Link>
        <Link href="/guides" className="hover:underline">
          All guides
        </Link>
      </nav>
      <ThemeModeToggle />
    </header>
    {children}
  </div>
);

export default GuidesLayout;
