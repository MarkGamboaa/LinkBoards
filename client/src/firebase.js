import { initializeApp } from 'firebase/app';
import {
  deleteUser,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  EmailAuthProvider,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithPopup,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { uploadToCloudinary } from './cloudinary.js';
import { getApiUrl } from './utils/api';

const firebaseConfig = {
  apiKey: 'AIzaSyCJzymCOnxVPDNAx0dH-j-PNnjbTb8Nq5k',
  // On the live site, Google sign-in runs through linkboards.vercel.app (vercel.json proxies /__/auth to Firebase),
  // so Google shows our address and browsers that block third-party cookies still work. Elsewhere (localhost,
  // preview deploys) there is no proxy, so the Firebase address is used.
  authDomain: window.location.host === 'linkboards.vercel.app' ? 'linkboards.vercel.app' : 'linkboard-5af54.firebaseapp.com',
  projectId: 'linkboard-5af54',
  storageBucket: 'linkboard-5af54.firebasestorage.app',
  messagingSenderId: '105782062441',
  appId: '1:105782062441:web:0ca2bcc2d97fb2cbc1a1f8',
  measurementId: 'G-LL19W9FTL9',
};

const app = initializeApp(firebaseConfig);
// initializeAuth instead of getAuth: only the pieces the app uses (email/password plus the Google popup),
// not getAuth's full bundle. Same saved-session storage as before.
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  popupRedirectResolver: browserPopupRedirectResolver,
});

// Google-only accounts have no LinkBoards password: no "change password", and Google confirms deletion instead.
export const hasPassword = (user = auth.currentUser) => Boolean(user?.providerData?.some((provider) => provider.providerId === 'password'));

// Creates the LinkBoards profile for a Google account from its Google name. No nickname on purpose: the dashboard
// asks the person to choose one, so their real first name never becomes public without them deciding it.
export const createProfileFromGoogle = async (user, googleProfile = {}) => {
  const [first, ...rest] = (user.displayName || user.email?.split('@')[0] || 'LinkBoards user').trim().split(/\s+/);
  const firstName = String(googleProfile.given_name || first).trim();
  // shortcut: a Google account with a one-word name gets "-" as last name (the API requires one); editable in Profile.
  const lastName = String(googleProfile.family_name || rest.join(' ') || '-').trim();
  return updateUserProfile(firstName, lastName);
};

// Signs in (or signs up) with a Google popup. A first-time Google user gets a LinkBoards profile from their Google name.
export const signInWithGoogle = async () => {
  if (isInAppBrowser()) throw Object.assign(new Error('In-app browser'), { code: 'linkboards/in-app-browser' });
  const result = await signInWithPopup(auth, new GoogleAuthProvider());
  const existing = await getUserProfile();
  if (!existing.success && existing.message === 'User profile not found') {
    // If this fails (e.g. the connection drops), the dashboard creates the profile on its next load.
    const saved = await createProfileFromGoogle(result.user, getAdditionalUserInfo(result)?.profile || {});
    if (!saved.success) console.error('Could not create the profile for this Google account:', saved.message);
  }
  return result.user;
};

// Google refuses to sign in inside apps' built-in browsers (Instagram, Messenger, TikTok…), where shared links often open.
export const isInAppBrowser = () => /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|TikTok|musical_ly|Bytedance|Snapchat|Twitter|; wv\)/i.test(navigator.userAgent);

// null means the person closed the popup themselves: say nothing.
export const googleSignInError = (error) => {
  if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(error?.code)) return null;
  if (error?.code === 'linkboards/in-app-browser' || error?.code === 'auth/web-storage-unsupported') {
    return 'Google sign-in doesn’t work inside this app’s browser. Open this page in Chrome or Safari (look for “Open in browser” in the ⋯ menu).';
  }
  if (error?.code === 'auth/popup-blocked') return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.';
  if (error?.code === 'auth/account-exists-with-different-credential') return 'This email already has an account. Log in with your email and password.';
  if (error?.code === 'auth/network-request-failed') return 'Could not connect. Check your connection and try again.';
  return 'Could not sign in with Google. Please try again.';
};

