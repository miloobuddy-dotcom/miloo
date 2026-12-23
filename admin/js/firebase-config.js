// Paste the same Firebase web config as the public site. While apiKey is empty, the dashboard runs in DEMO mode.
export const firebaseConfig = { apiKey: "", authDomain: "", projectId: "", appId: "" };
// Emails allowed into the dashboard (UI convenience only; firestore.rules is the real enforcement).
export const adminEmails = ["REPLACE_WITH_ADMIN_EMAIL"];
