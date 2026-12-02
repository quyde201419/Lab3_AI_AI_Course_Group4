import { FormEvent, useState } from "react";
import { signUp } from "../api";

export function SignUpForm({ eventId, onSignedUp }: { eventId: number; onSignedUp: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await signUp(eventId, { name, email });
      setName("");
      setEmail("");
      setError(null);
      onSignedUp();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="signup" noValidate>
      <input placeholder="Your name" aria-label="Your name" value={name} onChange={(e) => setName(e.target.value)} />
      <input type="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button type="submit" disabled={busy}>
        Sign up
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
