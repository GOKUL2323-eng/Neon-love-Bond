// Love Game Admin Dashboard
// Password: love2026

const ADMIN_PASSWORD = 'love2026';

document.addEventListener('DOMContentLoaded', () => {
    const loginModal = document.getElementById('loginModal');
    const loginBtn = document.getElementById('loginBtn');
    const adminPassword = document.getElementById('adminPassword');
    const errorMsg = document.getElementById('errorMsg');
    const adminSearch = document.getElementById('adminSearch');
    const logoutBtn = document.getElementById('logoutBtn');

    // State for filtering
    let currentHistory = [];
    let currentProfiles = [];
    let searchTerm = '';

    // Check if already logged in
    const isLoggedIn = sessionStorage.getItem('loveAdminLoggedIn');
    if (isLoggedIn === 'true') {
        loginModal.classList.add('hidden');
        loadDashboard();
    }

    // Login functionality
    loginBtn.addEventListener('click', handleLogin);
    adminPassword.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });

    function handleLogin() {
        const password = adminPassword.value;
        if (password === ADMIN_PASSWORD) {
            sessionStorage.setItem('loveAdminLoggedIn', 'true');
            loginModal.classList.add('hidden');
            loadDashboard();
            errorMsg.style.display = 'none';
        } else {
            errorMsg.style.display = 'block';
            adminPassword.value = '';
        }
    }

    // Logout functionality
    if (logoutBtn) {
        logoutBtn.onclick = () => {
            sessionStorage.removeItem('loveAdminLoggedIn');
            location.reload();
        };
    }

    // Search functionality with debounce
    let searchTimeout;
    if (adminSearch) {
        adminSearch.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchTerm = e.target.value.toLowerCase();
                filterAndRender();
            }, 300);
        });
    }

    function filterAndRender() {
        const filteredHistory = currentHistory.filter(entry =>
            (entry.names && entry.names.toLowerCase().includes(searchTerm)) ||
            (entry.game && entry.game.toLowerCase().includes(searchTerm)) ||
            (entry.summary && entry.summary.toLowerCase().includes(searchTerm))
        );

        const filteredProfiles = currentProfiles.filter(profile =>
            (profile.name1 && profile.name1.toLowerCase().includes(searchTerm)) ||
            (profile.name2 && profile.name2.toLowerCase().includes(searchTerm)) ||
            (profile.nickname && profile.nickname.toLowerCase().includes(searchTerm)) ||
            (profile.type && profile.type.toLowerCase().includes(searchTerm))
        );

        populateHistoryTable(filteredHistory);
        populateProfilesTable(filteredProfiles);
    }

    // Load Dashboard Data
    function loadDashboard() {
        currentHistory = getGameHistory();
        currentProfiles = getUserProfile();

        updateStats(currentHistory, currentProfiles);
        filterAndRender();
    }

    // Get data from localStorage
    function getGameHistory() {
        return JSON.parse(localStorage.getItem('neonBondHistory') || '[]');
    }

    function getUserProfile() {
        const profile = localStorage.getItem('neonBondProfile');
        return profile ? [JSON.parse(profile)] : [];
    }

    // Update Statistics
    function updateStats(history, profiles) {
        document.getElementById('totalProfiles').textContent = profiles.length;
        document.getElementById('totalGames').textContent = history.length;

        // Calculate average score from game history
        const scoresWithPercent = history
            .map(h => h.score)
            .filter(s => s && s.includes('%'))
            .map(s => parseInt(s));

        const avgScore = scoresWithPercent.length > 0
            ? Math.round(scoresWithPercent.reduce((a, b) => a + b, 0) / scoresWithPercent.length)
            : 0;

        document.getElementById('avgScore').textContent = avgScore + '%';
    }

    // Populate History Table
    function populateHistoryTable(history) {
        const tbody = document.getElementById('historyTable');

        if (history.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="no-data">
                        <i class="fas fa-inbox"></i>
                        <p>No game history yet</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = history.map(entry => `
            <tr>
                <td>${entry.date || 'N/A'}</td>
                <td>${entry.names || 'Unknown'}</td>
                <td>${entry.game || 'N/A'}</td>
                <td>${entry.score || 'N/A'}</td>
                <td>${entry.summary || 'N/A'}</td>
            </tr>
        `).join('');
    }

    // Populate Profiles Table
    function populateProfilesTable(profiles) {
        const tbody = document.getElementById('profilesTable');

        if (profiles.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="no-data">
                        <i class="fas fa-inbox"></i>
                        <p>No user profiles yet</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = profiles.map(profile => `
            <tr>
                <td>${profile.name1 || 'N/A'}</td>
                <td>${profile.name2 || 'N/A'}</td>
                <td><span class="badge badge-info">${profile.nickname || 'N/A'}</span></td>
                <td><span class="badge badge-primary">Verified ${profile.type || 'N/A'}</span></td>
                <td>${profile.dateMet || 'N/A'}</td>
                <td>${profile.interests ? profile.interests.join(', ') : 'None'}</td>
            </tr>
        `).join('');
    }

    // Export Game History to Excel
    document.getElementById('exportHistory').addEventListener('click', () => {
        const history = getGameHistory();

        if (history.length === 0) {
            alert('No game history to export!');
            return;
        }

        // Prepare data for Excel
        const excelData = history.map(entry => ({
            'Date': entry.date || '',
            'Names': entry.names || '',
            'Game': entry.game || '',
            'Score/Result': entry.score || '',
            'Summary': entry.summary || ''
        }));

        // Create worksheet
        const ws = XLSX.utils.json_to_sheet(excelData);

        // Set column widths
        ws['!cols'] = [
            { wch: 15 }, // Date
            { wch: 30 }, // Names
            { wch: 20 }, // Game
            { wch: 15 }, // Score
            { wch: 40 }  // Summary
        ];

        // Create workbook
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Game History');

        // Generate filename
        const filename = `NeonBond_GameHistory_${new Date().toISOString().split('T')[0]}.xlsx`;

        // Download
        XLSX.writeFile(wb, filename);
    });

    // Export User Profiles to Excel
    document.getElementById('exportProfiles').addEventListener('click', () => {
        const profiles = getUserProfile();

        if (profiles.length === 0) {
            alert('No user profiles to export!');
            return;
        }

        // Prepare data for Excel
        const excelData = profiles.map(profile => ({
            'Name 1': profile.name1 || '',
            'Name 2': profile.name2 || '',
            'Nickname': profile.nickname || '',
            'Bond Type': profile.type || '',
            'Date Met': profile.dateMet || '',
            'Met Where': profile.metWhere || '',
            'Birthday': profile.birthday || '',
            'Interests': profile.interests ? profile.interests.join(', ') : '',
            'Dreams/Goals': profile.dreams || ''
        }));

        // Create worksheet
        const ws = XLSX.utils.json_to_sheet(excelData);

        // Set column widths
        ws['!cols'] = [
            { wch: 20 }, // Name 1
            { wch: 20 }, // Name 2
            { wch: 15 }, // Nickname
            { wch: 12 }, // Bond Type
            { wch: 15 }, // Date Met
            { wch: 20 }, // Met Where
            { wch: 12 }, // Birthday
            { wch: 30 }, // Interests
            { wch: 40 }  // Dreams
        ];

        // Create workbook
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'User Profiles');

        // Add game history as second sheet
        const history = getGameHistory();
        if (history.length > 0) {
            const historyData = history.map(entry => ({
                'Date': entry.date || '',
                'Names': entry.names || '',
                'Game': entry.game || '',
                'Score': entry.score || '',
                'Summary': entry.summary || ''
            }));
            const historyWs = XLSX.utils.json_to_sheet(historyData);
            historyWs['!cols'] = [
                { wch: 15 }, { wch: 30 }, { wch: 20 }, { wch: 15 }, { wch: 40 }
            ];
            XLSX.utils.book_append_sheet(wb, historyWs, 'Game History');
        }

        // Generate filename
        const filename = `NeonBond_Complete_Data_${new Date().toISOString().split('T')[0]}.xlsx`;

        // Download
        XLSX.writeFile(wb, filename);
    });

    // Clear History
    document.getElementById('clearHistory').addEventListener('click', () => {
        if (confirm('⚠️ Are you sure you want to delete ALL game history? This cannot be undone!')) {
            if (confirm('This will permanently delete all game results. Continue?')) {
                localStorage.removeItem('neonBondHistory');
                loadDashboard();
                alert('Game history has been cleared.');
            }
        }
    });

    // Auto-refresh data every 30 seconds
    setInterval(() => {
        if (sessionStorage.getItem('loveAdminLoggedIn') === 'true') {
            loadDashboard();
        }
    }, 30000);
});
