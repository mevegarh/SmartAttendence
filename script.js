/* ==================================
   SMARTATTEND - MAIN JAVASCRIPT
   Frontend prototype - localStorage
================================== */

const DEMO_EMAIL = "admin@smartattend.demo";
const DEMO_PASSWORD = "Smart123!";

const SCHOOL = {
  name: "JUNNEDIYA",
  type: "ENGLISH MEDIUM SCHOOL",
  place: "Kudachi - 591311",
  full: "Junnediya English Medium School, Kudachi - 591311"
};

const $ = (id) => document.getElementById(id);

const STORAGE = {
  students: "smartattend_students",
  attendance: "smartattend_attendance",
  session: "smartattend_demo_session",
  messages: "smartattend_messages"
};

let students = JSON.parse(localStorage.getItem(STORAGE.students) || "null");
let attendance = JSON.parse(localStorage.getItem(STORAGE.attendance) || "[]");
let messages = JSON.parse(localStorage.getItem(STORAGE.messages) || "[]");
let scanner = null;

if (!students) {
  students = [
    { id: "SA1001", name: "Aarav Sharma", roll: "01", className: "9", section: "A", parent: "Sample Parent", phone: "TEST-NUMBER-001", dob: "", photo: "" },
    { id: "SA1002", name: "Diya Patel", roll: "02", className: "9", section: "A", parent: "Sample Parent", phone: "TEST-NUMBER-002", dob: "", photo: "" },
    { id: "SA1003", name: "Kabir Khan", roll: "03", className: "9", section: "B", parent: "Sample Parent", phone: "TEST-NUMBER-003", dob: "", photo: "" }
  ];
  saveStudents();
}

/* Add new optional fields to older saved demo records */
students = students.map(student => ({
  ...student,
  dob: student.dob || "",
  photo: student.photo || ""
}));
saveStudents();

function saveStudents() {
  try {
    localStorage.setItem(STORAGE.students, JSON.stringify(students));
  } catch (error) {
    console.error("Could not save student data:", error);
    showToast("Storage is full. Try a smaller student photo.");
  }
}

function saveMessages() {
  localStorage.setItem(STORAGE.messages, JSON.stringify(messages));
}

function saveAttendance() {
  localStorage.setItem(STORAGE.attendance, JSON.stringify(attendance));
}

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2500);
}

/* LOGIN */
function showApplication() {
  $("loginScreen").classList.add("hidden");
  $("app").classList.remove("hidden");
  $("todayDate").textContent = new Date().toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric"
  });
  refreshAll();
}

$("loginForm").addEventListener("submit", event => {
  event.preventDefault();
  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;

  if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
    localStorage.setItem(STORAGE.session, "demo-admin");
    $("loginError").textContent = "";
    showApplication();
    showToast("Welcome to SmartAttend!");
  } else {
    $("loginError").textContent = "Incorrect demo email or password.";
  }
});

$("logoutBtn").addEventListener("click", async () => {
  await stopScanner();
  localStorage.removeItem(STORAGE.session);
  $("app").classList.add("hidden");
  $("loginScreen").classList.remove("hidden");
  $("loginForm").reset();
  showToast("Logged out successfully.");
});

if (localStorage.getItem(STORAGE.session) === "demo-admin") {
  showApplication();
}

/* NAVIGATION */
const pageNames = {
  dashboard: "Dashboard", students: "Students", attendance: "Attendance",
  scanner: "QR Scanner", idcards: "Student ID Cards", reports: "Attendance Reports",
  messages: "Parent Messages"
};

function navigateTo(page) {
  if (!pageNames[page]) return;

  document.querySelectorAll(".page").forEach(section => section.classList.add("hidden"));
  $(page + "Page").classList.remove("hidden");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  $("pageTitle").textContent = pageNames[page];

  if (page !== "scanner") stopScanner();
  if (page === "scanner" || page === "idcards") refreshStudentOptions();
  if (page === "attendance" || page === "reports" || page === "messages") refreshAll();
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => navigateTo(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => navigateTo(button.dataset.go));
});

