"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { signOut } from "firebase/auth";
import {
  Award,
  Briefcase,
  Code2,
  ExternalLink,
  FolderGit2,
  FolderKanban,
  GraduationCap,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { signOutAdminAction } from "@/app/admin/actions";
import type { AdminUserRecord } from "@/lib/auth/admin";
import { createFirebaseBrowserAuth } from "@/lib/firebase/client";
import type {
  CertificationRecord,
  ContactMessageRecord,
  EducationRecord,
  ExperienceRecord,
  GitHubRepoRecord,
  MegaLibraryItemRecord,
  MegaLibrarySourceRecord,
  ProfileRecord,
  ProjectRecord,
  SiteSettingsRecord,
  SkillRecord,
} from "@/types/portfolio";
import { AdminAcademicsAndSkillsTab } from "./AdminAcademicsAndSkillsTab";
import { AdminDigitalLibraryTab } from "./AdminDigitalLibraryTab";
import { AdminGitHubAndSettingsTab } from "./AdminGitHubAndSettingsTab";
import { AdminLinkedInSyncTab } from "./AdminLinkedInSyncTab";
import { AdminProfileTab } from "./AdminProfileTab";
import { AdminProjectsTab } from "./AdminProjectsTab";

type AdminTab =
  | "overview"
  | "profile"
  | "projects"
  | "skills"
  | "experience"
  | "education"
  | "certifications"
  | "library"
  | "linkedin"
  | "github"
  | "messages"
  | "settings";

interface AdminDashboardShellProps {
  adminUser: AdminUserRecord;
  authMethod?: "firebase" | "supabase";
  dbPersistenceEnabled?: boolean;
  persistenceMode?: "supabase" | "workspace";
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
  projects: ProjectRecord[];
  skills: SkillRecord[];
  experiences: ExperienceRecord[];
  education: EducationRecord[];
  certifications: CertificationRecord[];
  megaSources: MegaLibrarySourceRecord[];
  megaItems: MegaLibraryItemRecord[];
  githubRepos: GitHubRepoRecord[];
  messages: ContactMessageRecord[];
}

export function AdminDashboardShell({
  adminUser,
  profile,
  siteSettings,
  projects,
  skills,
  experiences,
  education,
  certifications,
  megaSources,
  megaItems,
  githubRepos,
  messages,
}: AdminDashboardShellProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [signingOut, setSigningOut] = useState(false);
  const unreadMessages = messages.filter((m) => m.status === "new").length;
  const avatarSrc = profile.hero_portrait_url || "/images/profile-circle-avatar.jpg";

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const fbAuth = createFirebaseBrowserAuth();
      if (fbAuth) {
        await signOut(fbAuth).catch(() => {});
      }
      await fetch("/api/admin/firebase/session", { method: "DELETE" }).catch(
        () => {}
      );
    } finally {
      await signOutAdminAction();
    }
  };

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "profile", label: "Profile & Resume", icon: User },
    { id: "projects", label: "Projects", icon: FolderKanban, badge: projects.length },
    { id: "skills", label: "Skills", icon: Code2, badge: skills.length },
    { id: "experience", label: "Experience", icon: Briefcase, badge: experiences.length },
    { id: "education", label: "Education", icon: GraduationCap, badge: education.length },
    {
      id: "certifications",
      label: "Certifications",
      icon: Award,
      badge: certifications.length,
    },
    {
      id: "library",
      label: "Media Index",
      icon: HardDrive,
      badge: megaItems.length,
    },
    { id: "linkedin", label: "LinkedIn Sync", icon: Briefcase },
    { id: "github", label: "GitHub Sync", icon: FolderGit2, badge: githubRepos.length },
    { id: "messages", label: "Messages", icon: Mail, badge: unreadMessages || undefined },
    { id: "settings", label: "SEO & Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#080B12] text-[#F4F7FB]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[#94B3D6]/15 bg-[#080B12]/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#39DDF5]/50 bg-[#101622]">
              <Image
                src={avatarSrc}
                alt={profile.full_name}
                fill
                unoptimized
                sizes="36px"
                className="object-cover object-top"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold tracking-wider text-[#F4F7FB] sm:text-sm">
                {profile.full_name} · Control Room
              </p>
              <p className="truncate font-mono-tech text-[10px] text-[#9AA7B8] sm:text-[11px]">
                {adminUser.email} ({adminUser.role})
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1.5 text-xs font-medium text-[#F4F7FB] hover:border-[#39DDF5]/45 hover:text-[#39DDF5] sm:px-3"
            >
              <span>Live Site</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-[36px] touch-manipulation items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 disabled:opacity-60 sm:px-3"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-4 px-3 py-5 sm:gap-6 sm:px-6 sm:py-8 lg:grid-cols-12 lg:px-8">
        {/* Sidebar Navigation */}
        <aside className="min-w-0 lg:col-span-3">
          <nav
            aria-label="Admin dashboard navigation"
            className="nexus-card flex flex-row gap-1.5 overflow-x-auto rounded-xl p-2 lg:flex-col"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex shrink-0 touch-manipulation items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? "border border-[#39DDF5]/40 bg-[#39DDF5]/12 text-[#39DDF5]"
                      : "border border-transparent text-[#9AA7B8] hover:bg-white/[0.04] hover:text-[#F4F7FB]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span className="rounded bg-[#101622] px-1.5 py-0.5 font-mono-tech text-[10px] text-[#9AA7B8]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Workspace */}
        <main className="min-w-0 lg:col-span-9">
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="nexus-card rounded-xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-mono-tech text-xs uppercase tracking-wider text-[#39DDF5]">
                      Control Center
                    </p>
                    <h1 className="mt-1 font-display text-2xl font-bold text-[#F4F7FB]">
                      Welcome, {profile.full_name}
                    </h1>
                    <p className="mt-1 text-xs text-[#9AA7B8]">
                      Manage portfolio content, media assets, GitHub repositories,
                      and SEO metadata from this protected workspace.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-300">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>
                      Verified Admin Session · Live Persistence Active
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    label: "Published Projects",
                    value: `${projects.filter((p) => p.is_published).length} / ${projects.length}`,
                    tab: "projects" as AdminTab,
                  },
                  {
                    label: "Technical Skills",
                    value: String(skills.length),
                    tab: "skills" as AdminTab,
                  },
                  {
                    label: "Certifications",
                    value: String(certifications.length),
                    tab: "certifications" as AdminTab,
                  },
                  {
                    label: "Internships",
                    value: String(experiences.length),
                    tab: "experience" as AdminTab,
                  },
                  {
                    label: "Unread Messages",
                    value: String(unreadMessages),
                    tab: "messages" as AdminTab,
                  },
                  {
                    label: "GitHub Profile",
                    value: `@${profile.github_username}`,
                    tab: "github" as AdminTab,
                  },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setActiveTab(stat.tab)}
                    className="nexus-card nexus-card-interactive rounded-xl p-5 text-left"
                  >
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#9AA7B8]">
                      {stat.label}
                    </p>
                    <p className="mt-2 font-display text-xl font-bold text-[#F4F7FB]">
                      {stat.value}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === "profile" && <AdminProfileTab profile={profile} />}
          {activeTab === "projects" && <AdminProjectsTab projects={projects} />}
          {(activeTab === "skills" ||
            activeTab === "experience" ||
            activeTab === "education" ||
            activeTab === "certifications") && (
            <AdminAcademicsAndSkillsTab
              mode={activeTab}
              skills={skills}
              experiences={experiences}
              education={education}
              certifications={certifications}
            />
          )}
          {activeTab === "library" && (
            <AdminDigitalLibraryTab
              sources={megaSources}
              items={megaItems}
            />
          )}
          {activeTab === "linkedin" && (
            <AdminLinkedInSyncTab
              linkedinUrl={profile.linkedin_url}
              currentExperienceCount={experiences.length}
              currentSkillCount={skills.length}
            />
          )}
          {(activeTab === "github" ||
            activeTab === "messages" ||
            activeTab === "settings") && (
            <AdminGitHubAndSettingsTab
              mode={activeTab}
              profile={profile}
              siteSettings={siteSettings}
              githubRepos={githubRepos}
              messages={messages}
            />
          )}
        </main>
      </div>
    </div>
  );
}
