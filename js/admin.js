document.addEventListener('DOMContentLoaded', async () => {
    // Basic admin check (in a real app, verify role via Supabase RPC or edge function)
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    loadReports();
    loadUsers();
});

async function loadReports() {
    const tbody = document.getElementById('reports-list');

    const { data: reports, error } = await supabase
        .from('reports')
        .select(`
            id,
            reason,
            status,
            target_post_id,
            target_dm_id,
            reporter:users!reporter_id(alias)
        `)
        .order('created_at', { ascending: false });

    if (error) {
        tbody.innerHTML = `<tr><td colspan="6">Error loading reports: ${error.message}</td></tr>`;
        return;
    }

    if (reports.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No reports found.</td></tr>';
        return;
    }

    tbody.innerHTML = '';
    reports.forEach(report => {
        const target = report.target_post_id ? `Post: ${report.target_post_id.substring(0,8)}...` :
                      (report.target_dm_id ? `DM: ${report.target_dm_id.substring(0,8)}...` : 'Unknown');

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${report.id.substring(0,8)}...</td>
            <td>${report.reporter?.alias || 'Unknown'}</td>
            <td>${target}</td>
            <td>${escapeHTML(report.reason)}</td>
            <td>
                <select onchange="updateReportStatus('${report.id}', this.value)">
                    <option value="pending" ${report.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="reviewed" ${report.status === 'reviewed' ? 'selected' : ''}>Reviewed</option>
                    <option value="actioned" ${report.status === 'actioned' ? 'selected' : ''}>Actioned</option>
                </select>
            </td>
            <td>
                ${report.target_post_id ? `<button onclick="deletePost('${report.target_post_id}')">Delete Post</button>` : ''}
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function loadUsers() {
    const tbody = document.getElementById('users-list');

    const { data: users, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        tbody.innerHTML = `<tr><td colspan="6">Error loading users: ${error.message}</td></tr>`;
        return;
    }

    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No users found.</td></tr>';
        return;
    }

    tbody.innerHTML = '';
    users.forEach(user => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>🎭 ${user.alias}</td>
            <td>${user.student_id}</td>
            <td>${user.email}</td>
            <td>${user.is_verified ? '✅' : '❌'}</td>
            <td>${user.is_banned ? 'Yes' : 'No'}</td>
            <td>
                <button onclick="toggleBan('${user.id}', ${!user.is_banned})">
                    ${user.is_banned ? 'Unban' : 'Ban'}
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

async function updateReportStatus(reportId, newStatus) {
    const { error } = await supabase
        .from('reports')
        .update({ status: newStatus })
        .eq('id', reportId);

    if (error) alert('Error updating report: ' + error.message);
}

async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post?')) return;

    const { error } = await supabase
        .from('posts')
        .update({ is_deleted: true })
        .eq('id', postId);

    if (error) {
        alert('Error deleting post: ' + error.message);
    } else {
        alert('Post deleted.');
    }
}

async function toggleBan(userId, banStatus) {
    const action = banStatus ? 'ban' : 'unban';
    if (!confirm(`Are you sure you want to ${action} this user?`)) return;

    const { error } = await supabase
        .from('users')
        .update({ is_banned: banStatus })
        .eq('id', userId);

    if (error) {
        alert(`Error ${action}ning user: ` + error.message);
    } else {
        loadUsers();
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g,
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