/* STUDENT MANAGEMENT */
$("showStudentForm").addEventListener("click", () => {
  $("studentFormPanel").classList.toggle("hidden");
});

$("cancelStudent").addEventListener("click", () => {
  $("studentForm").reset();
  $("studentFormPanel").classList.add("hidden");
});

function generateStudentId() {
  let id;
  do {
    id = "SA" + Math.floor(100000 + Math.random() * 900000);
  } while (students.some(student => student.id === id));
  return id;
}

$("studentForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("studentName").value.trim();
  const roll = $("studentRoll").value.trim();
  const className = $("studentClass").value.trim();
  const section = $("studentSection").value.trim();
  const photoFile = $("studentPhoto").files[0];

  if (photoFile && !["image/jpeg", "image/png", "image/webp"].includes(photoFile.type)) {
    showToast("Please upload a JPG, PNG or WEBP photo.");
    return;
  }

  if (photoFile && photoFile.size > 1024 * 1024) {
    showToast("Please choose a photo smaller than 1 MB.");
    return;
  }

  const duplicate = students.some(student =>
    student.roll.toLowerCase() === roll.toLowerCase() &&
    student.className.toLowerCase() === className.toLowerCase() &&
    student.section.toLowerCase() === section.toLowerCase()
  );

  if (duplicate) {
    showToast("This roll number already exists in this class.");
    return;
  }

  const saveStudent = photo => {
    const student = {
      id: generateStudentId(),
      name,
      roll,
      className,
      section,
      dob: $("studentDOB").value,
      photo: photo || "",
      parent: $("parentName").value.trim(),
      phone: $("parentPhone").value.trim()
    };

    students.push(student);
    saveStudents();
    $("studentForm").reset();
    $("studentFormPanel").classList.add("hidden");
    refreshAll();
    showToast("Student added successfully!");
  };

  if (photoFile) {
    const reader = new FileReader();
    reader.onload = () => saveStudent(reader.result);
    reader.onerror = () => showToast("Could not read student photo.");
    reader.readAsDataURL(photoFile);
  } else {
    saveStudent("");
  }
});

