// --- CONFIG & STATE ---
const state = {
    profile: null,
    history: JSON.parse(localStorage.getItem('neonBondHistory')) || [],
    dailyQuote: null,
    theme: localStorage.getItem('neonBondTheme') || 'dark',
    isAnimating: false
};

// --- DOM ELEMENTS ---
const viewHome = document.getElementById('view-home');
const views = document.querySelectorAll('.tab-view');
// Removed viewGames and navItems as they are no longer in the main layout

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    loadProfile();
    initTheme();
    loadDailyContent();
    initFloatingAnimation();
    setupEventListeners();

    // Initial Nav Indicator position
    setTimeout(() => {
        updateNavIndicator('view-home', true);
    }, 500);
});

function setupEventListeners() {
    // Add smooth scrolling
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}

function loadProfile() {
    const stored = localStorage.getItem('neonBondProfile');
    if (stored) {
        state.profile = JSON.parse(stored);
        // Sync setupData so games and wizard have the data
        setupData = { ...state.profile };
        console.log("Profile loaded:", state.profile);
        switchTab('view-home'); // Dashboard is now a drawer, stay on home but render data
        updateHomeGreeting();
        renderBondDashboard();
    } else {
        console.log("No profile found, starting setup.");
        switchTab('view-home');
    }
}

function updateHomeGreeting() {
    if (state.profile) {
        const titleEl = document.querySelector('.hero-title');
        if (titleEl) {
            titleEl.innerHTML = `Hi <span class="highlight">${state.profile.name1}</span><br>&<br><span class="highlight">${state.profile.name2}</span> ⚡`;
        }
        // Show Analysis, Hide Setup
        const analysisView = document.getElementById('bond-analysis-view');
        const setupView = document.getElementById('setup-wizard-view');
        if (analysisView) analysisView.classList.remove('hidden');
        if (setupView) setupView.classList.add('hidden');
    } else {
        // Show Setup, Hide Analysis
        const analysisView = document.getElementById('bond-analysis-view');
        const setupView = document.getElementById('setup-wizard-view');
        if (analysisView) analysisView.classList.add('hidden');
        if (setupView) setupView.classList.remove('hidden');
    }
}

// Enhanced animation with GSAP if available
function animateElement(el, options = {}) {
    if (window.gsap) {
        gsap.fromTo(el,
            { opacity: 0, y: 20, ...options.from },
            { opacity: 1, y: 0, duration: 0.6, ease: "power2.out", ...options.to }
        );
    } else {
        el.style.animation = 'fadeIn 0.5s ease';
    }
}

// --- NAVIGATION ---
window.switchTab = function (tabId) {
    if (state.isAnimating) return;

    // Protection for views that are now in different places or guarded
    if (tabId === 'view-dashboard') {
        return toggleDrawer(); // Dashboard is the drawer itself
    }

    state.isAnimating = true;

    // Toggle Tab Panes (Main Content)
    views.forEach(el => {
        el.classList.add('hidden');
        el.classList.remove('active');
        if (el.id === tabId) {
            el.classList.remove('hidden');
            el.classList.add('active');
            animateElement(el);
        }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Update Side Drawer Nav Active States
    document.querySelectorAll('.drawer-nav-item').forEach(btn => {
        btn.classList.remove('active');
        // Match by onclick attribute or ID
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(tabId)) {
            btn.classList.add('active');
        }
    });

    // Update Bottom Nav Active States
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(tabId)) {
            btn.classList.add('active');
            updateNavIndicator(tabId);
        }
    });

    // Update Header Horizontal Nav Active States
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('onclick') && link.getAttribute('onclick').includes(tabId)) {
            link.classList.add('active');
        }
    });

    // Special animations for specific views
    if (tabId === 'view-profile') {
        renderProfile();
    }

    if (tabId === 'view-games' && window.gsap) {
        gsap.fromTo("#view-games .game-card",
            { opacity: 0, y: 30, scale: 0.9 },
            { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.05, ease: "back.out(1.2)", delay: 0.2 }
        );
    }

    // Close drawer on navigation if open
    const drawer = document.getElementById('burger-drawer');
    const overlay = document.getElementById('drawer-overlay');
    if (drawer && !drawer.classList.contains('hidden')) {
        toggleDrawer();
    }

    closeGame(); // Ensure games are closed when switching tabs

    setTimeout(() => { state.isAnimating = false; }, 600);
};

window.updateNavIndicator = function (tabId, immediate = false) {
    const nav = document.querySelector('.bottom-nav');
    const indicator = document.querySelector('.nav-indicator');
    if (!nav || !indicator) return;

    const activeBtn = Array.from(document.querySelectorAll('.nav-item')).find(btn =>
        btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(tabId)
    );

    if (activeBtn && window.gsap) {
        const rect = activeBtn.getBoundingClientRect();
        const navRect = nav.getBoundingClientRect();
        const leftPos = rect.left - navRect.left + (rect.width / 2) - (indicator.offsetWidth / 2);

        gsap.to(indicator, {
            left: leftPos,
            duration: immediate ? 0 : 0.6,
            ease: "elastic.out(1, 0.8)"
        });
    }
};

