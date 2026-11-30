import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";


/* إعدادات Firebase */

const firebaseConfig = {
  apiKey: "AIzaSyCIe33e8KfNFRbZ1vzHe4rIzqZ8ogM9JOc",
  authDomain: "discipline-aishah.firebaseapp.com",
  projectId: "discipline-aishah",
  storageBucket: "discipline-aishah.firebasestorage.app",
  messagingSenderId: "60029757288",
  appId: "1:60029757288:web:e4f6d8e9c31e59b2e218dd"
};


/* حساب المعلمة المصرح له بالحذف */

const ADMIN_UID = "ot3cn3ODDPaYuGU9PR2WL09dwrB3";


/* تشغيل Firebase */

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const postsRef = collection(db, "participations");


/* عناصر الصفحة */

const form = document.getElementById("participationForm");
const nameInput = document.getElementById("studentName");
const messageInput = document.getElementById("studentMessage");

const publishButton = document.getElementById("publishButton");
const formStatus = document.getElementById("formStatus");

const postsGrid = document.getElementById("postsGrid");

const loginForm = document.getElementById("loginForm");
const adminEmail = document.getElementById("adminEmail");
const adminPassword = document.getElementById("adminPassword");

const loginButton = document.getElementById("loginButton");
const logoutButton = document.getElementById("logoutButton");

const adminStatus = document.getElementById("adminStatus");


let isAdmin = false;
let currentPosts = [];


/* رسائل الحالة */

function showStatus(element, message, type = "") {
  element.textContent = message;
  element.className = ("status " + type).trim();
}


/* توضيح أخطاء Firebase */

function explainError(error) {

  console.error("Firebase error:", error);

  const code = error.code || "";

  if (code.includes("permission-denied")) {
    return "تعذر الإجراء. تأكدي من إعداد قواعد Firestore.";
  }

  if (code.includes("unauthorized-domain")) {
    return "أضيفي نطاق موقع GitHub Pages في Firebase Authentication.";
  }

  if (
    code.includes("invalid-credential") ||
    code.includes("wrong-password") ||
    code.includes("user-not-found")
  ) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  }

  if (code.includes("network")) {
    return "تحققي من اتصال الإنترنت.";
  }

  return "حدث خطأ: " + (error.message || code || "غير معروف");
}


/* عرض المشاركات */

function renderPosts() {

  postsGrid.replaceChildren();

  if (currentPosts.length === 0) {

    const empty = document.createElement("p");

    empty.className = "empty";

    empty.textContent =
      "كوني أول من يترك أثرًا جميلًا هنا ✨";

    postsGrid.appendChild(empty);

    return;
  }

  currentPosts.forEach(({ id, data }) => {

    const card = document.createElement("article");

    card.className = "post-card";

    const heading = document.createElement("h3");

    heading.textContent = data.name || "طالبة";

    const message = document.createElement("p");

    message.textContent = data.message || "";

    const date = document.createElement("small");

    date.className = "post-date";

    date.textContent = data.createdAt?.toDate
      ? data.createdAt.toDate().toLocaleDateString("ar-SA")
      : "مشاركة حديثة";

    card.append(heading, message, date);


    /* زر الحذف للمعلمة فقط */

    if (isAdmin) {

      const remove = document.createElement("button");

      remove.type = "button";

      remove.className = "delete-button";

      remove.textContent = "حذف المشاركة";

      remove.addEventListener("click", async () => {

        if (!confirm("هل أنتِ متأكدة من حذف هذه المشاركة؟")) {
          return;
        }

        try {

          await deleteDoc(
            doc(db, "participations", id)
          );

        } catch (error) {

          showStatus(
            adminStatus,
            explainError(error),
            "error"
          );

        }

      });

      card.appendChild(remove);
    }

    postsGrid.appendChild(card);

  });

}


/* نشر مشاركة الطالبة */

form.addEventListener("submit", async (event) => {

  event.preventDefault();

  const name = nameInput.value.trim();

  const message = messageInput.value.trim();

  if (!name || name.length > 20) {

    showStatus(
      formStatus,
      "اكتبي الاسم بحد أقصى 20 حرفًا.",
      "error"
    );

    return;
  }

  if (message.length < 5 || message.length > 180) {

    showStatus(
      formStatus,
      "اكتبي تعهدًا من 5 إلى 180 حرفًا.",
      "error"
    );

    return;
  }

  publishButton.disabled = true;

  publishButton.textContent = "جارٍ النشر...";

  showStatus(
    formStatus,
    "يتم حفظ مشاركتك..."
  );

  try {

    await addDoc(postsRef, {

      name: name,

      message: message,

      createdAt: serverTimestamp()

    });

    form.reset();

    showStatus(
      formStatus,
      "تم نشر مشاركتك بنجاح، شكرًا لترك أثرك الجميل ✨",
      "success"
    );

  } catch (error) {

    showStatus(
      formStatus,
      explainError(error),
      "error"
    );

  } finally {

    publishButton.disabled = false;

    publishButton.textContent = "✦ أنشر مشاركتي";

  }

});


/* تحديث حائط الأثر مباشرة */

onSnapshot(
  query(postsRef, orderBy("createdAt", "desc")),

  (snapshot) => {

    currentPosts = snapshot.docs.map(item => ({
      id: item.id,
      data: item.data()
    }));

    renderPosts();

  },

  (error) => {

    postsGrid.replaceChildren();

    const errorText = document.createElement("p");

    errorText.className = "empty";

    errorText.textContent = explainError(error);

    postsGrid.appendChild(errorText);

  }
);


/* تسجيل دخول المعلمة */

loginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  loginButton.disabled = true;

  try {

    const result = await signInWithEmailAndPassword(
      auth,
      adminEmail.value.trim(),
      adminPassword.value
    );

    if (result.user.uid !== ADMIN_UID) {

      await signOut(auth);

      showStatus(
        adminStatus,
        "هذا الحساب غير مخوّل لإدارة المشاركات.",
        "error"
      );

    }

  } catch (error) {

    showStatus(
      adminStatus,
      explainError(error),
      "error"
    );

  } finally {

    loginButton.disabled = false;

  }

});


/* تسجيل خروج المعلمة */

logoutButton.addEventListener("click", async () => {

  try {

    await signOut(auth);

  } catch (error) {

    showStatus(
      adminStatus,
      explainError(error),
      "error"
    );

  }

});


/* التحقق من صلاحية الحساب */

onAuthStateChanged(auth, (user) => {

  isAdmin = Boolean(
    user && user.uid === ADMIN_UID
  );

  loginButton.classList.toggle(
    "hidden",
    isAdmin
  );

  logoutButton.classList.toggle(
    "hidden",
    !isAdmin
  );

  adminEmail.disabled = isAdmin;

  adminPassword.disabled = isAdmin;

  if (isAdmin) {

    showStatus(
      adminStatus,
      "تم تسجيل الدخول بصلاحية المعلمة.",
      "success"
    );

  } else if (user) {

    showStatus(
      adminStatus,
      "الحساب الحالي غير مخوّل لإدارة المشاركات.",
      "error"
    );

  } else {

    showStatus(
      adminStatus,
      "لم يتم تسجيل الدخول."
    );

  }

  renderPosts();

});