function renderStudents(search = "") {
  const filtered = students.filter(student => {
    const text = [student.name, student.id, student.roll, student.className, student.section].join(" ").toLowerCase();
    return text.includes(search.toLowerCase());
  });

  $("studentTotalLabel").textContent = students.length + " students registered";

  $("studentTable").innerHTML = filtered.length
    ? filtered.map(student => `
      <tr>
        <td>${escapeHTML(student.id)}</td>
        <td><strong>${escapeHTML(student.name)}</strong></td>
        <td>${escapeHTML(student.className)}-${escapeHTML(student.section)}</td>
        <td>${escapeHTML(student.roll)}</td>
        <td>
          <button class="action-btn" data-card="${escapeHTML(student.id)}">ID Card</button>
          <button class="action-btn delete-btn" data-delete="${escapeHTML(student.id)}">Delete</button>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty">No students found.</td></tr>`;

  refreshStudentOptions();
}

$("studentSearch").addEventListener("input", event => renderStudents(event.target.value));

$("studentTable").addEventListener("click", event => {
  const deleteId = event.target.dataset.delete;
  const cardId = event.target.dataset.card;

  if (deleteId) {
    if (!confirm("Delete this student and their attendance records?")) return;
    students = students.filter(student => student.id !== deleteId);
    attendance = attendance.filter(record => record.studentId !== deleteId);
    messages = messages.filter(m => m.studentId !== deleteId);
    saveMessages();
    saveStudents();
    saveAttendance();
    refreshAll();
    showToast("Student deleted.");
  }

  if (cardId) {
    navigateTo("idcards");
    $("idStudent").value = cardId;
    generateCard();
  }
});

/* ATTENDANCE */
function markAttendance(studentId, source = "Manual") {
  const student = students.find(item => item.id === studentId);

  if (!student) {
    showToast("Student not found!");
    return false;
  }

  const today = getToday();
  const alreadyMarked = attendance.some(record =>
    record.studentId === studentId && record.date === today
  );

  if (alreadyMarked) {
    showToast(student.name + " is already marked present today.");
    return false;
  }

  attendance.push({
    studentId: student.id,
    studentName: student.name,
    className: student.className,
    section: student.section,
    date: today,
    time: new Date().toLocaleTimeString("en-IN"),
    status: "Present",
    source
  });

  saveAttendance();
  sendMessage({
    studentId: student.id,
    from: "school",
    text: `${student.name} reached school safely. Marked present at ${new Date().toLocaleTimeString("en-IN")} on ${getToday()}.`,
    auto: true
  });
  refreshAll();

  $("scanResult").innerHTML = `
    <div class="badge present">PRESENT</div>
    <h3>${escapeHTML(student.name)}</h3>
    <p>Student ID: ${escapeHTML(student.id)}</p>
    <p>Class: ${escapeHTML(student.className)}-${escapeHTML(student.section)}</p>
    <p>Attendance recorded successfully.</p>
  `;

  showToast(student.name + " marked Present!");
  return true;
}

function getTodayRecords() {
  return attendance.filter(record => record.date === getToday());
}

function renderAttendance(search = "") {
  const records = getTodayRecords().filter(record =>
    [record.studentName, record.studentId, record.className].join(" ").toLowerCase().includes(search.toLowerCase())
  );

  $("attendanceTable").innerHTML = records.length
    ? records.map(record => `
      <tr>
        <td>${escapeHTML(record.studentId)}</td>
        <td>${escapeHTML(record.studentName)}</td>
        <td>${escapeHTML(record.className)}-${escapeHTML(record.section)}</td>
        <td>${escapeHTML(record.time)}</td>
        <td><span class="badge present">Present</span></td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="empty">No attendance records yet.</td></tr>`;
}

$("attendanceSearch").addEventListener("input", event => renderAttendance(event.target.value));

$("manualMark").addEventListener("click", () => {
  const studentId = $("manualStudent").value;
  if (!studentId) {
    showToast("Please select a student.");
    return;
  }
  markAttendance(studentId, "Manual");
});

/* QR CODE AND STUDENT OPTIONS */
function refreshStudentOptions() {
  const options = students.map(student => `
    <option value="${escapeHTML(student.id)}">${escapeHTML(student.name)} - ${escapeHTML(student.id)}</option>
  `).join("");

  $("manualStudent").innerHTML = '<option value="">Select student</option>' + options;
  $("idStudent").innerHTML = '<option value="">Choose a student</option>' + options;
}

function generateCard() {
  const studentId = $("idStudent").value;
  const student = students.find(item => item.id === studentId);

  if (!student) {
    showToast("Please select a student.");
    return;
  }

  const photoHTML = student.photo
    ? `<img class="id-photo" src="${student.photo}" alt="Student photo">`
    : `<div class="id-photo-placeholder">${escapeHTML(student.name.charAt(0).toUpperCase())}</div>`;

  $("idCardArea").innerHTML = `
    <div class="id-card" id="printableCard">
      <div class="id-card-header">
        <div class="school-brand">
          <div class="school-emblem">JE</div>
          <div class="school-heading">
            <h3>${SCHOOL.name}</h3>
            <p>${SCHOOL.type}</p>
            <p class="school-place">${SCHOOL.place}</p>
          </div>
        </div>
        <div class="id-card-label">STUDENT IDENTITY CARD</div>
      </div>

      <div class="id-card-body">
        ${photoHTML}

        <h2 class="id-student-name">${escapeHTML(student.name)}</h2>
        <p class="id-student-class">CLASS ${escapeHTML(student.className)} - SECTION ${escapeHTML(student.section)}</p>

        <div class="id-details-qr">
          <div class="id-details">
            <div><strong>STUDENT ID:</strong> ${escapeHTML(student.id)}</div>
            <div><strong>ROLL NO:</strong> ${escapeHTML(student.roll)}</div>
            <div><strong>CLASS:</strong> ${escapeHTML(student.className)}-${escapeHTML(student.section)}</div>
            <div><strong>D.O.B:</strong> ${escapeHTML(student.dob || "Not added")}</div>
          </div>

          <div class="id-qr-area">
            <div id="qrOutput"></div>
            <small>SCAN QR</small>
          </div>
        </div>

        <div class="id-card-footer">
          ${SCHOOL.full}<br>
          School Year: 2026–2027
        </div>
      </div>
    </div>

    <div class="id-card-actions">
      <button class="primary-btn" id="printCard">Print ID Card</button>
    </div>
  `;

  if (typeof QRCode === "undefined") {
    showToast("QR library unavailable. Check your internet.");
    return;
  }

  new QRCode($("qrOutput"), {
    text: student.id,
    width: 64,
    height: 64,
    correctLevel: QRCode.CorrectLevel.H
  });

  $("printCard").addEventListener("click", () => window.print());
  showToast("New student ID card generated!");
}

$("generateCard").addEventListener("click", generateCard);

/* CAMERA QR SCANNER */
async function startScanner() {
  if (typeof Html5Qrcode === "undefined") {
    showToast("Scanner library unavailable. Check internet.");
    return;
  }

  if (scanner) {
    showToast("Scanner is already active.");
    return;
  }

  try {
    scanner = new Html5Qrcode("reader");

    await scanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      decodedText => {
        const success = markAttendance(decodedText, "QR Scan");
        $("scanMessage").textContent = success
          ? "QR scanned and attendance recorded."
          : "QR scanned, but attendance was not recorded.";
      },
      () => {}
    );

    showToast("Camera scanner started.");
  } catch (error) {
    console.error("Scanner error:", error);
    scanner = null;
    showToast("Camera unavailable. Check permissions and HTTPS.");
  }
}

async function stopScanner() {
  if (!scanner) return;
  try {
    if (scanner.isScanning) await scanner.stop();
    await scanner.clear();
  } catch (error) {
    console.warn("Scanner stop:", error);
  } finally {
    scanner = null;
  }
}

$("startScanner").addEventListener("click", startScanner);
$("stopScanner").addEventListener("click", stopScanner);

/* DASHBOARD AND REPORTS */
function refreshDashboard() {
  const todayRecords = getTodayRecords();
  const present = todayRecords.length;
  const notMarked = Math.max(0, students.length - present);
  const rate = students.length ? Math.round((present / students.length) * 100) : 0;

  $("totalStudents").textContent = students.length;
  $("presentCount").textContent = present;
  $("absentCount").textContent = notMarked;
  $("attendanceRate").textContent = rate + "%";

  $("recentAttendance").innerHTML = todayRecords.length
    ? todayRecords.slice(-5).reverse().map(record => `
      <tr>
        <td>${escapeHTML(record.studentName)}</td>
        <td>${escapeHTML(record.className)}-${escapeHTML(record.section)}</td>
        <td>${escapeHTML(record.time)}</td>
        <td><span class="badge present">Present</span></td>
      </tr>
    `).join("")
    : `<tr><td colspan="4" class="empty">No records yet.</td></tr>`;

  $("reportStudents").textContent = students.length;
  $("reportPresent").textContent = present;
  $("reportAbsent").textContent = notMarked;
  $("reportRate").textContent = rate + "%";

  $("reportSummary").innerHTML = students.length
    ? students.map(student => {
      const record = todayRecords.find(item => item.studentId === student.id);
      return `
        <div class="summary-row">
          <span>${escapeHTML(student.name)}</span>
          <span class="badge ${record ? "present" : "absent"}">${record ? "Present" : "Not marked"}</span>
        </div>
      `;
    }).join("")
    : '<p class="empty">No students registered.</p>';
}

/* CSV EXPORT */
$("exportCSV").addEventListener("click", () => {
  const todayRecords = getTodayRecords();

  if (!todayRecords.length) {
    showToast("No attendance records to export.");
    return;
  }

  const rows = [
    ["Student ID", "Name", "Class", "Section", "Date", "Time", "Status"],
    ...todayRecords.map(record => [
      record.studentId, record.studentName, record.className,
      record.section, record.date, record.time, record.status
    ])
  ];

  const csv = rows.map(row =>
    row.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(",")
  ).join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "SmartAttend-Attendance-" + getToday() + ".csv";
  link.click();
  URL.revokeObjectURL(url);
  showToast("CSV report downloaded.");
});

/* PARENT MESSAGES */
function sendMessage({ studentId, from, text, auto = false }) {
  messages.push({
    id: "M" + Date.now() + Math.floor(Math.random() * 1000),
    studentId, from, text, auto,
    createdAt: new Date().toISOString(),
    read: false
  });
  saveMessages();
}

function formatMessageTime(iso) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
  });
}

