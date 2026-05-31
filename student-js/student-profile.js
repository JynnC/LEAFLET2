import app from "../firebase-config.js";

import {
  getAuth,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.8.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/11.8.1/firebase-firestore.js";

const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let selectedGender = null;

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "./student-login.html";
    return;
  }

  currentUser = user;

  document.getElementById("emailInput").value = user.email || "";

  const initial = (user.displayName || user.email || "?").charAt(0).toUpperCase();
  document.getElementById("profileInitial").textContent = initial;

  await loadProfile();
});

// ── LOAD ────────────────────────────────────────────
export async function loadProfile() {
  if (!currentUser) return;

  try {
    const snap = await getDoc(doc(db, "students", currentUser.uid));
    if (!snap.exists()) return;

    const data = snap.data();

    document.getElementById("fullNameInput").value = data.fullName || "";
    document.getElementById("dobInput").value      = data.dob      || "";
    document.getElementById("mobileInput").value   = data.mobile   || "";

    if (data.gender) selectGenderByValue(data.gender);

    if (data.photoURL) {
      document.getElementById("profilePreview").src = data.photoURL;
      document.getElementById("profileInitial").innerHTML =
        `<img src="${data.photoURL}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    }

  } catch (e) {
    showFlash("Failed to load profile.", "error");
  }
}

// ── SAVE ────────────────────────────────────────────
export async function saveProfile() {
  if (!currentUser) return;

  const saveBtn = document.getElementById("saveBtn");
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {
    const payload = {
      fullName: document.getElementById("fullNameInput").value.trim(),
      dob:      document.getElementById("dobInput").value.trim(),
      mobile:   document.getElementById("mobileInput").value.trim(),
      gender:   selectedGender || "",
      email:    currentUser.email
    };

    await setDoc(doc(db, "students", currentUser.uid), payload, { merge: true });

    showFlash("Profile saved!", "success");

  } catch (e) {
    showFlash("Failed to save profile.", "error");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Changes";
  }
}

// ── PHOTO UPLOAD ─────────────────────────────────────
export function uploadPhoto() {
  document.getElementById("photoInput").click();
}

document.getElementById("photoInput").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file || !currentUser) return;

  if (file.size > 1 * 1024 * 1024) {
    showFlash("Image must be under 1MB.", "warning");
    return;
  }

  const reader = new FileReader();
  reader.onload = async (ev) => {
    const base64 = ev.target.result;

    // preview immediately
    document.getElementById("profilePreview").src = base64;

    try {
      showFlash("Uploading photo...", "info");

      await setDoc(
        doc(db, "students", currentUser.uid),
        { photoURL: base64 },
        { merge: true }
      );

      // update profile button
      document.getElementById("profileInitial").innerHTML =
        `<img src="${base64}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;

      showFlash("Photo updated!", "success");

    } catch (err) {
      showFlash("Photo upload failed.", "error");
      console.error(err);
    }
  };

  reader.readAsDataURL(file);
});

// ── GENDER ───────────────────────────────────────────
export function selectGender(card) {
  document.querySelectorAll(".gender-card").forEach(c => c.classList.remove("active"));
  card.classList.add("active");
  selectedGender = card.dataset.gender;
}

function selectGenderByValue(value) {
  const card = document.querySelector(`.gender-card[data-gender="${value}"]`);
  if (card) selectGender(card);
}

// ── BACK ─────────────────────────────────────────────
export function goBack() {
  window.history.back();
}

// ── FLASH ─────────────────────────────────────────────
function showFlash(message, type = "info") {
  let box = document.querySelector(".flash-box");
  if (!box) {
    box = document.createElement("div");
    box.className = "flash-box";
    document.body.appendChild(box);
  }

  box.innerHTML = `<div class="flash ${type}">${message}</div>`;
  setTimeout(() => { box.innerHTML = ""; }, 3000);
}

// expose to inline onclick handlers
window.loadProfile  = loadProfile;
window.saveProfile  = saveProfile;
window.uploadPhoto  = uploadPhoto;
window.selectGender = selectGender;
window.goBack       = goBack;