/**
 * Child Reward Chart - Store Manager
 * Handles all interactions with LocalStorage
 */

const STORAGE_KEYS = {
    PROFILE: 'child_reward_profile',
    TASKS: 'child_reward_tasks',
    REWARDS: 'child_reward_rewards',
    HISTORY: 'child_reward_history',
    ADMIN: 'child_reward_admin' // New Key
};

const DEFAULT_TASKS = [
    { id: 't1', title: '刷牙洗臉', stars: 1, type: 'daily' },
    { id: 't2', title: '整理書包', stars: 2, type: 'daily' },
    { id: 't3', title: '寫完功課', stars: 3, type: 'daily' },
    { id: 't4', title: '幫忙做家事', stars: 5, type: 'weekly' }
];

const DEFAULT_REWARDS = [
    { id: 'r1', title: '看卡通 30 分鐘', cost: 10 },
    { id: 'r2', title: '吃布丁', cost: 15 },
    { id: 'r3', title: '買一個小玩具', cost: 50 }
];

const Store = {
    // --- Admin (PIN) ---
    getAdminPIN() {
        return localStorage.getItem(STORAGE_KEYS.ADMIN);
    },

    saveAdminPIN(pin) {
        localStorage.setItem(STORAGE_KEYS.ADMIN, pin);
    },

    // --- Profile ---
    getProfile() {
        const data = localStorage.getItem(STORAGE_KEYS.PROFILE);
        return data ? JSON.parse(data) : null;
    },

    saveProfile(name, age) {
        const current = this.getProfile() || { stars: 0 };
        const updated = { ...current, name, age };
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(updated));
        return updated;
    },

    updateStars(amount) {
        const profile = this.getProfile();
        if (!profile) return;
        profile.stars = (profile.stars || 0) + amount;
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
        return profile.stars;
    },

    // --- Tasks ---
    getTasks() {
        const data = localStorage.getItem(STORAGE_KEYS.TASKS);
        if (!data) {
            // Seed defaults if empty
            this.saveTasks(DEFAULT_TASKS);
            return DEFAULT_TASKS;
        }
        return JSON.parse(data);
    },

    saveTasks(tasks) {
        localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
    },

    addTask(task) {
        const tasks = this.getTasks();
        tasks.push({ ...task, id: Date.now().toString() });
        this.saveTasks(tasks);
    },

    updateTask(updatedTask) {
        const tasks = this.getTasks().map(t => t.id === updatedTask.id ? updatedTask : t);
        this.saveTasks(tasks);
    },

    completeTask(id) {
        const tasks = this.getTasks();
        const taskIndex = tasks.findIndex(t => t.id === id);
        if (taskIndex > -1) {
            tasks[taskIndex].lastCompletedAt = Date.now();
            this.saveTasks(tasks);
        }
    },

    isTaskCompleted(task) {
        if (!task.lastCompletedAt) return false;
        
        // Get start of today (00:00:00)
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        
        return task.lastCompletedAt >= startOfToday;
    },

    deleteTask(id) {
        const tasks = this.getTasks().filter(t => t.id !== id);
        this.saveTasks(tasks);
    },

    // --- Rewards ---
    getRewards() {
        const data = localStorage.getItem(STORAGE_KEYS.REWARDS);
        if (!data) {
            this.saveRewards(DEFAULT_REWARDS);
            return DEFAULT_REWARDS;
        }
        return JSON.parse(data);
    },

    saveRewards(rewards) {
        localStorage.setItem(STORAGE_KEYS.REWARDS, JSON.stringify(rewards));
    },

    addReward(reward) {
        const rewards = this.getRewards();
        rewards.push({ ...reward, id: Date.now().toString() });
        this.saveRewards(rewards);
    },

    deleteReward(id) {
        const rewards = this.getRewards().filter(r => r.id !== id);
        this.saveRewards(rewards);
    },

    // --- History ---
    getHistory() {
        const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
        return data ? JSON.parse(data) : [];
    },

    addHistoryItem(itemName, cost) {
        const history = this.getHistory();
        history.unshift({
            id: Date.now().toString(),
            item: itemName,
            cost: cost,
            date: new Date().toLocaleString('zh-TW')
        });
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    },

    // --- Reset for Debugging ---
    nuke() {
        localStorage.clear();
        location.reload();
    }
};
