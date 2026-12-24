# Switching on sign-in

Without any of this, Cape Street works with guests and the device lock. Each step below adds more. A button appears in the app only after you switch that way in on, so you can stop whenever you like.

Checked in December 2026. Dashboards move things around, so names may differ a little. For anything with a price, check the current price before you pay.

**Start with Google and GitHub.** They cost nothing. Add email next. Leave phone codes for last, because every text costs money.

## 1. Set up Supabase (free, about 15 minutes)

1. Make an account at [supabase.com](https://supabase.com) and create a project. Mumbai is the closest region for India. Keep the database password somewhere safe.
2. Open **SQL Editor**, paste all of [`cloud/schema.sql`](../cloud/schema.sql), and press **Run**. It's safe to run twice.
3. Press **Connect** at the top, or open **Settings, API Keys**. Copy the **Project URL** and the **publishable key** (it starts with `sb_publishable_`). Never use the secret key in this app.
4. In Vercel, open your project, then **Settings, Environment Variables**, and add:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | the Project URL |
   | `VITE_SUPABASE_ANON_KEY` | the publishable key |

   Both are meant to be public. Redeploy, because Vercel only reads them while building.
5. In Supabase, open **Authentication, URL Configuration**. Set **Site URL** to `https://capestreet.vercel.app`. Under **Redirect URLs** add `https://capestreet.vercel.app/` and, for your own computer, `http://localhost:5173/`.
6. In the Authentication settings, switch on **manual linking** if you want people to add a second way in to one account.

The free plan covers 50,000 people a month. A free project is paused after about a week with little use, and nobody can sign in until you press **Resume** in the dashboard. Supabase emails you first.

## 2. Two addresses you'll need again and again

- **Callback address:** `https://YOUR-PROJECT.supabase.co/auth/v1/callback`. Supabase shows it on each provider's page. Paste this one into Google, Apple and the others. Don't paste the Cape Street address there.
- **Privacy and terms pages:** `https://capestreet.vercel.app/#privacy` and `https://capestreet.vercel.app/#terms`. If a form refuses an address with a `#`, it needs a plain page of its own.

For every company below, the last step is the same: in Supabase open **Authentication, Sign In / Providers**, open that company, switch it on, paste the ID and the secret, and save. The button shows up in the app within about 10 minutes.

## 3. Web sign-ins

### Google (free)
1. In [Google Cloud](https://console.cloud.google.com) create a project and open **Google Auth Platform**.
2. Under **Branding** add the app name, your email and the privacy address. Under **Audience** choose **External**.
3. Under **Clients** create a **Web application**. Add `https://capestreet.vercel.app` as a JavaScript origin, and the callback address as a redirect URI.
4. Copy the client ID and secret into Supabase.
5. Under **Audience** press **Publish app**, or only testers you've listed can get in.

People will see your `supabase.co` address on Google's page. Showing your own name there needs Google's brand check and a custom Supabase domain, which is a paid extra.

### GitHub (free)
Open [Developer settings, OAuth Apps](https://github.com/settings/developers) and press **New OAuth App**. The homepage is `https://capestreet.vercel.app`, and the authorization callback URL is the callback address. Generate a client secret.

### Discord (free)
In the [developer portal](https://discord.com/developers/applications) press **New Application**, open **OAuth2**, add the callback address under **Redirects**, and copy the ID and secret.

### Microsoft (free to use, but you need an Azure directory)
1. Sign in at [portal.azure.com](https://portal.azure.com). A new account may ask for a card to check who you are.
2. Open **Microsoft Entra ID, App registrations, New registration**. Choose accounts in any directory **and personal Microsoft accounts**. Add the callback address as a **Web** redirect.
3. Under **Certificates & secrets** make a client secret and copy its **Value**, not its ID.
4. In Supabase it's called **Azure**. The secret runs out on the date you chose, so put a reminder in your calendar.

### Apple (paid)
You need the [Apple Developer Program](https://developer.apple.com/programs/), which has been 99 US dollars a year. Check the current price.
1. Create an **App ID** with **Sign in with Apple** on, then a **Services ID** linked to it.
2. On the Services ID, the domain is `YOUR-PROJECT.supabase.co` and the return URL is the callback address.
3. Create a **Key** for Sign in with Apple and download the `.p8` file. You can only download it once.
4. Use the generator in [Supabase's Apple guide](https://supabase.com/docs/guides/auth/social-login/auth-apple) to turn it into a secret. In Supabase, put the Services ID first under Client IDs.
5. **Make a new secret every 6 months** or Apple sign-in stops working.

If the iPhone app ever offers Google or another company's sign-in, Apple's rules ask for a privacy-friendly choice such as Sign in with Apple beside it. Right now the app offers neither.

### Facebook (free)
In [Meta for Developers](https://developers.facebook.com) create an app and add **Facebook Login**. Put the callback address in **Valid OAuth Redirect URIs**, and make sure the `email` permission is added. Until you switch the app to **Live**, only its testers can sign in. Going live needs an icon, the privacy address, and sometimes a review.

### LinkedIn (free)
Create an app at [LinkedIn Developers](https://www.linkedin.com/developers/apps). It asks for a LinkedIn Page, so make one for Cape Street. Under **Products** request **Sign In with LinkedIn using OpenID Connect**, and add the callback address under **Auth**. In Supabase choose **LinkedIn (OIDC)**, not the older one.

### X (may cost money)
X now charges for its developer service by use. Check the current price first. Create a project at [developer.x.com](https://developer.x.com), set up user authentication as a **Web App**, turn on **Request email from users**, and add the callback address, the site, and the terms and privacy addresses. In Supabase use **X / Twitter (OAuth 2.0)**.

Supabase doesn't yet list this one publicly, so the app can't see it by itself. Also add `VITE_SIGN_IN_ALSO` with the value `x` in Vercel and redeploy.

## 4. Email codes

Supabase's own mailer only writes to people on your Supabase team, and only 2 emails an hour. For everyone else you need a mail service.

1. Pick one, such as Resend, Brevo or ZeptoMail. Most have a free amount. Check the current limits. Many need a domain name you own.
2. In Supabase open the Authentication email settings and fill in its **SMTP** details.
3. Under **Email Templates**, edit both **Confirm sign up** and **Magic link**. New people get the first and returning people get the second. Replace the link with: `Your Cape Street code is {{ .Token }}`
4. In the Email provider settings, set the code length to **6**. The app also accepts up to 10.

## 5. Phone codes

**Every text costs money, sent to a real person or to a cheat.** Fraudsters make sites send thousands of texts. Before you switch this on, set a spending limit with your provider, allow only the countries you serve, and keep Supabase's limit of 30 texts an hour.

**Try it for free first.** Supabase lets you add test phone numbers with fixed codes on the Phone provider's page. The provider has to be switched on, but made-up Twilio details are enough. This is good for a demo.

With [Twilio](https://www.twilio.com):
1. Make an account and a **Messaging Service** or a **Verify** service.
2. In Supabase open **Phone**, choose **Twilio** or **Twilio Verify**, and paste the Account SID, Auth Token and service SID.
3. Set the code to last 5 to 10 minutes and the length to 6.
4. On Android the code can fill itself in if the text ends with a line like `@capestreet.vercel.app #{{ .Code }}`.

In December 2026 Twilio's page listed about 8 US cents for each text to India. Check the current price. Twilio Verify adds its own fee.

**Texts in India.** Sending through Indian phone companies needs **DLT registration**: your business, your sender name and the exact wording of the text are all approved in advance. It's made for registered businesses. Twilio's international route doesn't need it, but costs more and arrives from a random number. An Indian service such as MSG91 is cheaper once you have DLT, but it has to be connected with Supabase's **Send SMS hook**, which is a small program. Ask for help with that part.

**WhatsApp** works only through Twilio or Twilio Verify, and you need your own approved WhatsApp sender. Rules for sending codes to India have changed before, so check with Twilio. The app shows the WhatsApp choice whenever Twilio is your phone provider, so set it up or people who pick it will get an error.

## 6. Good to know

- **Under-13s** are never shown any of this. They play on the device only, and that's checked again before anything is sent.
- **The phone apps** offer guest, email and phone, and the device lock where the phone allows it. Google refuses to sign people in inside an app's own window.
- **Leave CAPTCHA protection off** in Supabase. The app can't show that puzzle yet, so codes would stop working.
- **Deleting an account** (Settings, Delete my online data) removes the sign-in and the save. It uses the `delete_me` function from step 1.

## When something doesn't work

| What you see | What to check |
| --- | --- |
| No sign-in button at all | The two values in Vercel, then redeploy |
| A company's button is missing | Is it switched on in Supabase? Wait 10 minutes and reload |
| "redirect_uri_mismatch" | The callback address isn't pasted exactly at that company |
| You land on the wrong page after signing in | Redirect URLs in step 1 |
| "We couldn't open your saved hero" | Run `cloud/schema.sql` again |
| "We can't send to that address yet" | Email needs the mail service in step 4 |
| "Adding a second way to sign in isn't switched on" | Manual linking in step 1 |