function refreshMessageOptions() {
  const classes = [...new Set(students.map(s => `${s.className}-${s.section}`))].sort();
  $("msgTarget").innerHTML =
    '<option value="all">All parents</option>' +
    classes.map(c => `<option value="class:${escapeHTML(c)}">Class ${escapeHTML(c)} parents</option>`).join("") +
    students.map(s => `<option value="student:${escapeHTML(s.id)}">${escapeHTML(s.name)} (${escapeHTML(s.parent || "Parent")})</option>`).join("");
}

function renderMessages() {
  const unread = messages.filter(m => m.from === "parent" && !m.read).length;
  const badge = $("msgBadge");
  badge.textContent = unread;
  badge.classList.toggle("hidden", unread === 0);

  const list = [...messages].reverse().slice(0, 60);
  $("messageList").innerHTML = list.length
    ? list.map(m => {
        const student = students.find(s => s.id === m.studentId);
        const who = student ? student.name : m.studentId;
        const fromParent = m.from === "parent";
        return `
          <div class="msg-item ${fromParent ? "from-parent" : ""}">
            <div class="msg-meta">
              <strong>${fromParent ? "Parent of " + escapeHTML(who) : "To parent of " + escapeHTML(who)}</strong>
              <span>${formatMessageTime(m.createdAt)}${m.auto ? " · automatic" : ""}</span>
            </div>
            <p>${escapeHTML(m.text)}</p>
            ${fromParent ? `<button class="action-btn" data-reply="${escapeHTML(m.studentId)}">Reply</button>` : ""}
          </div>`;
      }).join("")
    : '<p class="empty">No messages yet.</p>';
}

