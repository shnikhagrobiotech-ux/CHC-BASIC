import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-900/[0.08] p-8 sm:p-10 text-center space-y-4">
          <span className="inline-block text-xs font-mono text-[#0968D5]">404 · Page not found</span>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#111827] tracking-[-0.02em]">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm text-[#4B5565] leading-relaxed">
            The page may have moved or is not currently published. Explore our financial services, calculators, or submit an enquiry directly.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-sm font-medium"
            >
              Back to homepage
            </Link>
            <Link
              href="/enquiry"
              className="px-5 py-2.5 rounded-lg border border-slate-900/[0.12] text-[#111827] hover:bg-[#F5F7FA] text-sm font-medium"
            >
              Get financial assistance
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
