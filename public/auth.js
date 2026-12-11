import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";

import { getAuth, signOut } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYISP8_hoCassBIi_k_r9q8MNKt444HZk",
  authDomain: "giglet-b73ef.firebaseapp.com",
  projectId: "giglet-b73ef",
  appId: "1:312666177010:web:10eb878f9e466749a3bf6b"
};

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const auth = getAuth(app);

export async function getVerifiedUser() {
  await auth.authStateReady();

  const user = auth.currentUser;

  if (!user || !user.emailVerified) {
    return null;
  }

  return user;
}

export async function logout() {
  await signOut(auth);
  window.location.replace("/login");
}
