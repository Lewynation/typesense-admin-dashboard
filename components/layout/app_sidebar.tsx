"use client";

import Link from "next/link";
import * as React from "react";
import {
  Activity,
  BookOpen,
  BookType,
  FileStack,
  FlaskConical,
  Key,
  Languages,
  Library,
  LineChart,
  MessagesSquare,
  Pin,
  Replace,
  ShieldBan,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useServerCapabilities } from "@/contexts/react_context/server_capabilities_context";
import { NavProjects } from "@/components/layout/nav-projects";
import { TeamSwitcher } from "@/components/layout/team_switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NavThemeToggle } from "./nav_bottom";

const data = {
  projects: [
    {
      name: "Overview",
      url: "overview",
      icon: Activity,
    },
    {
      name: "Collections",
      url: "collections",
      icon: Library,
    },
    {
      name: "Synonym Sets",
      url: "synonym-sets",
      icon: Replace,
      isV30Plus: true,
    },
    {
      name: "Curation Sets",
      url: "curation-sets",
      icon: Pin,
      isV30Plus: true,
    },
    {
      name: "API Keys",
      url: "api-keys",
      icon: Key,
    },
    {
      name: "Aliases",
      url: "aliases",
      icon: FileStack,
    },
    {
      name: "Analytics Rules",
      url: "analytics-rules",
      icon: LineChart,
    },
    {
      name: "Search Presets",
      url: "search-presets",
      icon: SlidersHorizontal,
    },
    {
      name: "Stop Words",
      url: "stop-words",
      icon: ShieldBan,
    },
    {
      name: "Stemming",
      url: "stemming",
      icon: BookType,
    },
    {
      name: "Conversation Models",
      url: "conversation-models",
      icon: Sparkles,
    },
    {
      name: "Chat",
      url: "chat",
      icon: MessagesSquare,
    },
    {
      name: "NL Search Models",
      url: "nl-search-models",
      icon: Languages,
    },
    {
      name: "Playground",
      url: "playground",
      icon: FlaskConical,
    },
    {
      name: "Operations",
      url: "operations",
      icon: Wrench,
    },
  ],
};

export function AppSidebar({
  serverId,
  ...props
}: React.ComponentProps<typeof Sidebar> & { serverId: string }) {
  const { isV30Plus } = useServerCapabilities();
  const projects = data.projects.filter(
    (project) => isV30Plus || !project.isV30Plus,
  );

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavProjects projects={projects} serverId={serverId} />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Guides">
              <Link href="/guides" target="_blank">
                <BookOpen />
                <span className="font-mono">Guides</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavThemeToggle />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
