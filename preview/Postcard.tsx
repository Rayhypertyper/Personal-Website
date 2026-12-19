import { LoaderCircle, Send, X } from "lucide-react";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { submitContactMessage, type ContactSubmissionPayload } from "../src/contact-delivery";
import goose from "./art/goose.svg";
import plane from "./art/flight.svg";
import "./postcard.css";

function Postage() {
  return (
    <div className="postage" aria-hidden="true">
      <div className="postage-stamp">
        <div><img alt="" src={goose} />Canada</div>
      </div>
      <svg className="postmark" viewBox="0 0 132 76" fill="none" stroke="currentColor" strokeWidth="1.4">
        <defs>
          <path id="waterloo-arc" d="M12 38a26 26 0 0 1 52 0" />
          <path id="ontario-arc" d="M5 38a33 33 0 0 0 66 0" />
          <path id="post-wave" d="M74 28q8 6 18 0t19 0t19 0" />
        </defs>
        <circle cx="38" cy="38" r="36" />
        <circle cx="38" cy="38" r="22" />
        <g fill="currentColor" stroke="none" textAnchor="middle" fontSize="9" letterSpacing="1.2" fontWeight="850">
          <text><textPath href="#waterloo-arc" startOffset="50%">WATERLOO</textPath></text>
          <text><textPath href="#ontario-arc" startOffset="50%">ONTARIO</textPath></text>
          <path d="m38 23 3 7 4-2-2 11 6-7 1 3 5-1-2 6 2 1-10 6 1 3-7-1v6h-2v-6l-8 1 2-3-10-6 2-1-2-6 5 1 1-3 6 7-2-11 4 2z" />
        </g>
        <use href="#post-wave" />
        <use href="#post-wave" y="9" />
        <use href="#post-wave" y="18" />
      </svg>
    </div>
  );
}

type Issue = { field?: keyof ContactSubmissionPayload; text: string };

function validate({ name, email, message }: ContactSubmissionPayload): Issue | null {
  if (!message) return { field: "message", text: "Write a message for Ray." };
  if (!name) return { field: "name", text: "Please add your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { field: "email", text: "Enter a valid email address so I can reply." };
  }
  return null;
}

type PostcardProps = { open: boolean; onDismiss: () => void };

export function Postcard({ open, onDismiss }: PostcardProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const message = useRef<HTMLTextAreaElement>(null);
  const receipt = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const [status, setStatus] = useState<"writing" | "sending" | "sent">("writing");
  const [issue, setIssue] = useState<Issue | null>(null);
  const sending = status === "sending";
  const sent = status === "sent";

  // Keep an unfinished note in the form when dismissed, only for this page visit.
  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    if (!element.open) element.showModal();
    if (sent) {
      receipt.current?.focus();
    } else if (matchMedia("(pointer: fine)").matches) {
      message.current?.focus({ preventScroll: true });
    }
  }, [open, sent]);

  useLayoutEffect(() => {
    if (open && issue && !issue.field) alert.current?.focus();
  }, [open, issue]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
    };
    const error = validate(payload);
    setIssue(error);
    if (error?.field) {
      const field = form.elements.namedItem(error.field);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    setStatus("sending");
    try {
      await submitContactMessage(payload);
      setStatus("sent");
    } catch {
      setStatus("writing");
      setIssue({ text: "Couldn’t confirm delivery. Please try again." });
    }
  }

  function fieldProps(field: keyof ContactSubmissionPayload) {
    const invalid = issue?.field === field;
    return {
      name: field,
      required: true,
      readOnly: sending,
      "aria-invalid": invalid,
      "aria-describedby": invalid ? "postcard-error" : undefined,
      onInput: () => { if (issue && (invalid || !issue.field)) setIssue(null); },
    };
  }

  function close() {
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} className="viewer postcard" aria-label="Send a message to Ray Xu" data-status={status}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      onClose={() => {
        onDismiss();
        if (sent) setStatus("writing");
      }}>
      <div>
        <button type="button" className="round-control postcard-close" aria-label="Close postcard" onClick={close}>
          <X aria-hidden="true" />
        </button>
        <div className="postcard-sky" aria-hidden="true">
          <svg viewBox="0 0 180 72" fill="none">
            <path d="M-3 55C39 68 102 47 93 23C85 2 49 20 69 39C87 56 123 42 157 20"
              stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 6" strokeLinecap="round" />
          </svg>
          <img src={plane} alt="" />
        </div>
        <div className="postcard-paper">
          <Postage />
          {sent ? (
            <div className="postcard-receipt">
              <h2 tabIndex={-1} ref={receipt}>Message sent.</h2>
              <p>Thanks for writing! I’ll get back to you soon.</p>
              <button className="action" type="button" onClick={close}>Done</button>
            </div>
          ) : (
            <form onSubmit={send} noValidate aria-busy={sending}>
              <h2>Dear Ray,</h2>
              <textarea {...fieldProps("message")} ref={message} aria-label="Your message"
                rows={4} maxLength={5000} placeholder="Write your message here…" />
              <div className="postcard-signature">
                <label>From
                  <input {...fieldProps("name")} aria-label="From (your name)"
                    autoComplete="name" maxLength={120} placeholder="Your name" />
                </label>
                <label>Reply to
                  <input {...fieldProps("email")} aria-label="Reply to (your email)"
                    type="email" autoComplete="email" maxLength={320} placeholder="Your email" />
                </label>
                <button className="action" type="submit" disabled={sending}>
                  {sending ? <>Sending… <LoaderCircle aria-hidden="true" /></> : <>Send message <Send aria-hidden="true" /></>}
                </button>
              </div>
              <p role="alert" id="postcard-error" ref={alert} tabIndex={-1}>{issue?.text}</p>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}
