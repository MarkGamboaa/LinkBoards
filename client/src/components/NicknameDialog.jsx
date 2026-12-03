import { useState } from "react";
import Modal from "./Modal.jsx";
import { getUserProfile, updateUserProfile } from "../firebase";

// One-time step for accounts without a nickname (new Google sign-ins): the nickname is public on shared boards,
// so the person picks it instead of their real first name being used automatically.
export default function NicknameDialog({ profile, onSaved, onClose }) {
  const [nickname, setNickname] = useState(() => (profile.firstName?.length >= 2 ? profile.firstName.slice(0, 24) : ""));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const clean = nickname.trim();
    if (clean.length < 2 || clean.length > 24) {
      setError("Use 2 to 24 characters.");
      return;
    }
    setSaving(true);
    setError("");
    const result = await updateUserProfile(profile.firstName, profile.lastName, clean);
    const fresh = result.success ? await getUserProfile() : null;
    if (!fresh?.success) {
      setError(result.message || "Could not save your nickname. Please try again.");
      setSaving(false);
      return;
    }
    onSaved(fresh.data);
  };

  return (
    <Modal onClose={onClose} dismissible={!saving} labelledBy="nickname-title">
      <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); save(); }}>
        <h1 id="nickname-title" className="text-lg font-bold">Choose your nickname</h1>
        <div>
          <input
            id="nickname-input"
            aria-labelledby="nickname-title"
            className="input input-bordered w-full"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={24}
            autoComplete="nickname"
            autoFocus
            disabled={saving}
          />
        </div>
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>Later</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Continue"}</button>
        </div>
      </form>
    </Modal>
  );
}
