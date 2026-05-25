import app from "../firebase-config.js";

import {
  getAuth,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.8.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.8.1/firebase-firestore.js";

const auth = getAuth(app);
const db = getFirestore(app);

const profileInitial = document.getElementById("profileInitial");
const fullNameInput = document.getElementById("fullNameInput");
const dobInput = document.getElementById("dobInput");
const mobileInput = document.getElementById("mobileInput");
const emailInput = document.getElementById("emailInput");
const profilePreview = document.getElementById("profilePreview");
const genderCards = document.querySelectorAll(".gender-card");

let currentUser = null;

function showFlash(message, type = "success") {
  let box = document.querySelector(".flash-box");

  if (!box) {
    box = document.createElement("div");
    box.className = "flash-box";
    document.body.appendChild(box);
  }

  box.innerHTML = `<div class="flash ${type}">${message}</div>`;

  setTimeout(() => {
    box.innerHTML = "";
  }, 3000);
}

function setActiveGender(gender) {
  genderCards.forEach((card) => {
    card.classList.toggle("active", card.dataset.gender === gender);
  });
}

window.selectGender = function selectGender(selectedCard) {
  const cards = document.querySelectorAll(".gender-card");
  cards.forEach((card) => card.classList.remove("active"));
  selectedCard.classList.add("active");
};

async function loadProfileData(user) {
  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);

  let profileData = null;

  if (userSnap.exists()) {
    profileData = userSnap.data();
  } else {
    const studentRef = doc(db, "students", user.uid);
    const studentSnap = await getDoc(studentRef);
    if (studentSnap.exists()) {
      profileData = studentSnap.data();
    }
  }

  const authName = user.displayName || "";
  const authEmail = user.email || "";
  const initialData = {
    fullName: authName,
    dob: "",
    gender: "",
    mobile: "",
    email: authEmail,
    photoURL: user.photoURL || ""
  };

  profileData = {
    ...initialData,
    ...(profileData || {})
  };

  profileInitial.textContent = (profileData.fullName || profileData.email || "?")[0]?.toUpperCase() || "?";
  fullNameInput.value = profileData.fullName || "";
  dobInput.value = profileData.dob || "";
  mobileInput.value = profileData.mobile || "";
  emailInput.value = profileData.email || "";

  if (profileData.gender) {
    setActiveGender(profileData.gender);
  }

  if (profileData.photoURL) {
    profilePreview.src = profileData.photoURL;
  }
}

window.saveProfile = async function saveProfile() {
  if (!currentUser) {
    showFlash("No user is signed in.", "warning");
    return;
  }

  const gender = document.querySelector(".gender-card.active")?.dataset.gender || "";
  const profileData = {
    uid: currentUser.uid,
    fullName: fullNameInput.value.trim(),
    dob: dobInput.value.trim(),
    gender,
    mobile: mobileInput.value.trim(),
    email: emailInput.value.trim(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, "users", currentUser.uid), profileData, { merge: true });

    if (currentUser.displayName !== profileData.fullName && profileData.fullName) {
      await updateProfile(currentUser, { displayName: profileData.fullName });
    }

    showFlash("Profile saved successfully.", "success");
  } catch (error) {
    console.error("Failed to save profile:", error);
    showFlash("Could not save profile. Please try again.", "error");
  }
};

window.loadProfile = function loadProfile() {
  window.location.reload();
};

window.goBack = function goBack() {
  window.history.back();
};

window.uploadPhoto = function uploadPhoto() {
  showFlash("Photo upload is not available yet.", "info");
};

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "./student-login.html";
    return;
  }

  currentUser = user;
  await loadProfileData(user);
});
