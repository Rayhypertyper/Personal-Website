// The original inbox integration is hosted by Formspree. Both portfolios
// can submit from GitHub Pages without a mail server or a client-side key.
const FORMSPREE_ENDPOINT = "https://formspree.io/f/meajjnqy";

export interface ContactSubmissionPayload {
  name: string;
  email: string;
  message: string;
}

export async function submitContactMessage(payload: ContactSubmissionPayload) {
  const formData = new FormData();
  formData.set("name", payload.name);
  formData.set("email", payload.email);
  formData.set("message", payload.message);

  const response = await fetch(FORMSPREE_ENDPOINT, {
    method: "POST",
    headers: { Accept: "application/json" },
    body: formData,
    signal: AbortSignal.timeout(20_000),
  });

  // A redirect to an HTML error or verification page isn't a receipt.
  const result = await response.json();
  if (!response.ok || !result || result.ok === false || result.error || result.errors?.length) {
    throw new Error("Form submission failed.");
  }
}
