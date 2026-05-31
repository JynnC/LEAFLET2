import app from "../firebase-config.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-firestore.js";

const auth = getAuth(app);
const db = getFirestore(app);

export function initStreakHeader() {
  const profileBtn = document.getElementById("profileBtn");
  if (!profileBtn) return;

  // wrap the existing button
  const wrapper = document.createElement("div");
  wrapper.className = "top-right";
  profileBtn.parentNode.insertBefore(wrapper, profileBtn);

  const badge = document.createElement("div");
  badge.className = "streak-badge";
  badge.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="#f5a623" stroke-width="2.2"
      stroke-linecap="round" stroke-linejoin="round">
      <path d="M13 2L4.5 13.5H12L11 22L19.5 10.5H12L13 2Z"/>
    </svg>
    <span id="streakCount">0</span>
  `;

  wrapper.appendChild(badge);
  wrapper.appendChild(profileBtn);

  onAuthStateChanged(auth, async (user) => {
    if (!user) return;

    try {
      const snap = await getDoc(doc(db, "students", user.uid));
      const streak = snap.exists() ? (snap.data().streakDays ?? 0) : 0;
      document.getElementById("streakCount").textContent = streak;
    } catch (e) {
      console.warn("Streak load failed:", e);
    }
  });
}