import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import app from "../src/app.js";
import prisma from "../src/config/prisma.js";

const runId = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const userA = {
  name: "Test Alice",
  email: `alice-${runId}@jobpilot.test`,
  password: "StrongPassword!123",
};
const userB = {
  name: "Test Bob",
  email: `bob-${runId}@jobpilot.test`,
  password: "StrongPassword!456",
};

let server: Server;
let baseUrl: string;

function parseCookies(setCookieHeader: string[]): Record<string, string> {
  const jar: Record<string, string> = {};
  for (const header of setCookieHeader) {
    const pair = header.split(";")[0];
    const eqIdx = pair.indexOf("=");
    if (eqIdx > 0) {
      jar[pair.slice(0, eqIdx).trim()] = pair.slice(eqIdx + 1).trim();
    }
  }
  return jar;
}

function cookieString(jar: Record<string, string>): string {
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

async function loginClient(email: string, password: string) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const setCookies = res.headers.getSetCookie();
  const jar = parseCookies(setCookies);
  const body = (await res.json()) as {
    success: boolean;
    csrfToken?: string;
    user?: { id: string; email: string; password?: string };
    message?: string;
  };
  return { res, jar, body };
}

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => resolve());
  });
  const addr = server.address();
  assert(addr && typeof addr === "object");
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  // Always clean up synthetic test accounts and cascaded records
  await prisma.user.deleteMany({
    where: { email: { in: [userA.email, userB.email] } },
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

describe("JobPilot API Integration Tests", () => {
  let aliceCookies: Record<string, string> = {};
  let aliceCsrf = "";
  let bobCookies: Record<string, string> = {};
  let bobCsrf = "";
  let createdAppId = "";

  it("health check returns ok", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { status: string };
    assert.equal(body.status, "ok");
  });

  it("rejects unauthenticated access to protected endpoints", async () => {
    const res = await fetch(`${baseUrl}/api/applications`);
    assert.equal(res.status, 401);

    const meRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(meRes.status, 401);
  });

  it("validates signup input and creates users without leaking passwords", async () => {
    const badRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "not-an-email", password: "123" }),
    });
    assert.equal(badRes.status, 400);

    const resA = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userA),
    });
    assert.equal(resA.status, 201);
    const bodyA = (await resA.json()) as { user: Record<string, unknown> };
    assert.equal(bodyA.user.email, userA.email);
    assert.equal("password" in bodyA.user, false);

    // Duplicate email rejected with 409
    const dupRes = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userA),
    });
    assert.equal(dupRes.status, 409);

    const resB = await fetch(`${baseUrl}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userB),
    });
    assert.equal(resB.status, 201);
  });

  it("returns generic error on invalid login credentials (no email enumeration)", async () => {
    const wrongPass = await loginClient(userA.email, "WrongPassword!99");
    assert.equal(wrongPass.res.status, 401);
    assert.equal(wrongPass.body.message, "Invalid email or password");

    const unknownEmail = await loginClient(`unknown-${runId}@jobpilot.test`, "AnyPassword!99");
    assert.equal(unknownEmail.res.status, 401);
    assert.equal(unknownEmail.body.message, "Invalid email or password");
  });

  it("logs in with HttpOnly session cookie + CSRF token and verifies /me", async () => {
    const loginA = await loginClient(userA.email, userA.password);
    assert.equal(loginA.res.status, 200);
    assert.ok(loginA.jar.jp_session);
    assert.ok(loginA.body.csrfToken);
    assert.equal("password" in (loginA.body.user ?? {}), false);
    const rawCookies = loginA.res.headers.getSetCookie();
    const sessionHeader = rawCookies.find((c) => c.startsWith("jp_session="));
    assert.ok(sessionHeader?.toLowerCase().includes("httponly"));

    aliceCookies = loginA.jar;
    aliceCsrf = loginA.body.csrfToken!;

    const loginB = await loginClient(userB.email, userB.password);
    assert.equal(loginB.res.status, 200);
    bobCookies = loginB.jar;
    bobCsrf = loginB.body.csrfToken!;

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: cookieString(aliceCookies) },
    });
    assert.equal(meRes.status, 200);
    const meBody = (await meRes.json()) as { user: { email: string } };
    assert.equal(meBody.user.email, userA.email);
  });

  it("blocks state-changing requests missing CSRF token", async () => {
    const res = await fetch(`${baseUrl}/api/applications`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieString(aliceCookies),
      },
      body: JSON.stringify({ companyName: "Acme", jobTitle: "Engineer" }),
    });
    assert.equal(res.status, 403);
  });

  it("creates, updates status with history, and enforces strict user isolation", async () => {
    const createRes = await fetch(`${baseUrl}/api/applications`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieString(aliceCookies),
        "X-CSRF-Token": aliceCsrf,
      },
      body: JSON.stringify({
        companyName: "Stripe",
        jobTitle: "Backend Engineer",
        source: "LINKEDIN",
        status: "APPLIED",
        workMode: "REMOTE",
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { application: { id: string } };
    createdAppId = created.application.id;

    // Bob MUST NOT be able to read, update, or delete Alice's application
    const bobRead = await fetch(`${baseUrl}/api/applications/${createdAppId}`, {
      headers: { Cookie: cookieString(bobCookies) },
    });
    assert.equal(bobRead.status, 404);

    const bobDelete = await fetch(`${baseUrl}/api/applications/${createdAppId}`, {
      method: "DELETE",
      headers: {
        Cookie: cookieString(bobCookies),
        "X-CSRF-Token": bobCsrf,
      },
    });
    assert.equal(bobDelete.status, 404);

    // Alice updates status to INTERVIEW and checks history
    const statusRes = await fetch(`${baseUrl}/api/applications/${createdAppId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieString(aliceCookies),
        "X-CSRF-Token": aliceCsrf,
      },
      body: JSON.stringify({ status: "INTERVIEW", note: "Recruiter reached out" }),
    });
    assert.equal(statusRes.status, 200);

    const detailRes = await fetch(`${baseUrl}/api/applications/${createdAppId}`, {
      headers: { Cookie: cookieString(aliceCookies) },
    });
    const detail = (await detailRes.json()) as {
      application: { status: string; statusHistory: Array<{ toStatus: string }> };
    };
    assert.equal(detail.application.status, "INTERVIEW");
    assert.equal(detail.application.statusHistory.length, 2);
  });

  it("computes real analytics from PostgreSQL records", async () => {
    const res = await fetch(`${baseUrl}/api/analytics`, {
      headers: { Cookie: cookieString(aliceCookies) },
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as {
      summary: { totalApplications: number; responseRate: number; interviewConversionRate: number };
    };
    assert.equal(data.summary.totalApplications, 1);
    assert.equal(data.summary.responseRate, 100);
    assert.equal(data.summary.interviewConversionRate, 100);

    // Bob's analytics remain 0 (isolated)
    const bobRes = await fetch(`${baseUrl}/api/analytics`, {
      headers: { Cookie: cookieString(bobCookies) },
    });
    const bobData = (await bobRes.json()) as { summary: { totalApplications: number } };
    assert.equal(bobData.summary.totalApplications, 0);
  });

  it("rejects disguised non-PDF resume uploads via magic-byte check", async () => {
    const form = new FormData();
    const fakePdf = new Blob(["not actually a pdf"], { type: "application/pdf" });
    form.append("file", fakePdf, "resume.pdf");
    form.append("name", "Fake PDF");

    const res = await fetch(`${baseUrl}/api/resumes`, {
      method: "POST",
      headers: {
        Cookie: cookieString(aliceCookies),
        "X-CSRF-Token": aliceCsrf,
      },
      body: form,
    });
    assert.equal(res.status, 400);
  });

  it("reports honest AI configuration status without fake responses", async () => {
    const statusRes = await fetch(`${baseUrl}/api/ai/status`, {
      headers: { Cookie: cookieString(aliceCookies) },
    });
    assert.equal(statusRes.status, 200);
    const status = (await statusRes.json()) as { configured: boolean };
    assert.equal(typeof status.configured, "boolean");

    if (!status.configured) {
      const assistRes = await fetch(`${baseUrl}/api/ai/assist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieString(aliceCookies),
          "X-CSRF-Token": aliceCsrf,
        },
        body: JSON.stringify({
          task: "interview_questions",
          companyName: "Stripe",
          jobTitle: "Backend Engineer",
        }),
      });
      assert.equal(assistRes.status, 503);
    }
  });

  it("deletes application and logs out cleanly", async () => {
    const delRes = await fetch(`${baseUrl}/api/applications/${createdAppId}`, {
      method: "DELETE",
      headers: {
        Cookie: cookieString(aliceCookies),
        "X-CSRF-Token": aliceCsrf,
      },
    });
    assert.equal(delRes.status, 200);

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: {
        Cookie: cookieString(aliceCookies),
        "X-CSRF-Token": aliceCsrf,
      },
    });
    assert.equal(logoutRes.status, 200);
  });
});
