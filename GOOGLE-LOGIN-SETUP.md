# Google login setup for Crystal AI v0.3

Crystal AI v0.3 calls `supabase.auth.signInWithOAuth({ provider: 'google' })`. Google credentials stay in Supabase; no Google secret is placed in Vercel or GitHub.

## 1. In Supabase

Open the `xtal` project:

**Authentication -> Sign In / Providers -> Google**

Keep this page open. It shows the Supabase callback URL you must give Google. It normally looks like:

```text
https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
```

Do not substitute `https://crystal-ecru.vercel.app/auth/callback` in the Google Cloud redirect-URI field. Google first returns to Supabase; Supabase then returns the browser to Crystal AI.

## 2. In Google Auth Platform / Google Cloud

Create or choose a Google Cloud project, then configure the Google Auth Platform.

### Audience
Use an External audience if the community tool should allow normal Google users outside your organization. While the app remains in Testing, add your own Google account as a test user. Publish the app when ready for broader login.

### Data Access
For normal sign-in, Supabase needs basic identity scopes such as openid, email and profile. Do not request unrelated Google data scopes.

### Client
Create an **OAuth client ID -> Web application**.

Authorized JavaScript origins:

```text
https://crystal-ecru.vercel.app
```

Optional local development origin:

```text
http://localhost:3000
```

Authorized redirect URI:

```text
COPY THE EXACT CALLBACK URL SHOWN ON SUPABASE -> GOOGLE PROVIDER
```

Example shape only:

```text
https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
```

Save the Google Client ID and Client Secret.

## 3. Back in Supabase

In **Authentication -> Sign In / Providers -> Google**:

- Enable Google.
- Paste the Google Client ID.
- Paste the Google Client Secret.
- Save.

Email can remain enabled as a fallback, but it is no longer the primary sign-in in the v0.3 UI.

## 4. Supabase URL Configuration

Keep the production Site URL:

```text
https://crystal-ecru.vercel.app
```

Keep an allowed redirect covering the v0.3 callback page:

```text
https://crystal-ecru.vercel.app/**
```

Optional local development:

```text
http://localhost:3000/**
```

## 5. Vercel

No Google Client ID or Google Client Secret is required in Vercel for this Supabase OAuth flow.

Keep:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=https://crystal-ecru.vercel.app
```

Deploy v0.3, open Crystal AI and click **Continue with Google**.

## 6. Expected flow

```text
Crystal AI
  -> Supabase Auth
  -> Google consent/login
  -> Supabase /auth/v1/callback
  -> https://crystal-ecru.vercel.app/auth/callback
  -> Crystal AI signed-in session
```
