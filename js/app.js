/**
 * Child Reward Chart - Main Application Logic
 */

// DOM Elements
const views = {
    onboarding: document.getElementById('view-onboarding'),
    dashboard: document.getElementById('view-dashboard')
};

const els = {
    childNameInput: document.getElementById('input-child-name'),
    childAgeInput: document.getElementById('input-child-age'),
    btnStart: document.getElementById('btn-start'),

    // Header
    displayChildName: document.getElementById('display-child-name'),
    displayStars: document.getElementById('display-stars'),

    // Sections
    taskList: document.getElementById('task-list'),
    rewardList: document.getElementById('reward-list'),
    historyList: document.getElementById('history-list'),

    // Modals/Inputs (Simplified for MVP, using Prompt/Alert for now or simple toggles)
    btnAddTask: document.getElementById('btn-add-task'),
    btnAddReward: document.getElementById('btn-add-reward'),
    toggleEditMode: document.getElementById('toggle-edit-mode'),

    // Admin Actions
    adminActions: document.getElementById('admin-actions'),
    btnEditName: document.getElementById('btn-edit-name'),
    btnResetApp: document.getElementById('btn-reset-app')
};

let isEditMode = false;

// --- Initialization ---
function init() {
    const profile = Store.getProfile();
    if (profile) {
        showDashboard(profile);
    } else {
        showOnboarding();
    }

    bindEvents();
}

function bindEvents() {
    // Onboarding
    els.btnStart.addEventListener('click', () => {
        const name = els.childNameInput.value.trim();
        const age = els.childAgeInput.value.trim();
        if (!name) return alert('請輸入小朋友的名字或暱稱喔！');

        const profile = Store.saveProfile(name, age);
        showDashboard(profile);
    });

    // Edit Mode Toggle
    if (els.toggleEditMode) {
        els.toggleEditMode.addEventListener('change', (e) => {
            const isTurningOn = e.target.checked;

            if (isTurningOn) {
                // AUTH FLOW
                const storedPIN = Store.getAdminPIN();

                if (!storedPIN) {
                    // Create New PIN
                    const newPIN = prompt('初次使用家長模式，請設定 4 位數密碼：');
                    if (newPIN && newPIN.length === 4 && !isNaN(newPIN)) {
                        Store.saveAdminPIN(newPIN);
                        alert('密碼設定完成！請牢記密碼。');
                    } else {
                        alert('密碼設定取消或是格式錯誤 (需為 4 位數字)');
                        e.target.checked = false;
                        return;
                    }
                } else {
                    // Verify PIN
                    const inputPIN = prompt('請輸入家長密碼：');
                    if (inputPIN !== storedPIN) {
                        alert('密碼錯誤！');
                        e.target.checked = false;
                        return;
                    }
                }
            }

            // Success or turning off
            isEditMode = isTurningOn;
            document.body.classList.toggle('edit-mode', isEditMode);

            // Toggle Admin Actions visibility
            if (isEditMode) {
                els.adminActions.classList.remove('hidden');
            } else {
                els.adminActions.classList.add('hidden');
            }

            renderAll();
        });
    }

    // Admin: Edit Name
    if (els.btnEditName) {
        els.btnEditName.addEventListener('click', () => {
            const currentName = els.displayChildName.innerText;
            const newName = prompt('請輸入新的暱稱：', currentName);
            if (newName && newName.trim()) {
                const profile = Store.getProfile();
                Store.saveProfile(newName.trim(), profile.age);
                updateHeader();
                alert('暱稱已更新！');
            }
        });
    }

    // Admin: Reset App
    if (els.btnResetApp) {
        els.btnResetApp.addEventListener('click', () => {
            if (confirm('警告：確定要重設所有資料嗎？\n這將會清除星星、任務和紀錄，且無法復原！')) {
                Store.nuke();
            }
        });
    }

    // Add Task
    if (els.btnAddTask) {
        els.btnAddTask.addEventListener('click', () => {
            const title = prompt('請輸入新任務名稱：');
            if (!title) return;
            const stars = parseInt(prompt('完成可獲得幾顆星星？(1-5)', '1'));
            if (isNaN(stars) || stars < 1) return;

            Store.addTask({ title, stars, type: 'daily' });
            renderTasks();
        });
    }

    // Add Reward
    if (els.btnAddReward) {
        els.btnAddReward.addEventListener('click', () => {
            const title = prompt('請輸入獎勵名稱：');
            if (!title) return;
            const cost = parseInt(prompt('兌換需要幾顆星星？', '10'));
            if (isNaN(cost) || cost < 1) return;

            Store.addReward({ title, cost });
            renderRewards();
        });
    }
}

// --- Navigation/Routing (Simple Switch) ---
function showOnboarding() {
    views.onboarding.classList.remove('hidden');
    views.dashboard.classList.add('hidden');
}

function showDashboard(profile) {
    views.onboarding.classList.add('hidden');
    views.dashboard.classList.remove('hidden');

    updateHeader(profile);
    renderAll();
}

