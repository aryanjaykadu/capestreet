/** Turns the sign-in service's errors into plain words. */
export interface Trouble extends Error { code: string; status: number; }
export const trouble = (text: string, code = "", status = 0): Trouble => Object.assign(new Error(text), { code, status });

const SAY: Record<string, string> = {
  offline: "No signal. Check your connection and try again.",
  signup_disabled: "New accounts are paused right now. You can still play as a guest.", otp_disabled: "New accounts are paused right now. You can still play as a guest.",
  sms_send_failed: "We couldn't send to that number. Check it, or try another way.", phone_provider_disabled: "Phone codes aren't switched on.", email_provider_disabled: "Email codes aren't switched on.", provider_disabled: "That way in isn't switched on.", oauth_provider_not_supported: "That way in isn't switched on.",
  email_address_invalid: "That email address can't be used. Try another one.", email_address_not_authorized: "We can't send to that address yet. Try another way in.", email_address_not_provided: "That account didn't share an email address, so we can't use it. Try another way in.", provider_email_needs_verification: "That company hasn't checked your email address yet. Check your inbox for a link, or try another way in.",
  user_banned: "This account has been blocked.", user_not_found: "That account doesn't exist any more.",
  identity_already_exists: "That sign-in already belongs to another account.", email_exists: "Another account already uses that email address.", phone_exists: "Another account already uses that number.", manual_linking_disabled: "Adding a second way to sign in isn't switched on.",
  bad_code_verifier: "That sign-in was started somewhere else. Try again here.", flow_state_not_found: "That sign-in has already been used. Try again.", flow_state_already_used: "That sign-in has already been used. Try again.", flow_state_expired: "That took too long, so the sign-in ran out. Try again.", bad_oauth_state: "That took too long, so the sign-in ran out. Try again.", bad_oauth_callback: "The sign-in didn't finish. Try again.",
  session_not_found: "You've been signed out. Sign in again.", session_expired: "You've been signed out. Sign in again.", refresh_token_not_found: "You've been signed out. Sign in again.", refresh_token_already_used: "You've been signed out. Sign in again.", bad_jwt: "You've been signed out. Sign in again.",
  captcha_failed: "The robot check is on, and this app can't show it. Try another way in.",
};
const HOUR = 3_600_000;
/** The service gives one answer for a wrong code and an old one, so the time since it was sent tells them apart. In between, we say it could be either. */
export const codeTrouble = (age: number) => (age < 60_000 ? "That's not the right code. Check the numbers and try again." : age >= HOUR ? "That code has run out. Send a new one." : "That code is wrong, or it has run out. Check the numbers, or send a new one.");
export function plainly(status: number, code: string, text = "", age = 0): string {
  if (code === "otp_expired") return codeTrouble(age);
  if (status === 429 || code.startsWith("over_")) return "Too many tries. Wait a minute, then try again.";
  if (code === "validation_failed" && /phone/i.test(text)) return "That phone number doesn't look right.";
  if (code === "validation_failed" && /provider is not enabled|unsupported provider/i.test(text)) return "That way in isn't switched on.";
  return SAY[code] ?? (status >= 500 ? "Our sign-in service is having trouble. Try again in a minute." : "That didn't work. Try again.");
}
/** Someone who pressed Cancel didn't do anything wrong, so it isn't put as an error. */
export function returnTrouble(code: string, text: string): string {
  if (/email/i.test(text) && /(getting|external|not provided|missing)/i.test(text)) return SAY.email_address_not_provided;
  if (code in SAY) return SAY[code];
  return /access_denied|cancel|denied/i.test(`${code} ${text}`) ? "You came back without signing in. Nothing has changed." : "The sign-in didn't finish. Try again.";
}
