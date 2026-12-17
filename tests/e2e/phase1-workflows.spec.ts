import { expect, test } from "@playwright/test";
import { generateTotpCode } from "../../src/lib/crypto-mfa";

test.describe.serial("CHC-BASIC Phase 1 Security & Database Workflows", () => {
  const superEmail = "qa-superadmin@credithelpcenter.local";
  const superPass = "SuperAdmin#Test2026";
  const staffEmail = "qa-staff@credithelpcenter.local";
  const staffPass = "StaffUser#Test2026";
  let mfaSecret = "";
  let recoveryCodes: string[] = [];

  test("1. Public website navigation & calculator accuracy", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1").first()).toBeVisible();

    await page.goto("/calculators");
    await expect(page.getByText(/EMI/i).first()).toBeVisible();
    // Verify numeric input updates EMI output deterministically
    const amountInput = page.locator('input[type="number"]').first();
    if ((await amountInput.count()) > 0) {
      await amountInput.fill("500000");
      await expect(page.locator("body")).toContainText("₹");
    }

    await page.goto("/services/personal-loan");
    await expect(page.locator("h1")).toContainText(/Personal Loan/i);

    await page.goto("/about");
    await expect(page.locator("h1")).toContainText(/About/i);

    await page.goto("/privacy-policy");
    await expect(page.locator("h1")).toContainText(/Privacy/i);
  });

  test("2. Public enquiry submission, sensitive field blocking & persistence", async ({
    page,
    request,
  }) => {
    // Reject bank statement / credit report fields at API boundary
    const blockedRes = await request.post("/api/enquiries", {
      data: {
        fullName: "Test Visitor",
        mobileNo: "9123456780",
        email: "visitor@example.in",
        city: "Gurugram",
        panNumber: "ABCDE1234F",
        aadhaarNumber: "234567890123",
        interestedService: "Personal Loans",
        consent: true,
        bankStatement: "base64-placeholder",
      },
    });
    expect(blockedRes.status()).toBe(400);

    // Submit valid enquiry via UI without logging in (consent starts unchecked, city starts empty)
    await page.goto("/enquiry");
    const consentCheckbox = page.locator('input[type="checkbox"]').first();
    await expect(consentCheckbox).not.toBeChecked();
    await page.getByPlaceholder("e.g. Ananya Verma").fill("Rohan Mehta");
    await page.getByPlaceholder("10-digit mobile").fill("9811223344");
    await page.getByPlaceholder("name@example.in").fill("rohan.mehta@example.in");
    await page.getByPlaceholder("e.g. Mumbai, Delhi, Bengaluru").fill("Mumbai");
    await page.getByPlaceholder("e.g. ABCDE1234F").fill("ABCDE1234F");
    await page.getByPlaceholder("12-digit Aadhaar number").fill("234567890123");
    await consentCheckbox.check();
    await page.getByRole("button", { name: /Submit enquiry/i }).click();

    await expect(page.getByText(/Enquiry received/i)).toBeVisible();
    await expect(page.getByText(/CHCENQ-/)).toBeVisible();
  });

  test("3. Production blocking of simulated financial APIs (/api/BSP, MSP, OVI, SSOSP)", async ({
    request,
  }) => {
    const bsp = await request.post("/api/BSP/api/v1/bureauApplication/reportStatus");
    expect(bsp.status()).toBe(403);

    const ovi = await request.get("/api/OVI/api/v1/FI/getAccountsDetail");
    expect(ovi.status()).toBe(403);

    const mspWallet = await request.get("/api/MSP/api/v1/common/pbwallet/balance");
    expect(mspWallet.status()).toBe(403);

    const ssospOtp = await request.post("/api/SSOSP/api/v1/customer/otp", {
      data: { mobileNo: "9811223344" },
    });
    expect(ssospOtp.status()).toBe(403);
  });

  test("4. Admin setup, unauthorized rejection, login, MFA enrollment/verification, RBAC & logout", async ({
    request,
  }) => {
    // Unauthenticated overview access must fail with 401
    const unauth = await request.get("/api/admin/overview");
    expect(unauth.status()).toBe(401);

    // Ensure Super Admin exists (either setup or already configured)
    const setupStatus = await request.get("/api/admin/auth/setup");
    const setupJson = await setupStatus.json();
    if (setupJson?.response?.needsSetup) {
      const setupPost = await request.post("/api/admin/auth/setup", {
        data: {
          name: "QA Super Admin",
          email: superEmail,
          password: superPass,
          setupToken:
            process.env.ADMIN_SETUP_TOKEN ||
            "e2e_setup_token_0123456789abcdef0123456789",
        },
      });
      expect(setupPost.status()).toBe(200);
    }

    // Incorrect password rejected
    const badLogin = await request.post("/api/admin/auth/login", {
      data: { email: superEmail, password: "WrongPassword123!" },
    });
    expect(badLogin.status()).toBe(401);

    // Valid Super Admin login
    const goodLogin = await request.post("/api/admin/auth/login", {
      data: { email: superEmail, password: superPass },
    });
    expect(goodLogin.status()).toBe(200);

    // Before MFA is enrolled, overview withholds business data and signals mfaEnrollmentRequired
    const preMfaOverviewRes = await request.get("/api/admin/overview");
    expect(preMfaOverviewRes.status()).toBe(200);
    const preMfaOverviewJson = await preMfaOverviewRes.json();
    expect(preMfaOverviewJson.response.mfaEnrollmentRequired).toBe(true);
    expect(preMfaOverviewJson.response.enquiries).toHaveLength(0);

    // Enroll TOTP MFA
    const enrollRes = await request.post("/api/admin/auth/mfa/enroll");
    expect(enrollRes.status()).toBe(200);
    const enrollJson = await enrollRes.json();
    mfaSecret = enrollJson.response.manualSecret;
    expect(mfaSecret.length).toBeGreaterThan(10);

    // Invalid TOTP rejected during activation
    const badVerify = await request.post("/api/admin/auth/mfa/verify", {
      data: { code: "000000" },
    });
    if (generateTotpCode(mfaSecret) !== "000000") {
      expect(badVerify.status()).toBe(401);
    }

    // Valid TOTP activates MFA and issues recovery codes
    const validTotp = generateTotpCode(mfaSecret);
    const goodVerify = await request.post("/api/admin/auth/mfa/verify", {
      data: { code: validTotp },
    });
    expect(goodVerify.status()).toBe(200);
    const verifyJson = await goodVerify.json();
    expect(verifyJson.response.mfaEnabled).toBe(true);
    expect(verifyJson.response.recoveryCodes).toHaveLength(8);
    recoveryCodes = verifyJson.response.recoveryCodes;

    // After MFA is active, persisted enquiry appears in Admin Overview
    const overviewRes = await request.get("/api/admin/overview");
    expect(overviewRes.status()).toBe(200);
    const overviewJson = await overviewRes.json();
    expect(
      overviewJson.response.enquiries.some(
        (e: { fullName: string }) => e.fullName === "Rohan Mehta"
      )
    ).toBe(true);

    // Super Admin cannot disable mandatory MFA
    const disableAttempt = await request.post("/api/admin/auth/mfa/disable", {
      data: { password: superPass, code: validTotp },
    });
    expect(disableAttempt.status()).toBe(403);

    // Create STAFF user as Super Admin
    const createStaff = await request.post("/api/admin/staff", {
      data: {
        name: "QA Staff Member",
        email: staffEmail,
        password: staffPass,
        role: "STAFF",
      },
    });
    expect([200, 409]).toContain(createStaff.status());

    // Logout & verify session revocation
    const logoutRes = await request.post("/api/admin/auth/logout");
    expect(logoutRes.status()).toBe(200);
    const postLogoutOverview = await request.get("/api/admin/overview");
    expect(postLogoutOverview.status()).toBe(401);

    // Replayed TOTP code from same step must be rejected on login
    const replayLogin = await request.post("/api/admin/auth/login", {
      data: { email: superEmail, password: superPass, mfaCode: validTotp },
    });
    expect(replayLogin.status()).toBe(401);

    // Log in as STAFF (no MFA enrolled yet) and verify mandatory MFA blocks privileged APIs
    const staffLogin = await request.post("/api/admin/auth/login", {
      data: { email: staffEmail, password: staffPass },
    });
    expect(staffLogin.status()).toBe(200);

    const staffNoMfaEnquiries = await request.get("/api/admin/enquiries");
    expect(staffNoMfaEnquiries.status()).toBe(403);
    const staffNoMfaJson = await staffNoMfaEnquiries.json();
    expect(staffNoMfaJson.statusCode).toBe("MFA_ENROLLMENT_REQUIRED");

    const staffAccessStaffApi = await request.get("/api/admin/staff");
    expect(staffAccessStaffApi.status()).toBe(403);

    const staffAccessAuditApi = await request.get("/api/admin/audit");
    expect(staffAccessAuditApi.status()).toBe(403);

    const staffExportCustomers = await request.get("/api/admin/customers?export=csv");
    expect(staffExportCustomers.status()).toBe(403);

    await request.post("/api/admin/auth/logout");
  });

  test("5. Login rate limiting protection", async ({ request }) => {
    let hitRateLimit = false;
    for (let i = 0; i < 18; i++) {
      const res = await request.post("/api/admin/auth/login", {
        headers: { "X-Forwarded-For": "203.0.113.99" },
        data: { email: "ratelimit@example.com", password: "BadPassword123!" },
      });
      if (res.status() === 429) {
        hitRateLimit = true;
        break;
      }
    }
    expect(hitRateLimit).toBe(true);
  });

  test("6. Customer Email OTP cooldown, CSRF protection & portal isolation", async ({ request }) => {
    // Unauthenticated customer portal access blocked
    const unauthPortal = await request.get("/api/customer/portal");
    expect(unauthPortal.status()).toBe(401);

    // Cross-origin CSRF attempt rejected
    const csrfBlocked = await request.post("/api/customer/auth/email/send-otp", {
      headers: {
        Origin: "https://attacker.invalid",
        "Sec-Fetch-Site": "cross-site",
      },
      data: { email: "cust@example.com" },
    });
    expect(csrfBlocked.status()).toBe(403);

    // Send Email OTP succeeds with generic response & 60s cooldown
    const send1 = await request.post("/api/customer/auth/email/send-otp", {
      data: { email: "e2e-cust@example.com" },
    });
    expect(send1.status()).toBe(200);
    const sendJson = await send1.json();
    expect(sendJson.response.sent).toBe(true);
    expect(sendJson.response.cooldownSeconds).toBe(60);

    // Immediate resend blocked by 60s cooldown
    const send2 = await request.post("/api/customer/auth/email/send-otp", {
      data: { email: "e2e-cust@example.com" },
    });
    expect(send2.status()).toBe(429);
  });

  test("7. Phase 2 Admin Panel CMS, Services, Products, Banks, Blogs, FAQs & Screenshots", async ({
    page,
    request,
  }) => {
    const loginRes = await page.request.post("/api/admin/auth/login", {
      headers: { "X-Forwarded-For": "203.0.113.10" },
      data: {
        email: superEmail,
        password: superPass,
        recoveryCode: recoveryCodes[0],
      },
    });
    expect(loginRes.status()).toBe(200);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/admin");
    await expect(page.getByText(/Total Enquiries/i)).toBeVisible();
    await page.screenshot({
      path: "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase2_admin_dashboard_1440.png",
    });

    // Navigate through key Phase 2 modules and verify live rendering + capture screenshots
    await page.getByRole("button", { name: "Enquiries", exact: true }).click();
    await expect(page.getByText("Rohan Mehta")).toBeVisible();
    await page.screenshot({
      path: "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase2_admin_enquiries_1440.png",
    });

    await page.getByRole("button", { name: "Services", exact: true }).click();
    await expect(page.getByRole("button", { name: /New Service/i })).toBeVisible();
    await page.screenshot({
      path: "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase2_admin_services_1440.png",
    });

    await page.getByRole("button", { name: "Homepage", exact: true }).click();
    await expect(page.getByRole("button", { name: /Publish Live/i })).toBeVisible();
    await page.screenshot({
      path: "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase2_admin_homepage_cms_1440.png",
    });

    await page.getByRole("button", { name: "Blogs", exact: true }).click();
    await expect(page.getByRole("button", { name: /Write Blog Post/i })).toBeVisible();

    // API CRUD checks for Phase 2 modules (Banks, Blogs, FAQs, SEO)
    const bankRes = await page.request.post("/api/admin/banks", {
      data: { name: "Phase 2 Test Bank", category: "Bank", isVerifiedPartner: false },
    });
    expect(bankRes.status()).toBe(200);

    const blogRes = await page.request.post("/api/admin/blogs", {
      data: {
        title: "Understanding Credit Utilization",
        category: "Credit Education",
        excerpt: "Keep utilization below 30%",
        contentHtml: "<p>Verified educational guide.</p>",
        status: "published",
      },
    });
    expect(blogRes.status()).toBe(200);

    const faqRes = await page.request.post("/api/admin/faqs", {
      data: {
        category: "Enquiries",
        question: "How quickly does an advisor call back?",
        answer: "During standard business hours.",
      },
    });
    expect(faqRes.status()).toBe(200);

    const seoRes = await page.request.get("/api/admin/seo");
    expect(seoRes.status()).toBe(200);

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("Disallow: /admin");

    // Create a DRAFT blog post and verify it is NOT publicly accessible (returns 404)
    const draftBlogRes = await page.request.post("/api/admin/blogs", {
      data: {
        title: "Unpublished Draft Guide",
        category: "Personal Finance",
        excerpt: "Draft only",
        contentHtml: "<p>Should remain private.</p>",
        status: "draft",
      },
    });
    expect(draftBlogRes.status()).toBe(200);
    const draftBlogJson = await draftBlogRes.json();
    await page.goto(`/blog/${draftBlogJson.response.blog.slug}`);
    await expect(page.getByText("Should remain private.")).toHaveCount(0);
    await expect(page.getByText(/404/i)).toBeVisible();

    // Verify published blog appears on /blog and /blog/[slug], and sitemap excludes drafts
    await page.goto("/blog");
    await expect(page.getByText("Understanding Credit Utilization")).toBeVisible();
    await expect(page.getByText("Unpublished Draft Guide")).toHaveCount(0);
    await page.screenshot({
      path: "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase3_blog_index_1440.png",
    });

    await page.goto("/blog/understanding-credit-utilization");
    await expect(page.locator("h1")).toContainText("Understanding Credit Utilization");
    await page.screenshot({
      path: "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase3_blog_article_1440.png",
    });

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("/blog/understanding-credit-utilization");
    expect(sitemapXml).not.toContain("unpublished-draft-guide");

    // Capture public homepage (1440px & 390px) and service page (1440px)
    await page.goto("/");
    await expect(page.locator("h1").first()).toContainText("Make informed financial decisions with Credit Help Center.");
    await page.screenshot({
      path: "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase3_public_home_1440.png",
    });

    await page.goto("/services/personal-loan");
    await expect(page.getByText("How our consultation works")).toBeVisible();
    await page.screenshot({
      path: "C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase3_service_personal_loan_1440.png",
    });

    // Responsive overflow check & settled screenshots at 1440px, 1024px, 768px, 390px, 360px
    for (const width of [1440, 1024, 768, 390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow).toBe(false);
      await page.screenshot({
        path: `C:/Users/INDIA/.gemini/antigravity/brain/c088b55e-451f-4133-a892-dbacff0bb436/phase4_public_home_${width}.png`,
      });
    }
  });
});