// --- Rendering ---
function renderAll() {
    renderTasks();
    renderRewards();
    renderHistory();
}

function updateHeader(profile) {
    if (!profile) profile = Store.getProfile();
    els.displayChildName.textContent = profile.name;
    els.displayStars.textContent = profile.stars;
}

function renderTasks() {
    const tasks = Store.getTasks();
    els.taskList.innerHTML = '';

    if (tasks.length === 0) {
        els.taskList.innerHTML = '<div class="empty-state">目前沒有任務，請家長新增！</div>';
        return;
    }

    tasks.forEach(task => {
        const isCompleted = Store.isTaskCompleted(task); // Check daily reset status
        const card = document.createElement('div');
        card.className = `task-card ${isCompleted ? 'completed' : ''}`; // Add class for styling if needed

        let actionButtonHTML = '';
        if (isEditMode) {
            actionButtonHTML = `<button class="btn-delete" onclick="handleDeleteTask('${task.id}')">刪除</button>`;
        } else {
            if (isCompleted) {
                actionButtonHTML = `<button class="btn-complete" disabled style="opacity: 0.6; cursor: not-allowed;">已完成 (明日重置)</button>`;
            } else {
                actionButtonHTML = `<button class="btn-complete" onclick="handleCompleteTask('${task.id}', ${task.stars})">完成！</button>`;
            }
        }

        card.innerHTML = `
            <div class="task-info">
                <div class="task-icon">📋</div>
                <div class="task-detail">
                    <div class="task-title">${task.title}</div>
                    <div class="task-stars">⭐ +${task.stars}</div>
                </div>
            </div>
            <div class="task-action">
                ${actionButtonHTML}
            </div>
        `;
        els.taskList.appendChild(card);
    });
}

function renderRewards() {
    const rewards = Store.getRewards();
    const profile = Store.getProfile();
    els.rewardList.innerHTML = '';

    if (rewards.length === 0) {
        els.rewardList.innerHTML = '<div class="empty-state">目前沒有獎勵，請家長新增！</div>';
        return;
    }

    rewards.forEach(reward => {
        const canAfford = profile.stars >= reward.cost;
        const card = document.createElement('div');
        card.className = `reward-card ${!canAfford ? 'disabled' : ''}`;
        card.innerHTML = `
            <div class="reward-info">
                <div class="reward-icon">🎁</div>
                <div class="reward-detail">
                    <div class="reward-title">${reward.title}</div>
                    <div class="reward-cost">⭐ ${reward.cost}</div>
                </div>
            </div>
            <div class="reward-action">
                ${isEditMode
                ? `<button class="btn-delete" onclick="handleDeleteReward('${reward.id}')">刪除</button>`
                : `<button class="btn-redeem" ${!canAfford ? 'disabled' : ''} onclick="handleRedeem('${reward.id}', '${reward.title}', ${reward.cost})">兌換</button>`
            }
            </div>
        `;
        els.rewardList.appendChild(card);
    });
}

function renderHistory() {
    const history = Store.getHistory();
    els.historyList.innerHTML = '';

    if (history.length === 0) {
        els.historyList.innerHTML = '<div class="empty-text">還沒有兌換紀錄喔</div>';
        return;
    }

    history.forEach(item => {
        const row = document.createElement('div');
        row.className = 'history-item';
        row.innerHTML = `
            <span class="history-time">${item.date}</span>
            <span class="history-name">${item.item}</span>
            <span class="history-cost">-${item.cost}⭐</span>
        `;
        els.historyList.appendChild(row);
    });
}

// --- Actions ---

window.handleCompleteTask = (id, stars) => {
    // 1. Update State
    Store.updateStars(stars);
    Store.completeTask(id); // Mark as completed for today

    // 2. Visual Feedback (Confetti & Animation)
    triggerConfetti();
    alert(`太棒了！獲得 ${stars} 顆星星！`);

    // 3. Re-render
    updateHeader();
    renderRewards(); // Update availability
    renderTasks();   // Update task button state
};

window.handleRedeem = (id, title, cost) => {
    const profile = Store.getProfile();
    if (profile.stars < cost) return;

    if (!confirm(`確定要花 ${cost} 顆星星兌換「${title}」嗎？`)) return;

    Store.updateStars(-cost);
    Store.addHistoryItem(title, cost);

    alert(`兌換成功！享受你的獎勵吧！`);

    updateHeader();
    renderRewards();
    renderHistory();
};

window.handleDeleteTask = (id) => {
    if (!confirm('確定要刪除這個任務嗎？')) return;
    Store.deleteTask(id);
    renderTasks();
};

window.handleDeleteReward = (id) => {
    if (!confirm('確定要刪除這個獎勵嗎？')) return;
    Store.deleteReward(id);
    renderRewards();
};

// Simple Confetti
function triggerConfetti() {
    if (typeof confetti === 'function') {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
        });
    }
}

// Start
document.addEventListener('DOMContentLoaded', init);
