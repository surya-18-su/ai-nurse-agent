let currentUser = null;
let currentChatUserId = null;
let currentChatAlias = null;
let dmSubscription = null;

document.addEventListener('DOMContentLoaded', async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    currentUser = user;

    await loadConversations();

    // Search users
    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', async () => {
            const query = document.getElementById('user-search').value.trim();
            if (!query) return;

            const resultsContainer = document.getElementById('search-results');
            resultsContainer.innerHTML = 'Searching...';
            resultsContainer.classList.remove('hidden');

            const { data, error } = await supabase
                .from('users')
                .select('id, alias')
                .ilike('alias', `%${query}%`)
                .neq('id', currentUser.id)
                .limit(5);

            if (error) {
                resultsContainer.innerHTML = 'Error searching users.';
                return;
            }

            if (data.length === 0) {
                resultsContainer.innerHTML = 'No users found.';
                return;
            }

            resultsContainer.innerHTML = '';
            data.forEach(u => {
                const div = document.createElement('div');
                div.className = 'search-result-item';
                div.textContent = `🎭 ${u.alias}`;
                div.onclick = () => {
                    openChat(u.id, u.alias);
                    resultsContainer.classList.add('hidden');
                    document.getElementById('user-search').value = '';
                };
                resultsContainer.appendChild(div);
            });
        });
    }

    // Send DM
    const sendBtn = document.getElementById('send-dm-btn');
    if (sendBtn) {
        sendBtn.addEventListener('click', async () => {
            if (!currentChatUserId) return;

            const contentInput = document.getElementById('dm-content');
            const content = contentInput.value.trim();
            if (!content) return;

            sendBtn.disabled = true;

            const { error } = await supabase
                .from('dms')
                .insert([
                    {
                        sender_id: currentUser.id,
                        receiver_id: currentChatUserId,
                        content: content,
                        is_read: false
                    }
                ]);

            if (!error) {
                contentInput.value = '';
                // Optimistically render message
                renderMessage({
                    sender_id: currentUser.id,
                    content: content,
                    created_at: new Date().toISOString()
                });
            } else {
                alert('Error sending message.');
            }

            sendBtn.disabled = false;
        });
    }
});

async function loadConversations() {
    const list = document.getElementById('conversation-list');

    // Get all unique users we've chatted with
    // Note: In a real app with more users, you'd want a more complex query or a separate conversations table
    // For simplicity, we fetch all DMs involving the user and extract unique counterparts
    const { data: dms, error } = await supabase
        .from('dms')
        .select(`
            sender_id,
            receiver_id,
            created_at,
            sender:users!sender_id(id, alias),
            receiver:users!receiver_id(id, alias)
        `)
        .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
        .order('created_at', { ascending: false });

    if (error) {
        list.innerHTML = '<div class="error-state">Error loading conversations.</div>';
        return;
    }

    const uniqueUsers = new Map();

    dms.forEach(dm => {
        const otherUser = dm.sender_id === currentUser.id ? dm.receiver : dm.sender;
        if (otherUser && !uniqueUsers.has(otherUser.id)) {
            uniqueUsers.set(otherUser.id, otherUser);
        }
    });

    list.innerHTML = '';

    if (uniqueUsers.size === 0) {
        list.innerHTML = '<div style="padding: 1rem; color: var(--text-secondary); text-align: center;">No conversations yet. Search for an alias to start chatting.</div>';
        return;
    }

    uniqueUsers.forEach((user, id) => {
        const div = document.createElement('div');
        div.className = 'conversation-item';
        div.id = `conv-${id}`;
        div.innerHTML = `<span class="conversation-alias">🎭 ${user.alias}</span>`;
        div.onclick = () => openChat(id, user.alias);
        list.appendChild(div);
    });
}

async function openChat(userId, alias) {
    currentChatUserId = userId;
    currentChatAlias = alias;

    // Update UI active states
    document.querySelectorAll('.conversation-item').forEach(el => el.classList.remove('active'));
    const activeConv = document.getElementById(`conv-${userId}`);
    if (activeConv) activeConv.classList.add('active');

    document.getElementById('chat-header').classList.remove('hidden');
    document.getElementById('chat-input-area').classList.remove('hidden');
    document.getElementById('current-chat-alias').textContent = `🎭 ${alias}`;

    const messagesContainer = document.getElementById('chat-messages');
    messagesContainer.innerHTML = 'Loading messages...';

    // Load messages
    const { data: messages, error } = await supabase
        .from('dms')
        .select('*')
        .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${userId}),and(sender_id.eq.${userId},receiver_id.eq.${currentUser.id})`)
        .order('created_at', { ascending: true });

    if (error) {
        messagesContainer.innerHTML = 'Error loading messages.';
        return;
    }

    messagesContainer.innerHTML = '';
    if (messages.length === 0) {
        messagesContainer.innerHTML = '<div class="empty-state">Start the conversation!</div>';
    } else {
        messages.forEach(msg => renderMessage(msg));
    }

    scrollToBottom();
    setupChatSubscription(userId);
}

function renderMessage(msg) {
    const messagesContainer = document.getElementById('chat-messages');
    const emptyState = messagesContainer.querySelector('.empty-state');
    if (emptyState) emptyState.remove();

    const isMine = msg.sender_id === currentUser.id;
    const time = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Check for reveal message format (simple string check for MVP)
    const isReveal = msg.content.startsWith('{"type":"reveal"');

    const div = document.createElement('div');

    if (isReveal && !isMine) {
        try {
            const revealData = JSON.parse(msg.content);
            div.className = 'message reveal-msg';
            div.innerHTML = `
                <strong>${currentChatAlias} has revealed their identity!</strong><br>
                Name: ${revealData.real_name}<br>
                ID: ${revealData.student_id}
            `;
        } catch (e) {
            div.className = `message ${isMine ? 'sent' : 'received'}`;
            div.innerHTML = `${escapeHTML(msg.content)}<div class="message-meta">${time}</div>`;
        }
    } else {
        div.className = `message ${isMine ? 'sent' : 'received'}`;
        div.innerHTML = `${escapeHTML(msg.content)}<div class="message-meta">${time}</div>`;
    }

    messagesContainer.appendChild(div);
    scrollToBottom();
}

function setupChatSubscription(otherUserId) {
    if (dmSubscription) {
        supabase.removeChannel(dmSubscription);
    }

    dmSubscription = supabase
        .channel(`dms_${currentUser.id}_${otherUserId}`)
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'dms',
            filter: `receiver_id=eq.${currentUser.id}`
        }, (payload) => {
            if (payload.new.sender_id === otherUserId) {
                renderMessage(payload.new);
            }
        })
        .subscribe();
}

function scrollToBottom() {
    const container = document.getElementById('chat-messages');
    container.scrollTop = container.scrollHeight;
}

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
