"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Laptop, Save, Smartphone } from "lucide-react";
import MyAccountShell from "@/components/MyAccountShell";
import type { ActiveDevice, CustomerProfile } from "@/lib/types";

export default function MyAccountProfilePage() {
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [devices, setDevices] = useState<ActiveDevice[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    fetch("/api/MSP/api/v1/myAccount/getCustomerDetails")
      .then((r) => r.json())
      .then((data) => {
        if (data?.status && data.response) {
          setCustomer(data.response.customer);
          setDevices(data.response.devices ?? []);
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/BSP/api/v1/customerProfile/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customer),
      });
      const data = await res.json();
      if (data?.status && data.response?.customer) {
        setCustomer(data.response.customer);
        setSavedMsg("Profile updated and saved to local store.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <MyAccountShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-medium text-[#111827] tracking-[-0.02em]">
            My profile &amp; active devices
          </h1>
          <p className="text-xs text-[#525B6C]">
            Update personal and employment details used for bureau matching
          </p>
        </div>

        {customer && (
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5"
          >
            {savedMsg && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{savedMsg}</span>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">First Name</label>
                <input
                  value={customer.firstName}
                  onChange={(e) => setCustomer({ ...customer, firstName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0066FF] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Last Name</label>
                <input
                  value={customer.lastName}
                  onChange={(e) => setCustomer({ ...customer, lastName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0066FF] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Email Address</label>
                <input
                  type="email"
                  value={customer.emailId}
                  onChange={(e) => setCustomer({ ...customer, emailId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0066FF] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Mobile Number</label>
                <input
                  value={customer.mobileNo}
                  disabled
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">PAN Card</label>
                <input
                  value={customer.panCard}
                  disabled
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">City</label>
                <input
                  value={customer.city}
                  onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0066FF] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">Employment Type</label>
                <select
                  value={customer.employmentTypeId}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      employmentTypeId: e.target.value as "1" | "2" | "3",
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0066FF] outline-none bg-white"
                >
                  <option value="1">Salaried</option>
                  <option value="2">Self-Employed Business</option>
                  <option value="3">Self-Employed Professional</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#052F5F] mb-1">
                  Monthly Income (₹)
                </label>
                <input
                  type="number"
                  value={customer.monthlyIncome}
                  onChange={(e) =>
                    setCustomer({ ...customer, monthlyIncome: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0066FF] outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving..." : "Save Profile Changes"}</span>
            </button>
          </form>
        )}

        {/* Active Devices */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <h2 className="text-sm font-bold text-[#052F5F] mb-4">Active Devices</h2>
          <div className="space-y-3">
            {devices.map((d) => (
              <div
                key={d.deviceId}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-[#FAFBFD]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#F2F7FF] text-[#0066FF] flex items-center justify-center">
                    {d.os.includes("Android") ? (
                      <Smartphone className="w-4 h-4" />
                    ) : (
                      <Laptop className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#052F5F]">{d.browser}</p>
                    <p className="text-[11px] text-slate-500">
                      {d.location} • {d.lastActive}
                    </p>
                  </div>
                </div>
                {d.current && (
                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    Current Session
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </MyAccountShell>
  );
}
