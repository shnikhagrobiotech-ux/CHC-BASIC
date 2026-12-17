import MyAccountShell from "@/components/MyAccountShell";
import Link from "next/link";

export default function LinkedAccountsUnavailablePage() {
  return (
    <MyAccountShell
      title="Linked Accounts"
      subtitle="Feature unavailable in Credit Help Center Basic"
    >
      <div className="bg-white rounded-xl border border-slate-900/[0.08] p-6 text-xs text-[#4B5565] space-y-3">
        <p>
          Account Aggregator and bank account linking are not enabled in this version of Credit Help Center.
        </p>
        <Link href="/myaccount/dashboard" className="text-[#0968D5] font-medium hover:underline inline-block">
          Return to Customer Overview →
        </Link>
      </div>
    </MyAccountShell>
  );
}