window.navigateTo = function (moduleId) {
    openGame(moduleId);
}

// --- SETUP WIZARD LOGIC ---
let setupData = {
    interests: []
};

window.nextStep = function (stepNum) {
    // Validation
    if (stepNum === 2) {
        const n1 = document.getElementById('setup-name1').value.trim();
        const n2 = document.getElementById('setup-name2').value.trim();
        if (!n1 || !n2) return alert("Please enter both names! 👾");
        setupData.name1 = n1;
        setupData.name2 = n2;
        setupData.type = document.getElementById('setup-bond-type').value;
    }

    // Hide all steps
    document.querySelectorAll('.wizard-step').forEach(el => {
        el.classList.add('hidden');
        el.classList.remove('active');
    });

    // Show next
    const nextEl = document.getElementById(`step-${stepNum}`);
    if (nextEl) {
        nextEl.classList.remove('hidden');
        nextEl.classList.add('active');

        // Pre-fill fields for any step if profile exists or setupData is partially filled
        const data = state.profile || setupData;
        if (data) {
            if (stepNum === 1) {
                document.getElementById('setup-name1').value = data.name1 || '';
                document.getElementById('setup-name2').value = data.name2 || '';
                document.getElementById('setup-nickname').value = data.nickname || '';
                document.getElementById('setup-birthday').value = data.birthday || '';
                document.getElementById('setup-bond-type').value = data.type || 'friend';
            }
            if (stepNum === 2) {
                document.getElementById('setup-date-met').value = data.dateMet || '';
                document.getElementById('setup-met-where').value = data.metWhere || 'destiny';
            }
            if (stepNum === 3) {
                // Pre-select tags
                document.querySelectorAll('#interest-tags .tag').forEach(tagEl => {
                    const tag = tagEl.innerText;
                    if (data.interests && data.interests.includes(tag)) {
                        tagEl.classList.add('selected');
                    } else {
                        tagEl.classList.remove('selected');
                    }
                });
            }
            if (stepNum === 4) {
                document.getElementById('setup-dreams').value = data.dreams || '';
            }
        }

        animateElement(nextEl);
    }
};

window.prevStep = function (stepNum) {
    document.querySelectorAll('.wizard-step').forEach(el => {
        el.classList.add('hidden');
        el.classList.remove('active');
    });
    const prevEl = document.getElementById(`step-${stepNum}`);
    if (prevEl) {
        prevEl.classList.remove('hidden');
        prevEl.classList.add('active');
        animateElement(prevEl);
    }
};

window.toggleTag = function (el) {
    el.classList.toggle('selected');
    const tag = el.innerText;
    if (el.classList.contains('selected')) {
        setupData.interests.push(tag);
    } else {
        setupData.interests = setupData.interests.filter(t => t !== tag);
    }
};

