import { useEffect, useRef, useState } from "react";
import { applyActionCode, checkActionCode, confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { auth, validatePassword } from "./firebase";
import LinkBoardLogo from "./assets/linkboard-mark.svg";

const CODE_ERRORS = {
  "auth/expired-action-code": "This link has expired. Request a new one and try again.",
  "auth/invalid-action-code": "This link is invalid or has already been used.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/user-not-found": "This account no longer exists.",
};
const codeError = (error) => CODE_ERRORS[error?.code] || "Something went wrong with this link. Please try again.";

// LinkBoards' own page for the links in Firebase's emails (verify email, reset password, undo an email change).
// Firebase's email templates point here via "Customize action URL" → https://linkboards.vercel.app/auth/action.
export default function AuthActionPage({ isSignedIn, onContinue }) {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get("mode");
  const code = params.get("oobCode");
  const [state, setState] = useState({ status: "working" }); // working | form | done | error
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const started = useRef(false); // a code works once; React dev mode runs effects twice

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const run = async () => {
      if (!code) return setState({ status: "error", message: "This link is incomplete. Open it again from the email." });
      try {
        if (mode === "verifyEmail") {
          await applyActionCode(auth, code);
          await auth.currentUser?.reload().catch(() => {});
          setState({ status: "done", title: "Email verified", message: "Thanks! Your email is confirmed." });
        } else if (mode === "resetPassword") {
          setState({ status: "form", email: await verifyPasswordResetCode(auth, code) });
        } else if (mode === "recoverEmail") {
          const info = await checkActionCode(auth, code);
          await applyActionCode(auth, code);
          setState({ status: "done", title: "Email restored", message: `Your account email is back to ${info.data.email}. If you didn’t change it, reset your password to keep your account safe.` });
        } else {
          setState({ status: "error", message: "This link isn’t one LinkBoards recognises." });
        }
      } catch (error) {
        setState({ status: "error", message: codeError(error) });
      }
    };
    run();
  }, [code, mode]);

  const savePassword = async (event) => {
    event.preventDefault();
    const check = validatePassword(password);
    if (!check.valid) return setFormError(check.message);
    setSaving(true);
    setFormError("");
    try {
      await confirmPasswordReset(auth, code, password);
      setState({ status: "done", title: "Password updated", message: "You can now log in with your new password." });
    } catch (error) {
      setFormError(error.code === "auth/weak-password" ? "Choose a stronger password." : codeError(error));
      setSaving(false);
    }
  };

  const continueTo = isSignedIn ? "dashboard" : "login";
  const continueLabel = isSignedIn ? "Go to your boards" : "Log in";

  return (
    <div className="flex min-h-screen items-center justify-center px-2 sm:px-4">
      <div className="flex w-full max-w-md flex-col items-center rounded-2xl border border-hairline bg-card p-6 text-center shadow-xl sm:p-10">
        <img src={LinkBoardLogo} alt="LinkBoards" width={56} height={56} className="mb-4 h-14 w-14" />

        {state.status === "working" && (
          <p role="status" className="flex items-center gap-2 text-slate">
            <span className="enhanced-button-spinner h-4 w-4" aria-hidden="true" /> Checking your link…
          </p>
        )}

        {state.status === "done" && (
          <>
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-success/15 text-success" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6"><path d="m5 12 5 5L20 7" /></svg>
            </span>
            <h1 className="text-2xl font-bold text-base-content">{state.title}</h1>
            <p className="mt-2 text-slate">{state.message}</p>
            <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => onContinue(state.title === "Password updated" && !isSignedIn ? "login" : continueTo)}>
              {state.title === "Password updated" && !isSignedIn ? "Log in" : continueLabel}
            </button>
          </>
        )}

        {state.status === "error" && (
          <>
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-error/15 text-error" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="h-6 w-6"><path d="M12 8v5m0 3.5h.01" /><circle cx="12" cy="12" r="9" /></svg>
            </span>
            <h1 className="text-2xl font-bold text-base-content">Link not working</h1>
            <p role="alert" className="mt-2 text-slate">{state.message}</p>
            <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => onContinue(continueTo)}>{continueLabel}</button>
          </>
        )}

        {state.status === "form" && (
          <form className="flex w-full flex-col gap-4 text-left" onSubmit={savePassword}>
            <div className="text-center">
              <h1 className="text-2xl font-bold text-base-content">Choose a new password</h1>
              <p className="mt-1 break-all text-sm text-slate">for {state.email}</p>
            </div>
            <div>
              <label htmlFor="new-password" className="mb-1 block text-sm">New password</label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className="input input-bordered w-full pr-12"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoFocus
                  disabled={saving}
                />
                <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-steel hover:text-base-content" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    {showPassword
                      ? <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.7 9.7 0 0 1 12 5c5 0 9 4.5 10 7a12.6 12.6 0 0 1-3.2 4.2M6.6 6.6C4.5 8 3 10 2 12c1 2.5 5 7 10 7 1.6 0 3-.4 4.3-1" />
                      : <><path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12Z" /><circle cx="12" cy="12" r="3" /></>}
                  </svg>
                </button>
              </div>
              <p className="mt-1 text-xs text-steel">At least 8 characters with 1 uppercase letter and 1 special character.</p>
            </div>
            {formError && <p role="alert" className="text-sm text-error">{formError}</p>}
            <button type="submit" className="btn btn-primary w-full" disabled={saving}>{saving ? "Saving…" : "Save password"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
