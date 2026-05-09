let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', async () => {
    await loadPosts();
    setupRealtimeSubscription();

    // Post composer
    const postBtn = document.getElementById('post-btn');
    if (postBtn) {
        postBtn.addEventListener('click', async () => {
            const content = document.getElementById('post-content').value.trim();
            const tag = document.getElementById('post-tag').value;
            const errorDiv = document.getElementById('post-error');

            if (!content) return;

            postBtn.disabled = true;
            postBtn.textContent = 'Posting...';
            errorDiv.classList.add('hidden');

            try {
                const { data: { user } } = await supabase.auth.getUser();

                // Get user's current alias
                const { data: userData } = await supabase
                    .from('users')
                    .select('alias')
                    .eq('id', user.id)
                    .single();

                const { error } = await supabase
                    .from('posts')
                    .insert([
                        {
                            user_id: user.id,
                            alias_snapshot: userData.alias,
                            content: content,
                            tag: tag
                        }
                    ]);

                if (error) throw error;

                document.getElementById('post-content').value = '';

            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.classList.remove('hidden');
            } finally {
                postBtn.disabled = false;
                postBtn.textContent = 'Post Anonymously';
            }
        });
    }

    // Filter tags
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentFilter = e.target.dataset.tag;
            loadPosts();
        });
    });
});

async function loadPosts() {
    const feedList = document.getElementById('feed-list');
    feedList.innerHTML = '<div class="loading-state">Loading posts...</div>';

    let query = supabase
        .from('posts')
        .select('*')
        .eq('is_deleted', false)
        .order('created_at', { ascending: false });

    if (currentFilter !== 'all') {
        query = query.eq('tag', currentFilter);
    }

    const { data: posts, error } = await query;

    if (error) {
        feedList.innerHTML = `<div class="error-state">Error loading posts: ${error.message}</div>`;
        return;
    }

    feedList.innerHTML = '';

    if (posts.length === 0) {
        feedList.innerHTML = '<div class="empty-state" style="text-align: center; color: var(--text-secondary); padding: 2rem;">No posts found. Be the first to share!</div>';
        return;
    }

    posts.forEach(post => {
        renderPost(post, feedList);
    });
}

function renderPost(post, container, prepend = false) {
    const timeAgo = getTimeAgo(post.created_at);

    const postHTML = `
        <div class="post-card" id="post-${post.id}">
            <div class="post-header">
                <span class="post-author">🎭 ${escapeHTML(post.alias_snapshot)}</span>
                <span class="post-meta">${timeAgo}</span>
            </div>
            <div class="post-content">${escapeHTML(post.content)}</div>
            <div class="post-footer">
                <span class="post-tag">${post.tag}</span>
                <div class="post-actions">
                    <button onclick="reportPost('${post.id}')" title="Report">🚨</button>
                </div>
            </div>
        </div>
    `;

    if (prepend) {
        container.insertAdjacentHTML('afterbegin', postHTML);
    } else {
        container.insertAdjacentHTML('beforeend', postHTML);
    }
}

function setupRealtimeSubscription() {
    const channel = supabase
        .channel('public-feed')
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'posts'
        }, (payload) => {
            // Only add to UI if it matches current filter
            if (currentFilter === 'all' || payload.new.tag === currentFilter) {
                const feedList = document.getElementById('feed-list');
                // Remove empty state if present
                const emptyState = feedList.querySelector('.empty-state');
                if (emptyState) emptyState.remove();

                renderPost(payload.new, feedList, true);
            }
        })
        .subscribe();
}

async function reportPost(postId) {
    if (!confirm('Are you sure you want to report this post?')) return;

    const reason = prompt('Please briefly describe the reason for reporting:');
    if (!reason) return;

    try {
        const { data: { user } } = await supabase.auth.getUser();

        const { error } = await supabase
            .from('reports')
            .insert([
                {
                    reporter_id: user.id,
                    target_post_id: postId,
                    reason: reason,
                    status: 'pending'
                }
            ]);

        if (error) throw error;
        alert('Post reported successfully. Admins will review it.');

    } catch (error) {
        alert('Error reporting post: ' + error.message);
    }
}

// Utils
function escapeHTML(str) {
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

function getTimeAgo(dateString) {
    const date = new Date(dateString);
    const seconds = Math.floor((new Date() - date) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " mins ago";
    return Math.floor(seconds) + " secs ago";
}
