"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, Plus, RotateCcw, Save, Trash2, Upload, X } from "lucide-react";
import type { BannerItem, CmsPage, HomepageContent, MediaAsset, NavigationConfig, StaffRole } from "@/lib/types";
import type { AdminOverviewData, BlogEntry, FaqEntry } from "./admin-types";

const SECTION_LABELS: Record<string, string> = {
  hero: "Hero Banner",
  services: "Service Directory",
  featuredProducts: "Featured Financial Products",
  creditServices: "Credit Assistance",
  banners: "Promotional Banners",
  calculator: "EMI Calculator",
  partners: "Banking Directory",
  trust: "Trust & Disclosures",
  faqs: "Frequently Asked Questions",
  ctaBand: "Call to Action",
};

export function HomepageCmsModule({
  data,
  onRefresh,
  onToast,
}: {
  data: AdminOverviewData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<HomepageContent>(() => structuredClone(data.cmsHomepage.draft));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const patchDraft = (patch: Partial<HomepageContent>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...draft.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    patchDraft({ sectionOrder: next });
  };

  const saveDraft = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft }),
      });
      if (res.ok) {
        setDirty(false);
        onToast("Homepage draft saved.");
        await onRefresh();
      } else {
        onToast("Failed to save draft.");
      }
    } finally {
      setSaving(false);
    }
  };

  const publishLive = async () => {
    if (!window.confirm("Publish these homepage changes live to the public website?")) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish", draft, summary: "Published via Admin CMS" }),
      });
      if (res.ok) {
        setDirty(false);
        onToast("Homepage published live.");
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const rollback = async (revisionId: string) => {
    if (!window.confirm(`Rollback live homepage to ${revisionId}?`)) return;
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rollback", revisionId }),
    });
    if (res.ok) {
      setDirty(false);
      onToast(`Rolled back to ${revisionId}.`);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-5 text-sm">
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-medium">Homepage Configuration &amp; Publishing</h3>
            {dirty && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="text-xs text-[#525B6C] mt-0.5">
            Save draft, preview live layout, publish updates, or restore an earlier revision.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <a href="/?preview=1" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-white/10 font-medium">
            <Eye className="w-3.5 h-3.5" /> Preview Draft
          </a>
          <button disabled={saving} onClick={saveDraft} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-white/10 font-medium cursor-pointer">
            <Save className="w-3.5 h-3.5" /> Save Draft
          </button>
          <button disabled={saving} onClick={publishLive} className="h-9 px-4 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white font-medium cursor-pointer">
            Publish Live
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-5 text-xs">
          <div className="space-y-3">
            <h4 className="text-base font-medium border-b border-slate-100 dark:border-white/10 pb-2">
              Hero Banner &amp; Actions
            </h4>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Hero Eyebrow</label>
                <input value={draft.heroEyebrow} onChange={(e) => patchDraft({ heroEyebrow: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">Hero Artwork Image URL</label>
                <input value={draft.heroArtworkImage} onChange={(e) => patchDraft({ heroArtworkImage: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Hero Headline</label>
              <input value={draft.heroTitle} onChange={(e) => patchDraft({ heroTitle: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
            </div>
            <div>
              <label className="block font-medium mb-1">Hero Description</label>
              <textarea rows={2} value={draft.heroDescription} onChange={(e) => patchDraft({ heroDescription: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Primary CTA Label</label>
                <input value={draft.heroPrimaryCtaLabel} onChange={(e) => patchDraft({ heroPrimaryCtaLabel: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">Primary CTA Destination</label>
                <input value={draft.heroPrimaryCtaHref} onChange={(e) => patchDraft({ heroPrimaryCtaHref: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">Secondary CTA Label</label>
                <input value={draft.heroSecondaryCtaLabel} onChange={(e) => patchDraft({ heroSecondaryCtaLabel: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">Secondary CTA Destination</label>
                <input value={draft.heroSecondaryCtaHref} onChange={(e) => patchDraft({ heroSecondaryCtaHref: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-white/10">
            <h4 className="text-base font-medium">Section Headings &amp; Call to Action</h4>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Service Directory Heading</label>
                <input value={draft.servicesHeading} onChange={(e) => patchDraft({ servicesHeading: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">Featured Financial Products Heading</label>
                <input value={draft.featuredProductsHeading} onChange={(e) => patchDraft({ featuredProductsHeading: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">Credit Assistance Heading</label>
                <input value={draft.creditServiceHeading} onChange={(e) => patchDraft({ creditServiceHeading: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">EMI Calculator Heading</label>
                <input value={draft.calculatorHeading} onChange={(e) => patchDraft({ calculatorHeading: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">Call to Action Title</label>
                <input value={draft.ctaBandTitle} onChange={(e) => patchDraft({ ctaBandTitle: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
              <div>
                <label className="block font-medium mb-1">Call to Action Button</label>
                <input value={draft.ctaBandPrimaryLabel} onChange={(e) => patchDraft({ ctaBandPrimaryLabel: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Footer Summary</label>
              <textarea rows={2} value={draft.footerSummary} onChange={(e) => patchDraft({ footerSummary: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5 text-xs">
          <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2">
            <h4 className="text-base font-medium pb-2 border-b border-slate-100 dark:border-white/10">Section Order &amp; Visibility</h4>
            {draft.sectionOrder.map((key, idx) => (
              <div key={key} className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-white/5 last:border-0">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.visibleSections[key] !== false}
                    onChange={(e) =>
                      patchDraft({
                        visibleSections: { ...draft.visibleSections, [key]: e.target.checked },
                      })
                    }
                  />
                  <span className="font-medium text-[#111827] dark:text-white">
                    {SECTION_LABELS[key] ?? key}
                  </span>
                </label>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => moveSection(idx, -1)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => moveSection(idx, 1)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2">
            <h4 className="text-base font-medium pb-2 border-b border-slate-100 dark:border-white/10">Revision History</h4>
            {data.cmsHomepage.revisions.slice(0, 5).map((r) => (
              <div key={r.id} className="flex items-center justify-between py-1.5">
                <div>
                  <div className="font-mono text-[#0968D5]">{r.id}</div>
                  <div className="text-[11px] text-[#525B6C]">{r.savedAt} · {r.actor}</div>
                </div>
                <button onClick={() => rollback(r.id)} className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-slate-200 dark:border-white/10 cursor-pointer">
                  <RotateCcw className="w-3 h-3" /> Rollback
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PagesModule({
  pages,
  staffRole,
  onRefresh,
  onToast,
}: {
  pages: CmsPage[];
  staffRole: StaffRole;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<Partial<CmsPage> | null>(null);

  const savePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isNew = !editing.id;
    const res = await fetch("/api/admin/pages", {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      onToast(isNew ? "Page created." : "Page updated.");
      setEditing(null);
      await onRefresh();
    } else {
      onToast("Failed to save page.");
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-end">
        <button onClick={() => setEditing({ title: "", slug: "", pageType: "custom", summary: "", contentHtml: "<p>Page content.</p>", status: "draft" })} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> New Page
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {pages.map((p) => (
          <div key={p.id} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="font-mono text-[11px] text-[#0968D5]">/{p.slug}</span>
                <h4 className="text-sm font-medium">{p.title}</h4>
              </div>
              <span className={`px-2 py-0.5 rounded-full ${p.status === "published" ? "bg-[#ECFDF5] text-[#15803D]" : "bg-amber-50 text-amber-800"}`}>{p.status}</span>
            </div>
            <p className="text-[#525B6C] line-clamp-2">{p.summary}</p>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
              <button onClick={() => setEditing(p)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer">Edit</button>
              <a href={["about", "contact", "privacy-policy", "terms", "disclaimer"].includes(p.slug) ? `/${p.slug}` : `/pages/${p.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-white/10">
                <Eye className="w-3 h-3" /> Preview
              </a>
              {staffRole === "SUPER_ADMIN" && !["about", "contact", "privacy-policy", "terms", "disclaimer"].includes(p.slug) && (
                <button
                  onClick={async () => {
                    if (!window.confirm("Delete this page?")) return;
                    await fetch(`/api/admin/pages?id=${encodeURIComponent(p.id)}`, { method: "DELETE" });
                    await onRefresh();
                  }}
                  className="ml-auto text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={savePage} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-3">
            <div className="flex justify-between"><h3 className="text-base font-medium">CMS Page Editor</h3><button type="button" onClick={() => setEditing(null)}><X className="w-4 h-4" /></button></div>
            <input placeholder="Title" value={editing.title ?? ""} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Slug" value={editing.slug ?? ""} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
              <select value={editing.status ?? "published"} onChange={(e) => setEditing({ ...editing, status: e.target.value as "draft" | "published" })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#1A1E28]">
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <input placeholder="Summary" value={editing.summary ?? ""} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <textarea rows={6} placeholder="HTML Content (auto-sanitized)" value={editing.contentHtml ?? ""} onChange={(e) => setEditing({ ...editing, contentHtml: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 font-mono" />
            <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Page</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function BannersAndMediaModule({
  mode,
  banners,
  media,
  staffRole,
  onRefresh,
  onToast,
}: {
  mode: "banners" | "media";
  banners: BannerItem[];
  media: MediaAsset[];
  staffRole: StaffRole;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [editingBanner, setEditingBanner] = useState<Partial<BannerItem> | null>(null);
  const [uploading, setUploading] = useState(false);

  if (mode === "media") {
    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setUploading(true);
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("altText", file.name);
        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
        const d = await res.json();
        if (res.ok) {
          onToast(`Uploaded ${d.response.asset.filename}`);
          await onRefresh();
        } else {
          onToast(d?.statusMessage || "Upload rejected.");
        }
      } finally {
        setUploading(false);
      }
    };

    return (
      <div className="space-y-4 text-xs">
        <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between">
          <span>Validated PNG, JPG, WebP uploads (max 2 MB, signature-checked)</span>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? "Uploading..." : "Upload Image"}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleUpload} className="hidden" />
          </label>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {media.map((m) => (
            <div key={m.id} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-4 space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={m.altText} className="w-full h-32 object-cover rounded-lg bg-slate-100" />
              <div className="font-medium truncate">{m.filename}</div>
              <div className="text-[11px] text-[#525B6C]">{Math.round(m.sizeBytes / 1024)} KB · {m.createdAt}</div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(m.url);
                    onToast("Copied URL: " + m.url);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy URL
                </button>
                <button
                  onClick={async () => {
                    const res = await fetch(`/api/admin/media?id=${encodeURIComponent(m.id)}`, { method: "DELETE" });
                    const d = await res.json();
                    if (res.ok) {
                      onToast("Media deleted.");
                      await onRefresh();
                    } else {
                      onToast(d?.statusMessage || "Cannot delete media.");
                    }
                  }}
                  className="ml-auto text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const saveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBanner) return;
    const isNew = !editingBanner.id;
    const res = await fetch("/api/admin/banners", {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingBanner),
    });
    if (res.ok) {
      onToast(isNew ? "Banner added." : "Banner updated.");
      setEditingBanner(null);
      await onRefresh();
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-end">
        <button onClick={() => setEditingBanner({ eyebrow: "Featured", title: "", description: "", desktopImage: "/credit-help-center-logo.jpg", mobileImage: "/credit-help-center-logo.jpg", ctaLabel: "Enquire Now", destinationUrl: "/enquiry", active: true })} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add Banner
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {banners.map((b) => (
          <div key={b.id} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2">
            <div className="flex justify-between">
              <span className="font-mono text-[11px] text-[#0968D5]">{b.eyebrow} · #{b.displayOrder}</span>
              <span className={`px-2 py-0.5 rounded-full ${b.active ? "bg-[#ECFDF5] text-[#15803D]" : "bg-slate-100 text-slate-600"}`}>{b.active ? "Active" : "Hidden"}</span>
            </div>
            <h4 className="text-sm font-medium">{b.title}</h4>
            <p className="text-[#525B6C]">{b.description}</p>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
              <button onClick={() => setEditingBanner(b)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer">Edit</button>
              <button
                onClick={async () => {
                  await fetch("/api/admin/banners", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: b.id, active: !b.active }),
                  });
                  await onRefresh();
                }}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer"
              >
                {b.active ? "Disable" : "Enable"}
              </button>
              {staffRole === "SUPER_ADMIN" && (
                <button
                  onClick={async () => {
                    await fetch(`/api/admin/banners?id=${encodeURIComponent(b.id)}`, { method: "DELETE" });
                    await onRefresh();
                  }}
                  className="ml-auto text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {editingBanner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={saveBanner} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-md w-full p-6 space-y-3">
            <div className="flex justify-between"><h3 className="text-base font-medium">Banner</h3><button type="button" onClick={() => setEditingBanner(null)}><X className="w-4 h-4" /></button></div>
            <input placeholder="Eyebrow" value={editingBanner.eyebrow ?? ""} onChange={(e) => setEditingBanner({ ...editingBanner, eyebrow: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <input placeholder="Title" value={editingBanner.title ?? ""} onChange={(e) => setEditingBanner({ ...editingBanner, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <textarea rows={2} placeholder="Description" value={editingBanner.description ?? ""} onChange={(e) => setEditingBanner({ ...editingBanner, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <input placeholder="CTA Label" value={editingBanner.ctaLabel ?? ""} onChange={(e) => setEditingBanner({ ...editingBanner, ctaLabel: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <input placeholder="Destination URL" value={editingBanner.destinationUrl ?? ""} onChange={(e) => setEditingBanner({ ...editingBanner, destinationUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Banner</button>
          </form>
        </div>
      )}
    </div>
  );
}

export function BlogsFaqsNavModule({
  mode,
  data,
  staffRole,
  onRefresh,
  onToast,
}: {
  mode: "blogs" | "faqs" | "navigation";
  data: AdminOverviewData;
  staffRole: StaffRole;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [editingBlog, setEditingBlog] = useState<Partial<BlogEntry> | null>(null);
  const [editingFaq, setEditingFaq] = useState<Partial<FaqEntry> | null>(null);
  const [nav, setNav] = useState<NavigationConfig>(() => structuredClone(data.navigation));

  if (mode === "navigation") {
    const saveNav = async () => {
      const res = await fetch("/api/admin/navigation", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ navigation: nav }),
      });
      if (res.ok) {
        onToast("Navigation saved.");
        await onRefresh();
      }
    };

    return (
      <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Header &amp; Mobile Navigation</h3>
          <button onClick={saveNav} className="px-4 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Navigation</button>
        </div>
        {nav.headerMenus.map((m, idx) => (
          <div key={m.id} className="p-3 rounded-lg border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <input
              value={m.label}
              onChange={(e) => {
                const next = [...nav.headerMenus];
                next[idx] = { ...next[idx], label: e.target.value };
                setNav({ ...nav, headerMenus: next });
              }}
              className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-white/15 bg-transparent font-medium"
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={m.visible}
                onChange={(e) => {
                  const next = [...nav.headerMenus];
                  next[idx] = { ...next[idx], visible: e.target.checked };
                  setNav({ ...nav, headerMenus: next });
                }}
              />
              <span>Visible</span>
            </label>
          </div>
        ))}
      </div>
    );
  }

  if (mode === "faqs") {
    const saveFaq = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingFaq) return;
      const isNew = !editingFaq.id;
      const res = await fetch("/api/admin/faqs", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingFaq),
      });
      if (res.ok) {
        onToast("FAQ saved.");
        setEditingFaq(null);
        await onRefresh();
      }
    };

    return (
      <div className="space-y-4 text-xs">
        <div className="flex justify-end">
          <button onClick={() => setEditingFaq({ category: "General", question: "", answer: "", active: true })} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add FAQ
          </button>
        </div>
        <div className="space-y-3">
          {data.faqs.map((f) => (
            <div key={f.id} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-4 space-y-1.5">
              <div className="flex justify-between">
                <span className="font-mono text-[11px] text-[#0968D5]">{f.category}</span>
                <span className="text-[11px]">{f.active ? "Active" : "Hidden"}</span>
              </div>
              <div className="font-medium text-sm">{f.question}</div>
              <p className="text-[#525B6C]">{f.answer}</p>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setEditingFaq(f)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer">Edit</button>
                {staffRole === "SUPER_ADMIN" && (
                  <button
                    onClick={async () => {
                      await fetch(`/api/admin/faqs?id=${encodeURIComponent(f.id)}`, { method: "DELETE" });
                      await onRefresh();
                    }}
                    className="ml-auto text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        {editingFaq && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form onSubmit={saveFaq} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-md w-full p-6 space-y-3">
              <div className="flex justify-between"><h3 className="text-base font-medium">FAQ</h3><button type="button" onClick={() => setEditingFaq(null)}><X className="w-4 h-4" /></button></div>
              <input placeholder="Category" value={editingFaq.category ?? ""} onChange={(e) => setEditingFaq({ ...editingFaq, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
              <input placeholder="Question" value={editingFaq.question ?? ""} onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
              <textarea rows={3} placeholder="Answer" value={editingFaq.answer ?? ""} onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
              <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save FAQ</button>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Blogs
  const canPublishBlogs =
    Boolean(data.admin.isSuperAdmin) ||
    Boolean(data.admin.permissions?.includes("blogs.publish"));

  const saveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlog) return;
    const isNew = !editingBlog.id;
    const res = await fetch("/api/admin/blogs", {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingBlog),
    });
    const json = await res.json().catch(() => null);
    if (res.ok) {
      onToast("Blog post saved.");
      setEditingBlog(null);
      await onRefresh();
    } else {
      onToast(json?.statusMessage || "Failed to save blog post.");
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex justify-end">
        <button onClick={() => setEditingBlog({ title: "", category: "Credit Score Education", excerpt: "", contentHtml: "<p>Article content.</p>", status: "draft" })} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Write Blog Post
        </button>
      </div>
      {data.blogs.length === 0 ? (
        <div className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-8 text-center text-[#525B6C]">
          No blog articles created yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {data.blogs.map((b) => (
            <div key={b.id} className="bg-white dark:bg-[#11141C] rounded-xl border border-slate-200 dark:border-white/10 p-5 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-mono text-[11px] text-[#0968D5]">{b.category}</span>
                <span className={`px-2 py-0.5 rounded-full font-medium ${b.status === "published" ? "bg-[#ECFDF5] text-[#15803D]" : b.status === "pending_review" ? "bg-blue-50 text-[#0968D5]" : b.status === "archived" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-800"}`}>
                  {b.status === "pending_review" ? "Pending Review" : b.status}
                </span>
              </div>
              <h4 className="text-sm font-medium">{b.title}</h4>
              <p className="text-[#525B6C] line-clamp-2">{b.excerpt}</p>
              {b.reviewComment && (
                <p className="text-[11px] text-amber-800 bg-amber-50 rounded px-2.5 py-1">
                  Review note: {b.reviewComment}
                </p>
              )}
              <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                <button onClick={() => setEditingBlog(b)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/10 cursor-pointer">Edit</button>
                {b.status === "draft" && (
                  <button
                    onClick={async () => {
                      const res = await fetch("/api/admin/blogs", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: b.id, status: "pending_review" }),
                      });
                      if (res.ok) {
                        onToast("Submitted for Website Manager review.");
                        await onRefresh();
                      }
                    }}
                    className="px-2.5 py-1 rounded border border-[#0968D5]/30 text-[#0968D5] cursor-pointer"
                  >
                    Submit for review
                  </button>
                )}
                {canPublishBlogs && (
                  <button
                    onClick={async () => {
                      await fetch(`/api/admin/blogs?id=${encodeURIComponent(b.id)}`, { method: "DELETE" });
                      await onRefresh();
                    }}
                    className="ml-auto text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {editingBlog && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={saveBlog} className="bg-white dark:bg-[#11141C] rounded-2xl max-w-lg w-full p-6 space-y-3">
            <div className="flex justify-between"><h3 className="text-base font-medium">Blog Post</h3><button type="button" onClick={() => setEditingBlog(null)}><X className="w-4 h-4" /></button></div>
            <input placeholder="Title" value={editingBlog.title ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" required />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Category" value={editingBlog.category ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, category: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
              <select value={editingBlog.status ?? "draft"} onChange={(e) => setEditingBlog({ ...editingBlog, status: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#1A1E28]">
                <option value="draft">Draft</option>
                <option value="pending_review">Pending Review</option>
                {canPublishBlogs && <option value="published">Published</option>}
                {canPublishBlogs && <option value="archived">Archived</option>}
              </select>
            </div>
            <input placeholder="Excerpt" value={editingBlog.excerpt ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, excerpt: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15" />
            <textarea rows={5} placeholder="Article HTML" value={editingBlog.contentHtml ?? ""} onChange={(e) => setEditingBlog({ ...editingBlog, contentHtml: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15 font-mono" />
            {canPublishBlogs && (
              <input
                placeholder="Reviewer comment (optional when returning to draft or publishing)"
                value={editingBlog.reviewComment ?? ""}
                onChange={(e) => setEditingBlog({ ...editingBlog, reviewComment: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-white/15"
              />
            )}
            <button type="submit" className="w-full h-9 rounded-lg bg-[#0968D5] text-white font-medium cursor-pointer">Save Blog Post</button>
          </form>
        </div>
      )}
    </div>
  );
}