window.finishSetup = function () {
    setupData.dateMet = document.getElementById('setup-date-met').value;
    setupData.metWhere = document.getElementById('setup-met-where').value;
    setupData.dreams = document.getElementById('setup-dreams').value;
    setupData.nickname = document.getElementById('setup-nickname').value;
    setupData.birthday = document.getElementById('setup-birthday').value;

    state.profile = setupData;
    localStorage.setItem('neonBondProfile', JSON.stringify(state.profile));

    // Sync with Admin
    syncProfileToAdmin(true);

    // Transition
    updateHomeGreeting(); // This now also handles view visibility
    renderBondDashboard();

    // Smooth scroll to top of analysis content
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.syncProfileToAdmin = function (isSilent = false) {
    if (!state.profile) return;

    // Log the sync in history so admin sees it
    const summary = `${state.profile.name1} & ${state.profile.name2} updated their Bond Profile (${state.profile.type}). Met at ${state.profile.metWhere}.`;
    saveToHistory('Profile Sync', '100% Verified', summary);

    if (!isSilent) {
        alert("Profile Synced to Admin Records! 🛡️⚡");
    }
};

window.resetProfile = function () {
    if (confirm("Are you sure? This will delete your current bond profile and data! 😱")) {
        localStorage.removeItem('neonBondProfile');
        state.profile = null;
        setupData = { interests: [] };

        // Clear all form fields
        const form = document.getElementById('setup-form');
        if (form) form.reset();

        // Clear tags selection
        document.querySelectorAll('#interest-tags .tag').forEach(tag => tag.classList.remove('selected'));

        // Reset wizard to Step 1
        document.querySelectorAll('.wizard-step').forEach(el => {
            el.classList.add('hidden');
            el.classList.remove('active');
        });
        document.getElementById('step-1').classList.remove('hidden');
        document.getElementById('step-1').classList.add('active');

        switchTab('view-home');
    }
};

window.toggleDrawer = function () {
    const drawer = document.getElementById('burger-drawer');
    const overlay = document.getElementById('drawer-overlay');

    if (drawer && overlay) {
        const isOpen = !drawer.classList.contains('hidden');

        if (!isOpen) {
            // Opening
            drawer.classList.remove('hidden');
            overlay.classList.remove('hidden');

            // Render/Refresh the dashboard data whenever drawer opens
            if (state.profile) {
                renderBondDashboard();
            }

            // GSAP Staggered Entry for Dashboard
            if (window.gsap) {
                gsap.fromTo("#burger-drawer .dashboard-card",
                    { opacity: 0, x: -30, filter: "blur(10px)" },
                    { opacity: 1, x: 0, filter: "blur(0px)", duration: 0.6, stagger: 0.1, ease: "power2.out", delay: 0.2 }
                );
                gsap.fromTo("#burger-drawer .bond-hero",
                    { scale: 0.9, opacity: 0 },
                    { scale: 1, opacity: 1, duration: 0.8, ease: "back.out(1.7)", delay: 0.1 }
                );
                gsap.fromTo("#burger-drawer .game-card",
                    { opacity: 0, y: 20 },
                    { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power1.out", delay: 0.4 }
                );
            }
        } else {
            // Closing
            drawer.classList.add('hidden');
            overlay.classList.add('hidden');
        }
    }
};

window.renderBondDashboard = function () {
    if (!state.profile) {
        console.log('No profile found for dashboard rendering');
        return;
    }

    console.log('Rendering dashboard with profile:', state.profile);

    // Core Elements
    const heroTitle = document.getElementById('bond-hero-title');
    const daysCount = document.getElementById('bond-days-count');

    // Origin Card
    const metDateEl = document.getElementById('dash-met-date');
    const metWhereEl = document.getElementById('dash-met-where');
    const anniversaryMsg = document.getElementById('dash-anniversary-msg');

    // Lover Card
    const nickEl = document.getElementById('dash-nickname');
    const bdayEl = document.getElementById('dash-birthday');
    const bondTypeEl = document.getElementById('dash-bond-type');

    // Others
    const interestGrid = document.getElementById('dash-interests');
    const dreamsEl = document.getElementById('dash-dreams');

    // Guard for missing elements
    if (!heroTitle) {
        console.log('Hero title element not found');
        return;
    }

    // 1. Hero Content
    const name1 = state.profile.name1 || 'Person 1';
    const name2 = state.profile.name2 || 'Person 2';
    heroTitle.innerHTML = `${name1} <span class="heart-split">💖</span> ${name2}`;

    // 2. Relationship Age Calculation
    if (daysCount) {
        if (state.profile.dateMet) {
            const start = new Date(state.profile.dateMet);
            const now = new Date();
            const diff = Math.floor((now - start) / (1000 * 60 * 60 * 24));
            daysCount.innerText = diff > 0 ? diff : 0;

            if (metDateEl) {
                metDateEl.innerText = start.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
            }

            // Next Anniversary logic
            if (anniversaryMsg) {
                const nextAnniversary = new Date(start);
                nextAnniversary.setFullYear(now.getFullYear());
                if (nextAnniversary < now) nextAnniversary.setFullYear(now.getFullYear() + 1);
                const daysToAnni = Math.ceil((nextAnniversary - now) / (1000 * 60 * 60 * 24));
                anniversaryMsg.innerText = `🎂 Next Anniversary in ${daysToAnni} days!`;
            }
        } else {
            daysCount.innerText = '0';
            if (metDateEl) metDateEl.innerText = 'Not set';
            if (anniversaryMsg) anniversaryMsg.innerText = 'Set your meeting date to see the countdown!';
        }
    }

    // 3. Info rendering with null checks
    if (metWhereEl) {
        const metWhereMap = {
            'school': 'School/College 🎓',
            'online': 'Online 🌐',
            'friends': 'Through Friends 🤝',
            'party': 'Party/Event 🎉',
            'work': 'Work 💼',
            'destiny': 'Mystery 🔮'
        };
        metWhereEl.innerText = metWhereMap[state.profile.metWhere] || state.profile.metWhere || 'Mystery Location';
    }

    if (nickEl) {
        nickEl.innerText = state.profile.nickname || 'Not set';
    }

    if (bondTypeEl) {
        const typeMap = {
            'friend': 'Besties 💛',
            'love': 'Love ❤️',
            'crush': 'Crush 💫',
            'rival': 'Friendly Rivals ⚔️'
        };
        bondTypeEl.innerText = typeMap[state.profile.type] || 'Love ❤️';
    }

    if (bdayEl) {
        if (state.profile.birthday) {
            const bday = new Date(state.profile.birthday);
            bdayEl.innerText = bday.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        } else {
            bdayEl.innerText = 'Private';
        }
    }

    if (dreamsEl) {
        if (state.profile.dreams) {
            dreamsEl.innerText = `"${state.profile.dreams}"`;
        } else {
            dreamsEl.innerText = '"Our journey is just beginning."';
        }
    }

    // 4. Interests (Tags)
    if (interestGrid) {
        if (state.profile.interests && state.profile.interests.length > 0) {
            interestGrid.innerHTML = state.profile.interests.map(i => `<span class="tag-mini">${i}</span>`).join('');
        } else {
            interestGrid.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.9rem;">No shared interests selected yet</p>';
        }
    }

    // Animate the hero count
    if (window.gsap && daysCount) {
        const currentValue = parseInt(daysCount.innerText) || 0;
        gsap.from(daysCount, { innerText: 0, duration: 2, snap: { innerText: 1 }, ease: 'power2.out' });
    }

    // Render bond level
    renderBondLevel(state.profile.dateMet);

    console.log('Dashboard rendering complete');
};

window.renderProfile = function () {
    if (!state.profile) return;

    const detailsList = document.getElementById('profile-details-list');
    const originList = document.getElementById('profile-origin-list');
    const interestGrid = document.getElementById('profile-interests');
    const dreamsEl = document.getElementById('profile-dreams');
    const avatarsContainer = document.getElementById('profile-avatars-container');

    const typeMap = {
        'friend': 'Besties 💛',
        'love': 'Love ❤️',
        'crush': 'Crush 💫',
        'rival': 'Friendly Rivals ⚔️'
    };

    const metWhereMap = {
        'school': 'School/College 🎓',
        'online': 'Online 🌐',
        'friends': 'Through Friends 🤝',
        'party': 'Party/Event 🎉',
        'work': 'Work 💼',
        'destiny': 'Mystery 🔮'
    };

    // Render Avatars
    if (avatarsContainer) {
        avatarsContainer.innerHTML = `
            <div class="bond-avatars">
                <div class="avatar">${state.profile.name1 ? state.profile.name1[0] : 'U'}</div>
                <div class="heart-icon">💖</div>
                <div class="avatar">${state.profile.name2 ? state.profile.name2[0] : 'T'}</div>
            </div>
            <h2 id="profile-hero-title" style="margin-top: 15px;">${state.profile.name1} & ${state.profile.name2}</h2>
        `;
    }

    // Render Connections Details
    if (detailsList) {
        detailsList.innerHTML = `
            <div class="info-row">
                <span class="label">Nickname:</span>
                <span class="value">${state.profile.nickname || 'Not set'}</span>
            </div>
            <div class="info-row">
                <span class="label">Bond Type:</span>
                <span class="value">${typeMap[state.profile.type] || 'Love ❤️'}</span>
            </div>
            <div class="info-row">
                <span class="label">Birthday:</span>
                <span class="value">${state.profile.birthday ? new Date(state.profile.birthday).toLocaleDateString() : 'Private'}</span>
            </div>
        `;
    }

    // Render Origin Details
    if (originList) {
        originList.innerHTML = `
            <div class="info-row">
                <span class="label">Met On:</span>
                <span class="value">${state.profile.dateMet ? new Date(state.profile.dateMet).toLocaleDateString() : 'Not set'}</span>
            </div>
            <div class="info-row">
                <span class="label">Met At:</span>
                <span class="value">${metWhereMap[state.profile.metWhere] || 'A Secret Base'}</span>
            </div>
        `;
    }

    // Render Interests
    if (interestGrid) {
        interestGrid.innerHTML = state.profile.interests && state.profile.interests.length > 0
            ? state.profile.interests.map(i => `<span class="tag-mini">${i}</span>`).join('')
            : '<p>No interests shared yet.</p>';
    }

    if (dreamsEl) {
        dreamsEl.innerText = state.profile.dreams ? `"${state.profile.dreams}"` : '"Our journey is just beginning."';
    }

    if (window.gsap) {
        gsap.from("#view-profile .glass-card", {
            opacity: 0,
            y: 20,
            stagger: 0.1,
            duration: 0.5,
            ease: "power2.out"
        });
    }
};

window.showEditProfile = function () {
    if (!state.profile) return;

    // Fill form with profile data
    document.getElementById('setup-name1').value = state.profile.name1 || '';
    document.getElementById('setup-name2').value = state.profile.name2 || '';
    document.getElementById('setup-bond-type').value = state.profile.type || 'love';
    document.getElementById('setup-nickname').value = state.profile.nickname || '';
    document.getElementById('setup-birthday').value = state.profile.birthday || '';
    document.getElementById('setup-date-met').value = state.profile.dateMet || '';
    document.getElementById('setup-met-where').value = state.profile.metWhere || 'school';
    document.getElementById('setup-dreams').value = state.profile.dreams || '';

    // Pre-select tags
    const tags = document.querySelectorAll('#interest-tags .tag');
    tags.forEach(tag => {
        if (state.profile.interests && state.profile.interests.includes(tag.innerText.split(' ')[0])) {
            tag.classList.add('active');
        } else {
            tag.classList.remove('active');
        }
    });

    // Reset wizard to Step 1 and show it
    document.querySelectorAll('.wizard-step').forEach(s => s.classList.add('hidden'));
    document.getElementById('step-1').classList.remove('hidden');
    document.getElementById('setup-wizard-view').classList.remove('hidden');
    document.getElementById('bond-analysis-view').classList.add('hidden');

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

function renderBondLevel(dateMet) {
    const levelEl = document.getElementById('bond-level');
    if (!levelEl) {
        console.log('Bond level element not found');
        return;
    }

    if (!dateMet) {
        levelEl.innerText = 'New Nebula 🌌';
        levelEl.style.color = 'var(--neon-blue)';
        return;
    }

    const start = new Date(dateMet);
    const now = new Date();
    const days = Math.floor((now - start) / (1000 * 60 * 60 * 24));

    const levels = [
        { min: 0, label: 'New Nebula 🌌', color: 'var(--neon-blue)' },
        { min: 31, label: 'Solar Spark ⚡', color: 'var(--neon-yellow)' },
        { min: 101, label: 'Steady Pulse 💗', color: 'var(--neon-pink)' },
        { min: 366, label: 'Infinite Orbit 🪐', color: 'var(--neon-purple)' },
        { min: 1096, label: 'Cosmic Legend 💎', color: 'var(--neon-blue)' }
    ];

    // Find the appropriate level (reverse to check from highest to lowest)
    let currentLevel = levels[0]; // Default to first level
    for (let i = levels.length - 1; i >= 0; i--) {
        if (days >= levels[i].min) {
            currentLevel = levels[i];
            break;
        }
    }

    levelEl.innerText = currentLevel.label;
    levelEl.style.color = currentLevel.color;

    console.log(`Bond level set: ${currentLevel.label} (${days} days)`);

    if (window.gsap) {
        gsap.from(levelEl, { scale: 0.5, opacity: 0, duration: 0.8, ease: 'back.out(1.7)' });
    }
}

window.renderPartnerDetails = function () {
    renderBondDashboard();
};

// --- GAME LOGIC ---

// 1. Future Vision
window.generateFuture = function () {
    const module = document.getElementById('future-module');
    const terminal = document.getElementById('future-text');

    terminal.innerHTML = "Scanning temporal lines...<br>analyzing variants...<br><br>";

    setTimeout(() => {
        const profileData = state.profile || setupData;
        const n1 = profileData.name1;
        const n2 = profileData.name2;
        const interest = profileData.interests && profileData.interests[0] ? profileData.interests[0] : 'tech';

        const stories = [
            `Year 2030: ${n1} and ${n2} accidentally invent a teleportation device while trying to fix a toaster.`,
            `Year 2028: The duo starts a ${interest} empire and buys a private island.`,
            `Year 2040: ${n1} becomes President, and ${n2} is the secret advisor behind every decision.`,
            `Year 2035: Living on Mars. ${n1} farms space-potatoes while ${n2} DJs for aliens.`,
            `Year 2029: A viral ${interest} video makes ${n1} and ${n2} world-famous overnight.`,
            `Year 2045: Time travel is real. ${n1} and ${n2} visit 1980 just to watch a concert.`,
            `Year 2032: ${n1} wins a marathon using ${n2}'s "secret" energy drink formula.`,
            `Year 2050: Digital consciousness! ${n1} and ${n2} live inside a supercomputer in Neo-Tokyo.`,
            `Year 2033: They break a World Record for the longest ${interest} session in history.`,
            `Year 2027: A modest cottage by the sea. ${n1} writes books while ${n2} masters the art of gardening.`,
            `Year 2042: Space exploration! ${n1} and ${n2} are the first duo to land on Europa.`,
            `Year 2038: A thriving underwater city. ${n1} is the lead engineer, ${n2} is the mayor.`,
            `Year 2031: ${n1} and ${n2} launch a lunar-based ${interest} academy.`,
            `Year 2055: Galactic legends. Their names are written in the stars near the Orion Nebula.`,
            `Year 2026: A surprise lottery win leads to a non-stop world tour for ${n1} and ${n2}.`
        ];

        const statuses = ["Quantum Soulmates", "Cyber-Rebel Duo", "Binary Stars", "Infinite Resonance", "Temporal Guardians"];
        const objectives = ["Build a moon base", "Master the fourth dimension", "Win the Interstellar Grand Prix", "Upload memories to the cloud", "Save the multiverse"];

        const randomStory = stories[Math.floor(Math.random() * stories.length)];
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        const randomObjective = objectives[Math.floor(Math.random() * objectives.length)];

        terminal.innerHTML = "";
        typeWriter(randomStory, terminal, () => {
            terminal.innerHTML += `<br><br><span class="future-status">> STATUS: ${randomStatus}</span>`;
            terminal.innerHTML += `<br><span class="future-objective">> OBJECTIVE: ${randomObjective}</span>`;
        });
    }, 1500);
};

function typeWriter(text, element, callback) {
    let i = 0;
    element.innerHTML += "> ";
    function type() {
        if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            setTimeout(type, 30);
        } else if (callback) {
            callback();
        }
    }
    type();
}

// 2. Bond Timeline
window.generateTimeline = function () {
    // This would typically read dynamic events
    // For now, generate a visual timeline
    const container = document.getElementById('timeline-content');
    const today = new Date().getFullYear();
    const metYear = setupData.dateMet ? new Date(setupData.dateMet).getFullYear() : today;

    const profileData = state.profile || setupData;
    const events = [
        { year: metYear, title: "The Beginning ✨", desc: `Met at ${profileData.metWhere || 'Mystery'}` },
        { year: today, title: "The Present 🎁", desc: "Building memories..." },
        { year: today + 5, title: "The Goal 🚀", desc: profileData.dreams || "Taking over the world" },
        { year: "∞", title: "Forever Loop 🔄", desc: "Infinite bond" }
    ];

    container.innerHTML = "";
    events.forEach(ev => {
        container.innerHTML += `
            <div class="timeline-item">
                <div class="timeline-date">${ev.year}</div>
                <div class="timeline-content">
                    <strong>${ev.title}</strong><br>
                    <span>${ev.desc}</span>
                </div>
            </div>
        `;
    });
};

// 3. AI Letter
window.generateLetter = function () {
    const el = document.getElementById('ai-letter-content');
    el.innerHTML = "Asking the love bots...";

    setTimeout(() => {
        const profileData = state.profile || setupData;
        const templates = [
            `Dear ${profileData.name2},\n\nEven if I don't say it enough, you are the '${profileData.interests[0] || 'Wifi'}' to my connection. Life is just better with you in the lobby.\n\n- ${profileData.name1}`,
            `To my partner in crime ${profileData.name1},\n\nFrom ${profileData.metWhere || 'the beginning'} to the future, every moment is a leveled-up adventure. Let's keep winning.\n\n- ${profileData.name2}`,
            `Hey Duo,\n\nJust a reminder that your compatibility score is off the charts. Keep being iconic.\n\n- The Universe 🌌`
        ];
        el.innerText = templates[Math.floor(Math.random() * templates.length)];
    }, 1000);
};

// 4. Radar (Visual Update)
// This is handled by CSS mostly, but we can randomize it
function randomizeRadar() {
    document.querySelectorAll('.skill-bar .fill').forEach(bar => {
        const width = Math.floor(Math.random() * 40) + 60; // 60-100%
        bar.style.width = width + "%";
    });
}

// 5. FLAMES Logic
window.calculateHomeFlames = function () {
    const n1 = document.getElementById('home-flames-name1').value.trim();
    const n2 = document.getElementById('home-flames-name2').value.trim();
    if (!n1 || !n2) return alert("Enter both names! 🔥");

    const result = getFlamesResult(n1, n2);
    const output = document.getElementById('home-flames-output');
    const desc = document.getElementById('home-flames-desc');
    const resDiv = document.getElementById('home-flames-result');

    resDiv.classList.remove('hidden');
    output.innerText = result.title;
    desc.innerText = result.desc;

    // Tiny animation
    gsap.from(output, { scale: 0, duration: 0.5, ease: "back.out(1.7)" });
};

function getFlamesResult(name1, name2) {
    let s1 = name1.toLowerCase().replace(/\s/g, '');
    let s2 = name2.toLowerCase().replace(/\s/g, '');

    for (let char of s1) {
        if (s2.includes(char)) {
            s1 = s1.replace(char, '');
            s2 = s2.replace(char, '');
        }
    }

    const count = s1.length + s2.length;
    const flames = [
        { title: "FRIENDS 🤝", desc: "A bond built on trust and laughs." },
        { title: "LOVE ❤️", desc: "Sparkling chemistry and deep connection." },
        { title: "AFFECTION 😙", desc: "A sweet and caring attraction." },
        { title: "MARRIAGE 💍", desc: "Destined to be together forever." },
        { title: "ENEMIES ⚔️", desc: "A fiery rivalry with intense energy!" },
        { title: "SIBLINGS 👫", desc: "A classic brother-sister vibe." }
    ];

    if (count === 0) return flames[0];
    const index = (count - 1) % flames.length;
    return flames[index];
}

// 6. Truth or Dare
window.tod = function (type) {
    const textEl = document.getElementById('tod-text');
    const typeEl = document.getElementById('tod-type');

    const truths = [
        "What's your biggest secret?",
        "Who was your first crush?",
        "What's the most embarrassing thing you've done?",
        "If you could be invisible for a day, what would you do?"
    ];
    const dares = [
        "Do a silly dance for 30 seconds.",
        "Send a random heart emoji to your 5th contact.",
        "Talk like a robot until your next turn.",
        "Try to touch your nose with your tongue."
    ];

    const list = type === 'truth' ? truths : dares;
    const random = list[Math.floor(Math.random() * list.length)];

    typeEl.innerText = type.toUpperCase() + "!";
    typeEl.style.color = type === 'truth' ? "#3a86ff" : "#ff006e";
    textEl.innerText = random;

    gsap.from(textEl, { opacity: 0, y: 10, duration: 0.3 });
};

// --- OVERLAY HELPERS ---
window.openGame = function (moduleId) {
    const overlay = document.getElementById('game-overlay-container');
    const modules = document.querySelectorAll('.game-module');

    modules.forEach(m => m.classList.add('hidden'));
    const target = document.getElementById(moduleId);
    if (target) {
        target.classList.remove('hidden');
        if (moduleId === 'timeline-module') generateTimeline();
        if (moduleId === 'radar-module') randomizeRadar();
        if (moduleId === 'quiz-module') resetQuiz();
    }
    overlay.classList.remove('hidden');

    // Close drawer when game opens
    const drawer = document.getElementById('burger-drawer');
    const drawerOverlay = document.getElementById('drawer-overlay');
    if (drawer && !drawer.classList.contains('hidden')) {
        drawer.classList.add('hidden');
        drawerOverlay.classList.add('hidden');
    }

    initModuleListeners(moduleId);
};

function initModuleListeners(moduleId) {
    if (moduleId === 'spin-module') {
        const btn = document.getElementById('spin-btn');
        btn.onclick = spinWheel;
    }
    if (moduleId === 'flames-module') {
        const btn = document.getElementById('flames-btn');
        btn.onclick = calculateFlamesModule;
    }
    if (moduleId === 'ai-module') {
        const btn = document.getElementById('generate-ai-btn');
        btn.onclick = generateAIOracle;
    }
}

function spinWheel() {
    const wheel = document.getElementById('wheel');
    const resultBox = document.getElementById('spin-result');
    const randomDeg = Math.floor(Math.random() * 360) + 1440; // At least 4 spins

    wheel.style.transform = `rotate(${randomDeg}deg)`;

    setTimeout(() => {
        resultBox.classList.remove('hidden');
        const outcomes = ["Soulmate 💖", "Bestie 🌈", "Crush ✨", "Enemy 💀", "Married 💒", "Stranger 👤"];
        const actualDeg = randomDeg % 360;
        const index = Math.floor(((360 - (actualDeg % 360)) / 60) % 6);
        resultBox.innerText = "Destiny: " + outcomes[index];
        gsap.from(resultBox, { scale: 0, duration: 0.5 });
    }, 4000);
}

function calculateFlamesModule() {
    const n1 = document.getElementById('flames-name1').value.trim();
    const n2 = document.getElementById('flames-name2').value.trim();
    if (!n1 || !n2) return alert("Enter names!");

    const result = getFlamesResult(n1, n2);
    document.getElementById('flames-result').classList.remove('hidden');
    document.getElementById('flames-output').innerText = result.title;
    document.getElementById('flames-desc').innerText = result.desc;
}

function generateAIOracle() {
    const output = document.getElementById('ai-output');
    output.classList.remove('hidden');
    output.innerText = "Analyzing cosmic strings... 🌌";
    setTimeout(() => {
        const predictions = [
            "A surprise journey is coming soon.",
            "Communication will be key this week.",
            "A shared dream will manifest into reality.",
            "Patience will lead to a beautiful breakthrough."
        ];
        output.innerText = predictions[Math.floor(Math.random() * predictions.length)];
    }, 2000);
}

window.closeGame = function () {
    document.getElementById('game-overlay-container').classList.add('hidden');
};

// --- QUIZ LOGIC (Simplified) ---
let quizState = { count: 0, score: 0 };
const questions = [
    { q: "Who matches the vibe best?", options: ["Me", "Them"] },
    { q: "Better taste in music?", options: ["Me", "Them"] },
    { q: "Who would survive a zombie apocalypse?", options: ["Me", "Them"] }
];

function resetQuiz() {
    quizState.count = 0;
    quizState.score = 0;
    document.getElementById('start-screen').classList.remove('hidden');
    document.getElementById('quiz-screen').classList.add('hidden');
    document.getElementById('result-screen').classList.add('hidden');
    document.getElementById('loading-screen').classList.add('hidden');
}

document.getElementById('start-btn').addEventListener('click', () => {
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('quiz-screen').classList.remove('hidden');
    nextQuestion();
});

document.getElementById('restart-btn').addEventListener('click', resetQuiz);

function nextQuestion() {
    if (quizState.count >= questions.length) {
        showQuizResult();
        return;
    }
    const q = questions[quizState.count];
    document.getElementById('question-text').innerText = q.q;
    const opts = document.getElementById('options-container');
    opts.innerHTML = '';
    q.options.forEach(o => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerText = o;
        btn.onclick = () => {
            quizState.score += Math.random() > 0.5 ? 20 : 10;
            quizState.count++;
            nextQuestion();
        };
        opts.appendChild(btn);
    });

    const fill = document.getElementById('progress-fill');
    fill.style.width = ((quizState.count) / questions.length * 100) + "%";
}

function showQuizResult() {
    document.getElementById('quiz-screen').classList.add('hidden');
    document.getElementById('loading-screen').classList.remove('hidden');
    setTimeout(() => {
        document.getElementById('loading-screen').classList.add('hidden');
        document.getElementById('result-screen').classList.remove('hidden');
        const score = Math.min(100, Math.floor(Math.random() * 30) + 70);
        document.getElementById('score-percentage').innerText = score + "%";
        const title = score > 90 ? "Cosmic Bond! 🌌" : "Solid Duo! 💎";
        document.getElementById('result-title').innerText = title;

        // Auto save to history
        saveToHistory("Bond Quiz", score + "%", title);
    }, 1500);
}

function saveToHistory(game, score, summary) {
    const entry = {
        date: new Date().toLocaleDateString(),
        game: game,
        score: score,
        summary: summary,
        names: state.profile ? `${state.profile.name1} & ${state.profile.name2}` : "Duo"
    };
    state.history.unshift(entry);
    localStorage.setItem('neonBondHistory', JSON.stringify(state.history));
    updateHistoryUI();
}

window.clearHistory = function () {
    if (confirm("Clear all saved data? 🗑️")) {
        state.history = [];
        localStorage.removeItem('neonBondHistory');
        updateHistoryUI();
    }
}

function updateHistoryUI() {
    const list = document.getElementById('history-list');
    if (!list) return;

    if (state.history.length === 0) {
        list.innerHTML = '<p class="empty-msg">No saved results yet!</p>';
        return;
    }

    list.innerHTML = state.history.map(item => `
        <div class="glass-card mb-15">
            <div style="display:flex; justify-content:space-between; align-items:center">
                <strong>${item.game}</strong>
                <span class="neon-text">${item.score}</span>
            </div>
            <p style="font-size:0.8rem; margin:5px 0">${item.names}</p>
            <small>${item.summary} • ${item.date}</small>
        </div>
    `).join('');
}


// --- MISC UTILS ---
function initTheme() {
    const saved = localStorage.getItem('neonBondTheme');
    if (saved === 'light') {
        document.body.setAttribute('data-theme', 'light');
        document.getElementById('settings-theme-toggle').checked = true;
    }
}

document.getElementById('theme-btn').addEventListener('click', toggleTheme);
document.getElementById('settings-theme-toggle').addEventListener('change', toggleTheme);

function toggleTheme() {
    const isLight = document.body.getAttribute('data-theme') === 'light';
    if (isLight) {
        document.body.removeAttribute('data-theme');
        localStorage.setItem('neonBondTheme', 'dark');
        document.getElementById('settings-theme-toggle').checked = false;
    } else {
        document.body.setAttribute('data-theme', 'light');
        localStorage.setItem('neonBondTheme', 'light');
        document.getElementById('settings-theme-toggle').checked = true;
    }
}

function loadDailyContent() {
    const quotes = [
        "Your vibe attracts your tribe.",
        "Energy doesn't lie.",
        "Today is a good day to bond.",
        "Two souls, one mission."
    ];
    const q = quotes[Math.floor(Math.random() * quotes.length)];
    const el = document.getElementById('home-daily-quote');
    const el2 = document.getElementById('daily-quote');
    if (el) el.innerText = q;
    if (el2) el2.innerText = q;
    const dateEl = document.getElementById('daily-date');
    if (dateEl) dateEl.innerText = new Date().toDateString();
}

function initFloatingAnimation() {
    const container = document.getElementById('bg-animation');
    const items = ["⚡", "💎", "🔮", "🧬", "🌌"];
    setInterval(() => {
        const el = document.createElement('div');
        el.className = 'floating-item';
        el.innerText = items[Math.floor(Math.random() * items.length)];
        el.style.left = Math.random() * 100 + 'vw';
        container.appendChild(el);
        setTimeout(() => el.remove(), 20000);
    }, 3000);
}

// Lie Detector (Ported)
const lieScanner = document.getElementById('lie-scanner');
let lieTimer;

if (lieScanner) {
    lieScanner.addEventListener('mousedown', startScan);
    lieScanner.addEventListener('mouseup', stopScan);
    lieScanner.addEventListener('touchstart', (e) => { e.preventDefault(); startScan(); });
    lieScanner.addEventListener('touchend', stopScan);
}

function startScan() {
    const status = document.getElementById('lie-status');
    const result = document.getElementById('lie-result');
    result.classList.add('hidden');
    status.innerText = "Scanning bio-rhythms...";
    lieScanner.classList.add('scanning');

    lieTimer = setTimeout(() => {
        lieScanner.classList.remove('scanning');
        status.innerText = "Scan Complete.";
        result.classList.remove('hidden');
        const isTruth = Math.random() > 0.5;
        document.getElementById('lie-output').innerText = isTruth ? "TRUTH ✅" : "LIE ❌";
        document.getElementById('lie-output').style.color = isTruth ? "#00ff00" : "#ff0000";
    }, 3000);
}

function stopScan() {
    clearTimeout(lieTimer);
    lieScanner.classList.remove('scanning');
}

// Initial History Load
updateHistoryUI();