$("sendMessageBtn").addEventListener("click", () => {
  const text = $("msgText").value.trim();
  const target = $("msgTarget").value;
  if (!text) { showToast("Please type a message."); return; }

  let recipients = students;
  if (target.startsWith("class:")) {
    const cls = target.slice(6);
    recipients = students.filter(s => `${s.className}-${s.section}` === cls);
  } else if (target.startsWith("student:")) {
    recipients = students.filter(s => s.id === target.slice(8));
  }

  if (!recipients.length) { showToast("No students found for this selection."); return; }

  recipients.forEach(s => sendMessage({ studentId: s.id, from: "school", text }));
  $("msgText").value = "";
  refreshAll();
  showToast(`Message sent to ${recipients.length} parent${recipients.length > 1 ? "s" : ""}.`);
});

$("messageList").addEventListener("click", event => {
  const id = event.target.dataset.reply;
  if (!id) return;
  $("msgTarget").value = "student:" + id;
  $("msgText").focus();
});

$("markReadBtn").addEventListener("click", () => {
  messages.forEach(m => { if (m.from === "parent") m.read = true; });
  saveMessages();
  renderMessages();
});

/* Pick up replies sent from the parent app in another tab */
window.addEventListener("storage", event => {
  if (event.key === STORAGE.messages) {
    messages = JSON.parse(event.newValue || "[]");
    renderMessages();
  }
});

/* REFRESH EVERYTHING */
function refreshAll() {
  renderStudents($("studentSearch").value || "");
  renderAttendance($("attendanceSearch").value || "");
  refreshDashboard();
  refreshStudentOptions();
  refreshMessageOptions();
  renderMessages();
}