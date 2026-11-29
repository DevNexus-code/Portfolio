"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { ResumeActionButton } from "@/components/ui/ResumeActionButton";

const NAV_LINKS = [
	{ href: "/#about", label: "About" },
	{ href: "/#skills", label: "Skills" },
	{ href: "/#projects", label: "Projects" },
	{ href: "/#education", label: "Education" },
	{ href: "/#certifications", label: "Certifications" },
	{ href: "/#contact", label: "Contact" },
];

interface NavbarProps {
	brandName: string;
	resumeUrl: string | null;
	resumeFilename?: string | null;
	portraitUrl?: string | null;
	fullName?: string;
}

export function Navbar({
	resumeUrl,
	resumeFilename,
	portraitUrl,
	fullName = "GOKULPRASANTH S",
}: NavbarProps) {
	const [mobileOpen, setMobileOpen] = useState(false);
	const [adminOptionVisible, setAdminOptionVisible] = useState(false);
	const taps = useRef(0);
	const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const avatarSrc = portraitUrl || "/api/portrait";

	const handleProfileGesture = () => {
		taps.current += 1;
		if (tapTimer.current) clearTimeout(tapTimer.current);
		tapTimer.current = setTimeout(() => {
			taps.current = 0;
		}, 900);
		if (taps.current === 3) {
			taps.current = 0;
			setAdminOptionVisible(true);
			setMobileOpen(false);
		}
	};

	return (
		<header className="sticky top-0 z-40 w-full border-b border-[#94B3D6]/15 bg-[#080B12]/88 backdrop-blur-xl">
			<div className="mx-auto flex h-16 max-w-[90rem] items-center justify-between px-4 sm:px-6 lg:px-8">
				<div className="lg:hidden">
					<button
						type="button"
						onClick={() => {
							handleProfileGesture();
							setMobileOpen((v) => !v);
						}}
						aria-label="Open navigation menu"
						className="group flex items-center gap-3 rounded-full text-left"
					>
						<span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-[#39DDF5]/60 bg-[#101622]">
							<Image
								src={avatarSrc}
								alt={`${fullName} portrait`}
								fill
								unoptimized={avatarSrc.startsWith("/api/")}
								sizes="40px"
								className="object-cover object-top"
							/>
						</span>
					</button>
				</div>
				<div className="hidden lg:block">
					<button
						type="button"
						onClick={handleProfileGesture}
						aria-label="GOKULPRASANTH S profile and navigation"
						className="group flex items-center gap-3 rounded-full text-left"
					>
						<span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-[#39DDF5]/60 bg-[#101622]">
							<Image
								src={avatarSrc}
								alt={`${fullName} portrait`}
								fill
								unoptimized={avatarSrc.startsWith("/api/")}
								sizes="44px"
								className="object-cover object-top"
							/>
						</span>
						<span className="font-display text-sm font-bold tracking-[0.12em] text-[#F4F7FB] sm:text-base">
							GOKULPRASANTH S
						</span>
					</button>
				</div>

				<nav
					aria-label="Primary navigation"
					className="hidden items-center gap-1 lg:flex"
				>
					{NAV_LINKS.map((item) => (
						<Link
							key={item.href}
							href={item.href}
							className="rounded-md px-2.5 py-2 text-xs font-medium text-[#A8B7CA] transition-colors hover:text-[#39DDF5] xl:px-3 xl:text-sm"
						>
							{item.label}
						</Link>
					))}
				</nav>

				<div className="hidden lg:block">
					<ResumeActionButton
						resumeUrl={resumeUrl}
						resumeFilename={resumeFilename}
						variant="nav"
						label="View Resume"
					/>
				</div>

				{adminOptionVisible && (
					<div className="absolute right-4 top-[58px] z-50 w-52 rounded-xl border border-[#94B3D6]/20 bg-[#101622] p-2 shadow-2xl lg:right-8">
						<Link
							href="/control-room/login"
							className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#F4F7FB] hover:bg-[#39DDF5]/10 hover:text-[#39DDF5]"
						>
							<ShieldCheck className="h-4 w-4" /> Admin Login
						</Link>
					</div>
				)}
			</div>

			<div
				id="mobile-navigation-drawer"
				className={`overflow-hidden border-t border-[#94B3D6]/15 bg-[#0B101B] transition-all duration-300 lg:hidden ${
					mobileOpen
						? "max-h-[34rem] opacity-100"
						: "max-h-0 border-t-0 opacity-0"
				}`}
			>
				<div className="px-4 py-4">
					<div className="mb-2 flex justify-end">
						<button
							type="button"
							onClick={() => setMobileOpen(false)}
							aria-label="Close navigation menu"
							className="rounded-md border border-[#94B3D6]/20 p-1.5 text-[#9AA7B8]"
						>
							<X className="h-4 w-4" />
						</button>
					</div>
					<nav aria-label="Mobile navigation" className="flex flex-col gap-1">
						{NAV_LINKS.map((item) => (
							<Link
								key={item.href}
								href={item.href}
								onClick={() => setMobileOpen(false)}
								className="rounded-lg px-3 py-2.5 text-sm text-[#A8B7CA] hover:bg-white/5 hover:text-[#39DDF5]"
							>
								{item.label}
							</Link>
						))}
						<ResumeActionButton
							resumeUrl={resumeUrl}
							resumeFilename={resumeFilename}
							variant="secondary"
							label="View Resume"
							className="mt-3 w-full"
							onTrigger={() => setMobileOpen(false)}
						/>
					</nav>
				</div>
			</div>
		</header>
	);
}
