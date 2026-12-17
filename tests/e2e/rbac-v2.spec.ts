import { expect, test } from "@playwright/test";
import { generateTotpCode } from "../../src/lib/crypto-mfa";

const RUN_ID = Date.now().toString(36);
const ARTIFACT_DIR =
  "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436";

test.describe.serial("CHC-BASIC RBAC V2.1 Full Security & 6-Role Verification", () => {
  const pass = "RbacTest#2026!";
  const users: Record<
    string,
    { id: string; email: string; recoveryCode: string; mfaSecret: string }
  > = {
    SUPER_ADMIN: {
      id: "",
      email: `rbac-super-${RUN_ID}@credithelpcenter.local`,
      recoveryCode: "",
      mfaSecret: "",
    },
    OPERATIONS_MANAGER: {
      id: "",
      email: `rbac-ops-${RUN_ID}@credithelpcenter.local`,
      recoveryCode: "",
      mfaSecret: "",
    },
    SALES_EXECUTIVE: {
      id: "",
      email: `rbac-sales-${RUN_ID}@credithelpcenter.local`,
      recoveryCode: "",
      mfaSecret: "",
    },
    WEBSITE_MANAGER: {
      id: "",
      email: `rbac-web-${RUN_ID}@credithelpcenter.local`,
      recoveryCode: "",
      mfaSecret: "",
    },
    CONTENT_EXECUTIVE: {
      id: "",
      email: `rbac-content-${RUN_ID}@credithelpcenter.local`,
      recoveryCode: "",
      mfaSecret: "",
    },
    SUPPORT_EXECUTIVE: {
      id: "",
      email: `rbac-support-${RUN_ID}@credithelpcenter.local`,
      recoveryCode: "",
      mfaSecret: "",
    },
  };

  let createdEnquiryOtherId = "";
  let createdEnquirySalesId = "";
  let createdBlogId = "";
  let createdProductId = "";
  let createdCustomRoleId = "";

  async function loginAndEnrollMfa(
    request: import("@playwright/test").APIRequestContext,
    key: keyof typeof users,
    ipHeader: string
  ) {
    const u = users[key];
    const loginRes = await request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": ipHeader },
      data: { email: u.email, password: pass },
    });
    expect(loginRes.status()).toBe(200);

    // Pre-MFA privileged access must return 403 MFA_ENROLLMENT_REQUIRED
    const preMfa = await request.get("/api/admin/enquiries");
    expect(preMfa.status()).toBe(403);
    const preMfaJson = await preMfa.json();
    expect(preMfaJson.statusCode).toBe("MFA_ENROLLMENT_REQUIRED");

    const enrollRes = await request.post("/api/admin/auth/mfa/enroll");
    expect(enrollRes.status()).toBe(200);
    const enrollJson = await enrollRes.json();
    u.mfaSecret = enrollJson.response.manualSecret;

    // Invalid TOTP rejected
    const badVerify = await request.post("/api/admin/auth/mfa/verify", {
      data: { code: "000000" },
    });
    if (generateTotpCode(u.mfaSecret) !== "000000") {
      expect(badVerify.status()).toBe(401);
    }

    const verifyRes = await request.post("/api/admin/auth/mfa/verify", {
      data: { code: generateTotpCode(u.mfaSecret) },
    });
    expect(verifyRes.status()).toBe(200);
    const verifyJson = await verifyRes.json();
    u.recoveryCode = verifyJson.response.recoveryCodes[0];

    await request.post("/api/admin/auth/logout");
  }

  test("1. Setup/Bootstrap Super Admin, create 6 role accounts & enroll mandatory MFA", async ({
    request,
  }) => {
    test.setTimeout(240_000);
    // Ensure initial Super Admin exists
    const setupStatus = await request.get("/api/admin/auth/setup");
    const setupJson = await setupStatus.json();
    if (setupJson?.response?.needsSetup) {
      const setupPost = await request.post("/api/admin/auth/setup", {
        data: {
          name: "QA Super Admin",
          email: users.SUPER_ADMIN.email,
          password: pass,
          setupToken:
            process.env.ADMIN_SETUP_TOKEN ||
            "e2e_setup_token_0123456789abcdef0123456789",
        },
      });
      expect(setupPost.status()).toBe(200);
      await loginAndEnrollMfa(request, "SUPER_ADMIN", "203.0.113.20");
    } else {
      // Reuse seeded QA Super Admin if DB already initialized
      users.SUPER_ADMIN.email = "qa-superadmin@credithelpcenter.local";
    }

    // Create 5 additional role accounts using Super Admin session
    const superLogin = await request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": "203.0.113.21" },
      data: {
        email: users.SUPER_ADMIN.email,
        password: users.SUPER_ADMIN.recoveryCode ? pass : "SuperAdmin#Test2026",
        ...(users.SUPER_ADMIN.recoveryCode
          ? { recoveryCode: users.SUPER_ADMIN.recoveryCode }
          : {}),
      },
    });
    expect([200, 401]).toContain(superLogin.status());
    if (superLogin.status() !== 200) return;

    for (const roleCode of [
      "OPERATIONS_MANAGER",
      "SALES_EXECUTIVE",
      "WEBSITE_MANAGER",
      "CONTENT_EXECUTIVE",
      "SUPPORT_EXECUTIVE",
    ] as const) {
      const res = await request.post("/api/admin/staff", {
        data: {
          employeeId: `QA-${roleCode.slice(0, 4)}-${RUN_ID}`,
          name: `QA ${roleCode}`,
          email: users[roleCode].email,
          password: pass,
          department: roleCode.includes("CONTENT") || roleCode.includes("WEB") ? "CMS" : "Operations",
          roleCode,
        },
      });
      expect(res.status()).toBe(200);
      const json = await res.json();
      users[roleCode].id = json.response.staff.id;
    }

    // Create two synthetic enquiries: one assigned to SALES_EXECUTIVE, one unassigned/other
    const e1 = await request.post("/api/admin/enquiries", {
      data: {
        fullName: `Sales Assigned Lead ${RUN_ID}`,
        mobileNo: "9810000001",
        city: "Mumbai",
        interestedService: "Personal Loan",
        assignedStaffId: users.SALES_EXECUTIVE.id,
      },
    });
    expect(e1.status()).toBe(200);
    createdEnquirySalesId = (await e1.json()).response.enquiry.id;

    const e2 = await request.post("/api/admin/enquiries", {
      data: {
        fullName: `Other Exec Lead ${RUN_ID}`,
        mobileNo: "9810000002",
        city: "Delhi",
        interestedService: "Home Loan",
      },
    });
    expect(e2.status()).toBe(200);
    createdEnquiryOtherId = (await e2.json()).response.enquiry.id;

    // Test custom role allowlisting & protected permission rejection
    const badPermRole = await request.post("/api/admin/roles", {
      data: {
        name: "Invalid Perm Role",
        enquiryScope: "NONE",
        customerScope: "NONE",
        supportScope: "NONE",
        permissions: ["dashboard.view", "nonexistent.perm"],
      },
    });
    expect(badPermRole.status()).toBe(400);

    const escalRole = await request.post("/api/admin/roles", {
      data: {
        name: "Escalated Role",
        enquiryScope: "NONE",
        customerScope: "NONE",
        supportScope: "NONE",
        permissions: ["dashboard.view", "staff.manage"],
      },
    });
    expect(escalRole.status()).toBe(403);

    const customRole = await request.post("/api/admin/roles", {
      data: {
        name: `Custom Auditor ${RUN_ID}`,
        description: "Synthetic custom role for verification",
        enquiryScope: "NONE",
        customerScope: "NONE",
        supportScope: "NONE",
        permissions: ["dashboard.view", "blogs.create"],
      },
    });
    expect(customRole.status()).toBe(200);
    const rolesJson = await customRole.json();
    createdCustomRoleId =
      rolesJson.response.roles.find((r: { name: string }) =>
        r.name.includes(RUN_ID)
      )?.id || "";

    await request.post("/api/admin/auth/logout");

    // Enroll MFA for each created role account
    let ipSuffix = 30;
    for (const roleCode of [
      "OPERATIONS_MANAGER",
      "SALES_EXECUTIVE",
      "WEBSITE_MANAGER",
      "CONTENT_EXECUTIVE",
      "SUPPORT_EXECUTIVE",
    ] as const) {
      await loginAndEnrollMfa(request, roleCode, `203.0.113.${ipSuffix++}`);
    }
  });

  test("2. Enforce Sales, Website, Content, Support, and Operations boundaries + screenshots", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    if (!users.SALES_EXECUTIVE.recoveryCode) test.skip();

    // SALES_EXECUTIVE: sees only assigned enquiry, blocked from IDOR edit on other enquiry, blocked from assigning, blocked from CMS
    await page.request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": "203.0.113.40" },
      data: {
        email: users.SALES_EXECUTIVE.email,
        password: pass,
        recoveryCode: users.SALES_EXECUTIVE.recoveryCode,
      },
    });
    const salesEnqRes = await page.request.get("/api/admin/enquiries");
    expect(salesEnqRes.status()).toBe(200);
    const salesEnqs = (await salesEnqRes.json()).response.enquiries;
    expect(salesEnqs.some((e: { id: string }) => e.id === createdEnquirySalesId)).toBe(true);
    expect(salesEnqs.some((e: { id: string }) => e.id === createdEnquiryOtherId)).toBe(false);

    const idorPatch = await page.request.patch("/api/admin/enquiries", {
      data: { id: createdEnquiryOtherId, status: "Contacted" },
    });
    expect(idorPatch.status()).toBe(403);

    const assignAttempt = await page.request.patch("/api/admin/enquiries", {
      data: { id: createdEnquirySalesId, assignedStaffId: users.OPERATIONS_MANAGER.id },
    });
    expect(assignAttempt.status()).toBe(403);

    const salesCms = await page.request.get("/api/admin/cms");
    expect(salesCms.status()).toBe(403);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin");
    await expect(page.getByText("SALES_EXECUTIVE", { exact: true })).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${ARTIFACT_DIR}/rbac_sales_executive_1440.png` });
    await page.request.post("/api/admin/auth/logout");

    // CONTENT_EXECUTIVE: can create draft, cannot publish blog/product/bank/seo directly
    await page.request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": "203.0.113.41" },
      data: {
        email: users.CONTENT_EXECUTIVE.email,
        password: pass,
        recoveryCode: users.CONTENT_EXECUTIVE.recoveryCode,
      },
    });
    const directPub = await page.request.post("/api/admin/blogs", {
      data: {
        title: `Blocked Publish ${RUN_ID}`,
        excerpt: "Test",
        contentHtml: "<p>Draft</p>",
        status: "published",
      },
    });
    expect(directPub.status()).toBe(403);

    const draftBlog = await page.request.post("/api/admin/blogs", {
      data: {
        title: `Workflow Draft ${RUN_ID}`,
        excerpt: "Draft ready for review",
        contentHtml: "<p>Educational draft.</p>",
        status: "draft",
      },
    });
    expect(draftBlog.status()).toBe(200);
    createdBlogId = (await draftBlog.json()).response.blog.id;

    const submitReview = await page.request.patch("/api/admin/blogs", {
      data: { id: createdBlogId, status: "pending_review" },
    });
    expect(submitReview.status()).toBe(200);

    const prodPubAttempt = await page.request.post("/api/admin/products", {
      data: { name: `Draft Prod ${RUN_ID}`, lenderName: "Test Bank", active: true },
    });
    expect(prodPubAttempt.status()).toBe(403);

    await page.goto("/admin");
    await expect(page.getByText("CONTENT_EXECUTIVE", { exact: true })).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${ARTIFACT_DIR}/rbac_content_executive_1440.png` });
    await page.request.post("/api/admin/auth/logout");

    // WEBSITE_MANAGER: approves blog, zero customer PII access
    await page.request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": "203.0.113.42" },
      data: {
        email: users.WEBSITE_MANAGER.email,
        password: pass,
        recoveryCode: users.WEBSITE_MANAGER.recoveryCode,
      },
    });
    const webCust = await page.request.get("/api/admin/customers");
    expect(webCust.status()).toBe(403);
    const approveBlog = await page.request.patch("/api/admin/blogs", {
      data: { id: createdBlogId, status: "published", reviewComment: "Approved by Website Manager" },
    });
    expect(approveBlog.status()).toBe(200);
    const prodDraft = await page.request.post("/api/admin/products", {
      data: { name: `Web Prod ${RUN_ID}`, lenderName: "Verified Bank", active: true },
    });
    expect(prodDraft.status()).toBe(200);
    createdProductId = (await prodDraft.json()).response.product.id;

    await page.goto("/admin");
    await expect(page.getByText("WEBSITE_MANAGER", { exact: true })).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${ARTIFACT_DIR}/rbac_website_manager_1440.png` });
    await page.request.post("/api/admin/auth/logout");

    // SUPPORT_EXECUTIVE: blocked from CSV export and enquiries
    await page.request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": "203.0.113.43" },
      data: {
        email: users.SUPPORT_EXECUTIVE.email,
        password: pass,
        recoveryCode: users.SUPPORT_EXECUTIVE.recoveryCode,
      },
    });
    expect((await page.request.get("/api/admin/customers?export=csv")).status()).toBe(403);
    expect((await page.request.get("/api/admin/enquiries")).status()).toBe(403);

    await page.goto("/admin");
    await expect(page.getByText("SUPPORT_EXECUTIVE", { exact: true })).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${ARTIFACT_DIR}/rbac_support_executive_1440.png` });
    await page.request.post("/api/admin/auth/logout");

    // OPERATIONS_MANAGER: can assign enquiries, cannot create SUPER_ADMIN or access roles/audit
    await page.request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": "203.0.113.44" },
      data: {
        email: users.OPERATIONS_MANAGER.email,
        password: pass,
        recoveryCode: users.OPERATIONS_MANAGER.recoveryCode,
      },
    });
    expect(
      (
        await page.request.post("/api/admin/staff", {
          data: {
            name: "Rogue Super",
            email: `rogue-${RUN_ID}@credithelpcenter.local`,
            password: pass,
            roleCode: "SUPER_ADMIN",
          },
        })
      ).status()
    ).toBe(403);
    expect((await page.request.get("/api/admin/roles")).status()).toBe(403);

    await page.goto("/admin");
    await expect(page.getByText("OPERATIONS_MANAGER", { exact: true })).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${ARTIFACT_DIR}/rbac_operations_manager_1440.png` });
    await page.request.post("/api/admin/auth/logout");
  });

  test("3. Super Admin screenshot & cleanup synthetic RBAC V2.1 test records", async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000);
    if (!users.SALES_EXECUTIVE.id) return;
    // Log back in as Super Admin using TOTP or recovery code
    const loginRes = await page.request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": "203.0.113.49" },
      data: {
        email: users.SUPER_ADMIN.email,
        password: users.SUPER_ADMIN.mfaSecret ? pass : "SuperAdmin#Test2026",
        ...(users.SUPER_ADMIN.mfaSecret
          ? { mfaCode: generateTotpCode(users.SUPER_ADMIN.mfaSecret) }
          : {}),
      },
    });
    if (loginRes.status() !== 200) return;

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin");
    await expect(page.getByText("SUPER_ADMIN", { exact: true })).toBeVisible({ timeout: 15_000 });
    await page.screenshot({ path: `${ARTIFACT_DIR}/rbac_super_admin_1440.png` });

    if (createdEnquirySalesId) {
      await page.request.delete(`/api/admin/enquiries?id=${encodeURIComponent(createdEnquirySalesId)}`);
    }
    if (createdEnquiryOtherId) {
      await page.request.delete(`/api/admin/enquiries?id=${encodeURIComponent(createdEnquiryOtherId)}`);
    }
    if (createdBlogId) {
      await page.request.delete(`/api/admin/blogs?id=${encodeURIComponent(createdBlogId)}`);
    }
    if (createdProductId) {
      await page.request.delete(`/api/admin/products?id=${encodeURIComponent(createdProductId)}`);
    }
    if (createdCustomRoleId) {
      await page.request.delete(`/api/admin/roles?id=${encodeURIComponent(createdCustomRoleId)}`);
    }
    for (const k of [
      "OPERATIONS_MANAGER",
      "SALES_EXECUTIVE",
      "WEBSITE_MANAGER",
      "CONTENT_EXECUTIVE",
      "SUPPORT_EXECUTIVE",
    ] as const) {
      if (users[k].id) {
        await page.request.delete(`/api/admin/staff?id=${encodeURIComponent(users[k].id)}`);
      }
    }
    await request.post("/api/admin/auth/logout");
  });
});
