# To do: turn on Google login

The code is done. These steps need your Google and Vercel accounts. Until step 4 is finished, nobody can sign
in on the live site.

## 1. Create the Google login key

- [ ] Open [Google Cloud Console](https://console.cloud.google.com/auth/clients) and create a project. Fill in
      the app's name and your email, and choose **External**.
- [ ] Under **Clients**, create a **Web application** with these two redirect addresses:
  - `http://localhost:4360/api/auth/callback/google`
  - `https://<your-app>.vercel.app/api/auth/callback/google`
- [ ] Under **Audience**, press **Publish app**, so that anyone you invite can sign in.

## 2. Set it up on your computer

- [ ] In `.env.local`, fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. `BETTER_AUTH_SECRET` is needed too.
      Make one with `openssl rand -base64 32` if it's missing.
- [ ] Delete the lines with `CLERK` in their name from `.env.local`.

Never put these values in this file or anywhere else in the repo. It is public.

## 3. Keep the groups from before

Do this before signing in for the first time, with the app stopped.

- [ ] `npm run link-login` lists the accounts from the Clerk version.
- [ ] `npm run link-login -- <id> <your Google email>` links one.
- [ ] If anyone had signed in on the live site, do the same there, with the live `DATABASE_URL` set.

## 4. Set it up on Vercel

- [ ] Under Settings, Environment Variables, add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and a new
      `BETTER_AUTH_SECRET`, different from the one on your computer. Check that `DATABASE_URL` is there.
- [ ] Remove the variables with `CLERK` in their name.
- [ ] Redeploy.

## 5. Try it

- [ ] Sign in on your computer, at http://localhost:4360/app.
- [ ] Sign in on the live site. Use the main address: login doesn't work on Vercel's preview links.
- [ ] Sign in on a phone, then install the app to the home screen and open it from there.
- [ ] Send a friend an invite link and check that they land in the group.
- [ ] Scan a real bill.
