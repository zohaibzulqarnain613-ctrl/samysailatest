const ENDPOINT = "https://api.web3forms.com/submit";
const TIMEOUT_MS = 15_000;

// Web3Forms access keys are public by design: they only identify the inbox
// that messages are delivered to, so this is safe to ship to the browser.
const ACCESS_KEY: string = import.meta.env["VITE_WEB3FORMS_ACCESS_KEY"] ?? "";

export interface ContactMessage {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
  /** Hidden field. People never tick it, bots often do. */
  botcheck: boolean;
}

/** Resolves only once the email service confirms it accepted the message. */
export async function sendContactMessage(form: ContactMessage): Promise<void> {
  if (!ACCESS_KEY) throw new Error("Contact form has no access key configured");

  const name = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: ACCESS_KEY,
        subject: `New website message from ${name}`,
        from_name: "SamysAI Website",
        name,
        email: form.email.trim(),
        message: form.message.trim(),
        botcheck: form.botcheck,
      }),
      signal: controller.signal,
    });
    const result = await response.json();
    if (!response.ok || result?.success !== true) {
      throw new Error(`Contact form rejected with status ${response.status}`);
    }
  } finally {
    clearTimeout(timer);
  }
}
