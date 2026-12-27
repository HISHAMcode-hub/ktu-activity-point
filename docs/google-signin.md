# Google sign-in: setup and files

Status: code written and checked (lint, type check, 4 tests, production build). Not yet tried against a real Google account.

## Order matters

1. Enable the **before-user-created hook** FIRST (see `docs/auth-and-allocation.md`). Without it, any Google account can sign up.
2. Then turn on the Google provider.
3. Then deploy the sign-in screen.

## 1. Google Cloud (OAuth credentials)

Ask college IT whether the college has a Google Workspace organisation. If it does, create the project inside it, so it belongs to the college and survives your graduation.

1. console.cloud.google.com, create or choose a project.
2. APIs and Services, **OAuth consent screen**. If the project is inside the college Workspace, choose **Internal** (only college accounts can use it). Otherwise choose **External** and publish the app, because in testing mode only listed test users can sign in. The scopes `openid`, `email` and `profile` are enough.
3. APIs and Services, **Credentials**, Create credentials, **OAuth client ID**, type **Web application**.
4. Under **Authorized redirect URIs** add your Supabase callback URL. Copy it from Supabase, Authentication, Providers, Google. It looks like `https://<project-ref>.supabase.co/auth/v1/callback`.
5. Save, then copy the **Client ID** and **Client secret**.

## 2. Supabase

1. Authentication, Providers, **Google**: enable it and paste the Client ID and secret. Leave "skip nonce check" off.
2. Authentication, **URL Configuration**:
   - Site URL: your Vercel address.
   - Redirect URLs, add both:
     - `http://localhost:3000/auth/callback`
     - `https://<your-vercel-address>/auth/callback`
3. Authentication, Hooks, **Before User Created**: choose the Postgres function from `docs/auth-and-allocation.md`.

The client secret lives only in the Supabase dashboard. Never put it in `.env.local`, the repo, or Vercel.

## 3. Vercel

Set the same two variables you already use locally: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Nothing new.

## 4. What each file does

| File | Job |
|---|---|
| `lib/college.ts` | The allowed domain, as a hint for the screen (decision 24) |
| `lib/supabase/env.ts` | Reads the two public settings, fails clearly if missing |
| `lib/supabase/client.ts` | Supabase client for buttons and forms in the browser |
| `lib/supabase/server.ts` | Supabase client for server code. Reads cookies, so pages that use it need `<Suspense>` |
| `lib/supabase/proxy.ts` | Session refresh helper for `proxy.ts` |
| `lib/auth-redirect.ts` | Allows only paths inside this site as the "go next" target (with tests) |
| `components/GoogleSignInButton.tsx` | Starts the Google sign-in |
| `components/LoginNotice.tsx` | Fixed error message after a failed sign-in |
| `app/login/page.tsx` | The sign-in page (replaces the password form) |
| `app/auth/callback/route.ts` | Swaps Google's code for a session, then redirects |
| `app/auth/signout/route.ts` | Signs out (POST only) |

## 5. proxy.ts (Dev A already has one: merge, do not replace)

`proxy.ts` must call `updateSession` on each request so sessions stay fresh. Roughly:

```ts
import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "./lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const path = request.nextUrl.pathname;
  const needsLogin = ["/student", "/sfa", "/admin"].some((p) => path === p || path.startsWith(p + "/"));
  if (!user && needsLogin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
```

Redirecting to the login page is only for convenience. The real protection is Row Level Security. While the screens still use demo data, adding this redirect locks the demo pages, so add it when the real data goes in.

## 6. Test checklist

- [ ] A personal Gmail account is refused (hook enabled) and the login page shows the fixed message.
- [ ] A college account signs in and lands on the home page.
- [ ] Refreshing a page keeps the user signed in.
- [ ] POST to `/auth/signout` signs out. A plain link to it does nothing (405).
- [ ] `/auth/callback?next=//evil.com` never leaves the site.
- [ ] `.env.local` is still ignored by Git (`git status`).

## 7. Still to do (Dev A)

- Profile trigger, role and status rules, allocation function.
- Send new students to the profile form and pending students to the waiting screen (see the TODO in the callback route).
- Delete the old password screens (`LoginForm`, forgot password, set password) once decision 25 is settled.
