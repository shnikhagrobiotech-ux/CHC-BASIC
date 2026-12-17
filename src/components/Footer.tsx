"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { createSeedNavigation, createSeedSettings } from "@/lib/seed-v1";
import type { GeneralSettings, NavigationConfig } from "@/lib/types";

const DEFAULT_NAV = createSeedNavigation();
const DEFAULT_SETTINGS = createSeedSettings();

export default function Footer({
  navigationProp,
  settingsProp,
  footerSummary,
}: {
  navigationProp?: NavigationConfig;
  settingsProp?: GeneralSettings;
  footerSummary?: string;
}) {
  const [fetchedNav, setFetchedNav] = useState<NavigationConfig | null>(null);
  const [fetchedSettings, setFetchedSettings] = useState<GeneralSettings | null>(null);
  const navConfig = navigationProp ?? fetchedNav ?? DEFAULT_NAV;
  const settings = settingsProp ?? fetchedSettings ?? DEFAULT_SETTINGS;

  useEffect(() => {
    if (navigationProp && settingsProp) return;
    fetch("/api/public/site")
      .then((r) => r.json())
      .then((data) => {
        if (data?.response?.navigation) setFetchedNav(data.response.navigation);
        if (data?.response?.settings) setFetchedSettings(data.response.settings);
      })
      .catch(() => {});
  }, [navigationProp, settingsProp]);

  return (
    <footer className="bg-[#111827] text-[#EEF0F5] mt-auto border-t border-white/[0.08]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-12 pb-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-10 border-b border-white/[0.08]">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="bg-white rounded-lg p-1 shrink-0">
                <Image
                  src={settings.logoUrl || "/credit-help-center-logo.jpg"}
                  alt={`${settings.websiteName} logo`}
                  width={36}
                  height={36}
                  className="h-9 w-9 object-contain rounded"
                />
              </div>
              <div className="leading-tight">
                <span className="text-base font-semibold text-white block">
                  {settings.websiteName}
                </span>
                <span className="text-xs text-[#A3A9B8] block">{settings.tagline}</span>
              </div>
            </div>
            <p className="text-xs text-[#A3A9B8] leading-relaxed">
              {footerSummary ||
                "Credit Help Center lets borrowers compare loans, credit cards, and multi-bureau credit insights clearly."}
            </p>
            <p className="text-xs text-[#9CA3AF] mt-3 tabular-nums">
              {settings.contactNumber} · {settings.supportEmail}
            </p>
          </div>

          {navConfig.footerColumns.map((col) => (
            <div key={col.id}>
              <h3 className="text-xs font-medium text-[#A3A9B8] mb-3">{col.title}</h3>
              <ul className="space-y-2 text-xs text-[#EEF0F5]/85">
                {col.links
                  .filter((l) => l.visible)
                  .map((l) => (
                    <li key={`${col.id}-${l.label}`}>
                      <Link href={l.href} className="hover:text-white transition-colors">
                        {l.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-6 md:pr-28 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A3A9B8]">
          <p>{settings.footerCopyright}</p>
          <div className="flex items-center gap-5">
            <Link href="/enquiry" className="hover:text-white transition-colors">
              Callback enquiry
            </Link>
            <Link href="/calculators" className="hover:text-white transition-colors">
              EMI &amp; SIP tools
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
