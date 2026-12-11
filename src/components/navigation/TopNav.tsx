'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Box, Compass, FileSpreadsheet, Layers3, Sparkles } from 'lucide-react';
import { getEffectiveStyle, useHouseStore } from '@/stores/useHouseStore';

const NAV_ITEMS = [
  { href: '/', label: 'Showcase', mobileLabel: 'Home', icon: Sparkles },
  { href: '/studio', label: '3D Studio', mobileLabel: 'Studio', icon: Box },
  { href: '/research', label: 'Research Lab', mobileLabel: 'Research', icon: Compass },
  { href: '/contractor', label: 'Drawings & STL', mobileLabel: 'Plans & STL', icon: FileSpreadsheet },
];

export function TopNav() {
  const pathname = usePathname();
  const styleId = useHouseStore((s) => s.styleId);
  const colorOverrides = useHouseStore((s) => s.colorOverrides);
  const activeStyle = getEffectiveStyle(styleId, colorOverrides);
  const accentHex = `#${activeStyle.accent.toString(16).padStart(6, '0')}`;

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-2.5 z-50 flex justify-center px-2 sm:top-3 sm:px-3">
      <nav
        aria-label="Primary architectural navigation"
        className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-white/12 bg-[#0f1319]/85 p-1 shadow-2xl shadow-black/50 backdrop-blur-xl sm:gap-1 sm:p-1.5"
      >
        <Link
          href="/"
          className="hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wider text-[#f5f2eb] uppercase sm:flex"
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-full ring-2 ring-white/20 transition-colors duration-300"
            style={{ backgroundColor: accentHex }}
          />
          <span>30×37</span>
          <span className="font-mono-tech text-[10px] font-normal text-[#9da6b3]">21°N WEST</span>
        </Link>

        <div className="hidden h-4 w-px bg-white/12 sm:block" />

        <div className="flex items-center gap-0.5">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:px-3 sm:text-xs ${
                  active ? 'text-[#0b0d10]' : 'text-[#c9cfd8] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="global-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: accentHex }}
                  />
                )}
                <Icon className="relative z-10 h-3 w-3 sm:h-3.5 sm:w-3.5" />
                <span className="relative z-10 whitespace-nowrap sm:hidden">{item.mobileLabel}</span>
                <span className="relative z-10 hidden whitespace-nowrap sm:inline">{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="hidden h-4 w-px bg-white/12 md:block" />

        <div className="hidden items-center gap-1.5 px-2.5 text-[11px] text-[#9da6b3] md:flex">
          <Layers3 className="h-3.5 w-3.5 text-[#c9a45c]" />
          <span className="max-w-[130px] truncate font-medium text-[#f5f2eb]">{activeStyle.shortName}</span>
        </div>
      </nav>
    </header>
  );
}
