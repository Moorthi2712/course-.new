/* LearnSpace AI — Floating Assistant UI (Connected strictly to /api/ai/* backend) */

(function () {
  const WELCOME_MSG =
    "Hey! I'm LearnSpace AI. I'm here to help you learn, understand concepts, solve coding doubts and improve your skills. What would you like to learn today?";

  const SUGGESTIONS = [
    'Recommend a course for me',
    'Explain Python loops in Tamil',
    'Quiz me with 3 practice MCQs',
    'Build my 7-day study plan',
    'Summarize my learning progress'
  ];

  let status = { enabled: true, providerConfigured: false, remainingToday: 0, dailyLimit: 30 };
  let activeConversationId = null;
  let showingHistory = false;
  let isSending = false;

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatAiText(raw) {
    // Safe HTML rendering with fenced code block formatting
    const escaped = esc(raw);
    return escaped
      .replace(/```[\w]*\n([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
      .replace(/`([^`]+)`/g, '<code style="background:#efede6;padding:1px 4px;border-radius:3px;">$1</code>')
      .replace(/\n/g, '<br/>');
  }

  function detectCourseContext() {
    const params = new URLSearchParams(window.location.search);
    return params.get('course') || params.get('id') || '';
  }

  function mountWidget() {
    if (document.getElementById('ls-ai-fab')) return;

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'ls-ai-fab';
    fab.className = 'ls-ai-fab';
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'ls-ai-panel');
    fab.innerHTML = `
      <span class="ls-ai-fab__icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>
        </svg>
      </span>
      <span>LearnSpace AI</span>
    `;

    const panel = document.createElement('section');
    panel.id = 'ls-ai-panel';
    panel.className = 'ls-ai-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'LearnSpace AI Assistant');
    panel.hidden = true;
    panel.innerHTML = `
      <div class="ls-ai-head">
        <div class="ls-ai-brand">
          <span class="ls-ai-brand__dot" aria-hidden="true">AI</span>
          <div>
            <strong>LearnSpace AI</strong>
            <span class="ls-ai-status" id="ls-ai-status">Checking status...</span>
          </div>
        </div>
        <div class="ls-ai-head-actions">
          <button type="button" class="ls-ai-icon-btn" id="ls-ai-new-btn" title="Start a fresh conversation">New</button>
          <button type="button" class="ls-ai-icon-btn" id="ls-ai-history-btn" title="Conversation history">History</button>
          <button type="button" class="ls-ai-icon-btn" id="ls-ai-close-btn" aria-label="Close LearnSpace AI">×</button>
        </div>
      </div>

      <div class="ls-ai-controls">
        <div style="display:flex;gap:0.4rem;align-items:center;">
          <select id="ls-ai-lang" aria-label="Response language">
            <option value="en">English</option>
            <option value="ta">தமிழ் (Tamil)</option>
          </select>
          <select id="ls-ai-level" aria-label="Explanation level">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        <span class="ls-ai-quota" id="ls-ai-quota"></span>
      </div>

      <div class="ls-ai-history" id="ls-ai-history" hidden></div>

      <div class="ls-ai-messages" id="ls-ai-messages" aria-live="polite">
        <div class="ls-ai-msg ls-ai-msg--assistant">${esc(WELCOME_MSG)}</div>
      </div>

      <div class="ls-ai-suggestions" id="ls-ai-suggestions">
        ${SUGGESTIONS.map((q) => `<button type="button" class="ls-ai-chip" data-ai-prompt="${esc(q)}">${esc(q)}</button>`).join('')}
      </div>

      <form class="ls-ai-form" id="ls-ai-form">
        <textarea id="ls-ai-input" class="ls-ai-input" rows="1" placeholder="Ask about courses, code, or Tamil..."></textarea>
        <button type="submit" class="btn btn--primary btn--sm" id="ls-ai-send-btn">Send</button>
      </form>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    const msgsEl = panel.querySelector('#ls-ai-messages');
    const histEl = panel.querySelector('#ls-ai-history');
    const statusEl = panel.querySelector('#ls-ai-status');
    const quotaEl = panel.querySelector('#ls-ai-quota');
    const inputEl = panel.querySelector('#ls-ai-input');
    const sendBtn = panel.querySelector('#ls-ai-send-btn');

    function appendBubble(role, text, isError = false) {
      const div = document.createElement('div');
      div.className = `ls-ai-msg ${isError ? 'ls-ai-msg--error' : `ls-ai-msg--${role}`}`;
      div.innerHTML = isError ? esc(text) : formatAiText(text);
      msgsEl.appendChild(div);
      msgsEl.scrollTop = msgsEl.scrollHeight;
      return div;
    }

    function resetToNewChat() {
      activeConversationId = null;
      showingHistory = false;
      histEl.hidden = true;
      msgsEl.hidden = false;
      msgsEl.innerHTML = `<div class="ls-ai-msg ls-ai-msg--assistant">${esc(WELCOME_MSG)}</div>`;
    }

    async function refreshStatus() {
      try {
        status = await window.LearnSpaceAPI.get('/api/ai/status');
        if (!status.enabled) {
          statusEl.textContent = 'Disabled by Admin';
        } else if (!status.providerConfigured) {
          statusEl.textContent = 'API Key Pending';
        } else {
          statusEl.textContent = `${status.model} · Live`;
        }
        const user = window.LearnSpaceAuth && window.LearnSpaceAuth.getSession();
        quotaEl.textContent = user ? `${status.remainingToday}/${status.dailyLimit} left today` : 'Sign in to chat';
      } catch {
        statusEl.textContent = 'Offline';
      }
    }

    async function loadHistory() {
      const user = window.LearnSpaceAuth && window.LearnSpaceAuth.getSession();
      if (!user) {
        histEl.innerHTML = `<div class="ls-ai-msg ls-ai-msg--error">Please sign in as a student to view conversation history.</div>`;
        return;
      }
      try {
        const data = await window.LearnSpaceAPI.get('/api/ai/conversations');
        const list = data.conversations || [];
        if (!list.length) {
          histEl.innerHTML = `<div class="ls-ai-msg ls-ai-msg--assistant">No saved conversations yet. Start chatting to save your history!</div>`;
          return;
        }
        histEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;">
            <strong style="font-family:var(--font-mono);font-size:0.74rem;text-transform:uppercase;">Your Conversations (${list.length})</strong>
            <button type="button" class="btn btn--sm" id="ls-ai-clear-all">Clear All</button>
          </div>
          ${list
            .map(
              (c) => `
            <div class="ls-ai-hist-item">
              <button type="button" class="ls-ai-hist-title" data-open-conv="${esc(c.id)}">${esc(c.title)}</button>
              <button type="button" class="btn btn--sm" data-del-conv="${esc(c.id)}" aria-label="Delete conversation">×</button>
            </div>
          `
            )
            .join('')}
        `;
        const clearBtn = histEl.querySelector('#ls-ai-clear-all');
        if (clearBtn) {
          clearBtn.addEventListener('click', async () => {
            await window.LearnSpaceAPI.del('/api/ai/conversations');
            resetToNewChat();
          });
        }
      } catch (err) {
        histEl.innerHTML = `<div class="ls-ai-msg ls-ai-msg--error">${esc(err.message)}</div>`;
      }
    }

    async function openConversation(convId) {
      const data = await window.LearnSpaceAPI.get(`/api/ai/conversations/${encodeURIComponent(convId)}`);
      activeConversationId = convId;
      showingHistory = false;
      histEl.hidden = true;
      msgsEl.hidden = false;
      msgsEl.innerHTML = '';
      (data.messages || []).forEach((m) => appendBubble(m.role, m.content));
      panel.querySelector('#ls-ai-lang').value = data.conversation.language || 'en';
      panel.querySelector('#ls-ai-level').value = data.conversation.level || 'beginner';
    }

    async function sendMessage(text) {
      const clean = String(text || '').trim();
      if (!clean || isSending) return;
      const user = window.LearnSpaceAuth && window.LearnSpaceAuth.getSession();
      if (!user) {
        appendBubble('assistant', 'Please sign in with your student account first to chat with LearnSpace AI.', true);
        return;
      }

      isSending = true;
      sendBtn.disabled = true;
      showingHistory = false;
      histEl.hidden = true;
      msgsEl.hidden = false;
      appendBubble('user', clean);
      inputEl.value = '';

      const typing = document.createElement('div');
      typing.className = 'ls-ai-typing';
      typing.textContent = 'LearnSpace AI is thinking...';
      msgsEl.appendChild(typing);
      msgsEl.scrollTop = msgsEl.scrollHeight;

      try {
        const res = await window.LearnSpaceAPI.post('/api/ai/chat', {
          message: clean,
          conversationId: activeConversationId,
          language: panel.querySelector('#ls-ai-lang').value,
          level: panel.querySelector('#ls-ai-level').value,
          courseId: detectCourseContext()
        });
        typing.remove();
        activeConversationId = res.conversationId;
        appendBubble('assistant', res.reply);
        quotaEl.textContent = `${res.remainingToday}/${status.dailyLimit} left today`;
      } catch (err) {
        typing.remove();
        appendBubble('assistant', err.message || 'LearnSpace AI is unavailable right now.', true);
      } finally {
        isSending = false;
        sendBtn.disabled = false;
        inputEl.focus();
      }
    }

    fab.addEventListener('click', () => {
      const open = panel.hidden;
      panel.hidden = !open;
      fab.setAttribute('aria-expanded', String(open));
      if (open) {
        refreshStatus();
        inputEl.focus();
      }
    });

    panel.querySelector('#ls-ai-close-btn').addEventListener('click', () => {
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
    });

    panel.querySelector('#ls-ai-new-btn').addEventListener('click', resetToNewChat);

    panel.querySelector('#ls-ai-history-btn').addEventListener('click', async () => {
      showingHistory = !showingHistory;
      histEl.hidden = !showingHistory;
      msgsEl.hidden = showingHistory;
      if (showingHistory) await loadHistory();
    });

    histEl.addEventListener('click', async (e) => {
      const openBtn = e.target.closest('[data-open-conv]');
      if (openBtn) {
        await openConversation(openBtn.getAttribute('data-open-conv'));
        return;
      }
      const delBtn = e.target.closest('[data-del-conv]');
      if (delBtn) {
        const id = delBtn.getAttribute('data-del-conv');
        await window.LearnSpaceAPI.del(`/api/ai/conversations/${encodeURIComponent(id)}`);
        if (activeConversationId === id) activeConversationId = null;
        await loadHistory();
      }
    });

    panel.querySelector('#ls-ai-suggestions').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-ai-prompt]');
      if (!chip) return;
      sendMessage(chip.getAttribute('data-ai-prompt'));
    });

    panel.querySelector('#ls-ai-form').addEventListener('submit', (e) => {
      e.preventDefault();
      sendMessage(inputEl.value);
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(inputEl.value);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', mountWidget);
})();
