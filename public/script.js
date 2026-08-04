let currentUser = null;

const loginScreen = document.getElementById('login-screen');
const mainDashboard = document.getElementById('main-dashboard');
const loginForm = document.getElementById('login-form');
const adminFormSection = document.getElementById('admin-form-section');
const actionHeader = document.getElementById('action-header');

// Toast Notification Manager
function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type} show`;

    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle';
    toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;

    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// Authentication Handlers
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();
        if (data.success) {
            currentUser = data.user;
            setupDashboard();
            showToast(`Welcome back, ${currentUser.username.toUpperCase()}!`, 'success');
        } else {
            showToast(data.error || 'Authentication failed', 'error');
        }
    } catch (err) {
        showToast('Server connection error. Is backend running?', 'error');
    }
});

function logout() {
    currentUser = null;
    mainDashboard.classList.add('hidden');
    loginScreen.classList.remove('hidden');
    document.getElementById('login-form').reset();
    showToast('Logged out securely', 'success');
}

// Dynamic Dashboard Setup based on RBAC
function setupDashboard() {
    loginScreen.classList.add('hidden');
    mainDashboard.classList.remove('hidden');

    document.getElementById('user-display-name').textContent = currentUser.username;
    const roleBadge = document.getElementById('user-role-badge');

    if (currentUser.role === 'admin') {
        document.getElementById('dashboard-title').textContent = 'Administrator Console';
        document.getElementById('dashboard-subtitle').textContent = 'Full privileges: Management & Record Control Enabled';
        roleBadge.textContent = 'Administrator';
        roleBadge.className = 'role-tag admin-tag';

        adminFormSection.classList.remove('hidden');
        actionHeader.classList.remove('hidden');
    } else {
        document.getElementById('dashboard-title').textContent = 'Faculty Portal';
        document.getElementById('dashboard-subtitle').textContent = 'Read-Only Mode: Viewing active student performance metrics';
        roleBadge.textContent = 'Faculty Member';
        roleBadge.className = 'role-tag faculty-tag';

        adminFormSection.classList.add('hidden');
        actionHeader.classList.add('hidden');
    }

    fetchStudents();
}

// Fetch and Render Students Data
async function fetchStudents() {
    const tableBody = document.getElementById('students-table-body');
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center loading-row"><i class="fas fa-spinner fa-spin"></i> Synchronizing database records...</td></tr>`;

    try {
        const res = await fetch('/api/students');
        const students = await res.json();
        tableBody.innerHTML = '';

        if (students.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6" class="text-center empty-row"><i class="fas fa-folder-open"></i> No student records found in database.</td></tr>`;
            return;
        }

        students.forEach(student => {
            const row = document.createElement('tr');
            let attendanceClass = student.attendance >= 75 ? 'text-success' : 'text-danger';
            let attendanceIcon = student.attendance >= 75 ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down';

            let rowHTML = `
                <td><span class="roll-badge">${student.roll_no}</span></td>
                <td><strong>${student.name}</strong></td>
                <td><span class="badge badge-light">${student.batch}</span></td>
                <td class="${attendanceClass}">
                    <i class="fas ${attendanceIcon}"></i> <strong>${student.attendance}%</strong>
                </td>
                <td><span class="badge badge-grade">${student.grade}</span></td>
            `;

            if (currentUser.role === 'admin') {
                rowHTML += `<td>
                    <button onclick="deleteStudent(${student.id})" class="btn-delete" title="Delete Record">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>`;
            }

            row.innerHTML = rowHTML;
            tableBody.appendChild(row);
        });
    } catch (err) {
        showToast('Failed to retrieve student records', 'error');
    }
}

// Add Student Form Handler
document.getElementById('student-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const newStudent = {
        name: document.getElementById('name').value,
        roll_no: document.getElementById('roll_no').value,
        batch: document.getElementById('batch').value,
        attendance: document.getElementById('attendance').value,
        grade: document.getElementById('grade').value
    };

    try {
        const res = await fetch('/api/students', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-user-role': currentUser.role
            },
            body: JSON.stringify(newStudent)
        });

        const data = await res.json();
        if (res.ok) {
            document.getElementById('student-form').reset();
            fetchStudents();
            showToast('Student registered successfully!', 'success');
        } else {
            showToast(data.error || 'Failed to add student', 'error');
        }
    } catch (err) {
        showToast('Server communication failure', 'error');
    }
});

// Delete Record Handler
async function deleteStudent(id) {
    if (confirm('Are you sure you want to permanently purge this record?')) {
        try {
            const res = await fetch(`/api/students/${id}`, {
                method: 'DELETE',
                headers: { 'x-user-role': currentUser.role }
            });

            if (res.ok) {
                fetchStudents();
                showToast('Record deleted successfully', 'success');
            } else {
                const data = await res.json();
                showToast(data.error || 'Unauthorized action', 'error');
            }
        } catch (err) {
            showToast('Deletion request failed', 'error');
        }
    }
}