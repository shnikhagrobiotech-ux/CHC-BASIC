"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LoginModal from "@/components/LoginModal";

export default function LoginPage() {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA]">
      <Navbar onOpenLogin={() => setOpen(true)} />
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-900/[0.08] p-8 max-w-md w-full text-center shadow-[0_1px_2px_rgba(17,24,39,0.05)]">
          <h1 className="text-xl font-medium text-[#111827]">Credit Help Center sign in</h1>
          <p className="text-xs text-[#4B5565] mt-2 mb-5">
            Sign in with Email OTP or Google to track your enquiries and support requests
          </p>
          <button
            onClick={() => setOpen(true)}
            className="w-full h-10 rounded-lg bg-[#0968D5] hover:bg-[#0652AD] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Sign in with Email / Google
          </button>
          <p className="text-xs text-[#525B6C] mt-4">
            New customer?{" "}
            <Link href="/signup" className="text-[#0968D5] font-medium hover:underline">
              Create a free account →
            </Link>
          </p>
        </div>
      </main>
      <Footer />
      <LoginModal
        open={open}
        onClose={() => {
          setOpen(false);
          router.push("/");
        }}
      />
    </div>
  );
}