export const apiFetch = async (endpoint, options = {}) => {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in to perform this action');
  const idToken = await user.getIdToken();
  return fetch(getApiUrl(endpoint), {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${idToken}` },
  });
};

export const uploadProfileImage = async (file) => {
  try {
    if (!auth.currentUser) throw new Error('No user is currently signed in');
    const result = await uploadToCloudinary(file);
    if (!result.success) throw new Error(result.message);
    await updateProfile(auth.currentUser, { photoURL: result.url });
    return { success: true, url: result.url };
  } catch (error) {
    console.error('Error uploading profile image:', error);
    return { success: false, message: error.message };
  }
};

export const deleteProfileImage = async () => {
  try {
    if (!auth.currentUser) throw new Error('No user is currently signed in');
    // Firebase ignores null here (means "unchanged"); an empty string clears the photo.
    await updateProfile(auth.currentUser, { photoURL: '' });
    return { success: true };
  } catch (error) {
    console.error('Error deleting profile image:', error);
    return { success: false, message: error.message };
  }
};

export const updateUserProfile = async (firstName, lastName, nickname) => {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No user is currently signed in');
    const response = await apiFetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(nickname !== undefined ? { nickname: nickname.trim() } : {}),
      }),
    });
    if (!response.ok) throw new Error('Failed to update profile');
    const profile = await response.json();
    await updateProfile(user, { displayName: profile.displayName });
    return { success: true, message: 'Profile updated successfully' };
  } catch (error) {
    console.error('Error updating profile:', error);
    return { success: false, message: error.message };
  }
};

export const getUserProfile = async () => {
  try {
    const response = await apiFetch('/api/profile');
    if (response.ok) return { success: true, data: await response.json() };
    if (response.status === 404) return { success: false, message: 'User profile not found' };
    throw new Error('Failed to fetch profile');
  } catch (error) {
    console.error('Error getting user profile:', error);
    return { success: false, message: error.message };
  }
};

export const validatePassword = (password) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);
  if (password.length < minLength) return { valid: false, message: `Password must be at least ${minLength} characters long` };
  if (!hasUpperCase) return { valid: false, message: 'Password must contain at least one uppercase letter' };
  if (!hasSpecialChar) return { valid: false, message: 'Password must contain at least one special character' };
  return { valid: true, message: 'Password is valid' };
};

export const changeUserPassword = async (currentPassword, newPassword) => {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No user is currently signed in');
    const validation = validatePassword(newPassword);
    if (!validation.valid) throw new Error(validation.message);
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
    return { success: true, message: 'Password updated successfully' };
  } catch (error) {
    if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
      return { success: false, message: 'Current password is incorrect' };
    }
    if (error.code === 'auth/weak-password') return { success: false, message: 'New password is too weak' };
    if (error.code === 'auth/requires-recent-login') return { success: false, message: 'Please log in again to change your password' };
    return { success: false, message: error.message };
  }
};

export const deleteUserAccount = async (currentPassword) => {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error('No user is currently signed in');
    if (hasPassword(user)) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
    else await reauthenticateWithPopup(user, new GoogleAuthProvider());

    const profileResponse = await apiFetch('/api/profile', { method: 'DELETE' });
    if (!profileResponse.ok && profileResponse.status !== 404) throw new Error('Could not delete profile data');
    const boardsResponse = await apiFetch('/api/boards', { method: 'DELETE' });
    if (!boardsResponse.ok) throw new Error('Could not delete board data');
    await deleteUser(user);
    return { success: true, message: 'Account deleted successfully' };
  } catch (error) {
    if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
      return { success: false, message: 'Current password is incorrect' };
    }
    if (error.code === 'auth/requires-recent-login') return { success: false, message: 'Please log in again to delete your account' };
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(error.code)) {
      return { success: false, message: 'Deletion cancelled. Nothing was deleted.' };
    }
    if (error.code === 'auth/user-mismatch') {
      return { success: false, message: `That’s a different Google account. Choose ${auth.currentUser?.email || 'the account you signed in with'} to confirm.` };
    }
    if (error.code === 'auth/popup-blocked') return { success: false, message: 'Your browser blocked the Google window. Allow pop-ups for this site and try again.' };
    return { success: false, message: error.message };
  }
};
