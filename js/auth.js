document.addEventListener('DOMContentLoaded', () => {
    // Check auth status on protected pages
    const path = window.location.pathname;
    const protectedRoutes = ['/feed.html', '/dms.html', '/profile.html', '/admin.html'];

    if (protectedRoutes.some(route => path.includes(route))) {
        checkAuth();
    }

    // Register Form Handler
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const studentId = document.getElementById('student-id').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const errorDiv = document.getElementById('register-error');
            const submitBtn = document.getElementById('register-btn');

            errorDiv.classList.add('hidden');

            // Validate Silicon ID format (e.g., SI-1234-5678)
            const idRegex = /^SI-\d{4}-\d{4}$/;
            if (!idRegex.test(studentId)) {
                showError(errorDiv, "Invalid Silicon ID format. Use SI-XXXX-YYYY");
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating Account...';

            try {
                // 1. Sign up user via Supabase Auth
                const { data: authData, error: authError } = await supabase.auth.signUp({
                    email: email,
                    password: password,
                });

                if (authError) throw authError;

                // 2. Insert into users table
                const alias = generateAlias();
                const { error: dbError } = await supabase
                    .from('users')
                    .insert([
                        {
                            id: authData.user.id,
                            email: email,
                            student_id: studentId,
                            alias: alias,
                            is_verified: false,
                            is_revealed: false
                        }
                    ]);

                if (dbError) throw dbError;

                // Redirect to verify page
                window.location.href = 'verify.html';

            } catch (error) {
                showError(errorDiv, error.message);
                submitBtn.disabled = false;
                submitBtn.textContent = 'Create Account';
            }
        });
    }

    // Login Form Handler
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            const errorDiv = document.getElementById('login-error');
            const submitBtn = document.getElementById('login-btn');

            errorDiv.classList.add('hidden');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Logging in...';

            try {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: email,
                    password: password,
                });

                if (error) throw error;

                window.location.href = 'feed.html';

            } catch (error) {
                showError(errorDiv, error.message);
                submitBtn.disabled = false;
                submitBtn.textContent = 'Login';
            }
        });
    }

    // Logout Handler
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            await supabase.auth.signOut();
            window.location.href = 'login.html';
        });
    }
});

async function checkAuth() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        window.location.href = 'login.html';
    }
}

function showError(element, message) {
    element.textContent = message;
    element.classList.remove('hidden');
}
