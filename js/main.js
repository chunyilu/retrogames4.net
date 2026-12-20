// --- Sound Effects using Synth (Tone.js) ---
let soundEnabled = true;
const synth = new Tone.Synth().toDestination();

function toggleSound() {
    soundEnabled = !soundEnabled;
    const icons = [document.getElementById('soundIcon'), document.getElementById('mobileSoundIcon')];
    icons.forEach(icon => {
        if (icon) {
            icon.className = soundEnabled ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
        }
    });
    if (soundEnabled) playRetroSound('click');
}

function playRetroSound(type) {
    if (!soundEnabled) return;
    Tone.start();
    try {
        if (type === 'click') {
            synth.triggerAttackRelease("C5", "16n");
        } else if (type === 'hit') {
            synth.triggerAttackRelease("G4", "16n");
        } else if (type === 'win') {
            synth.triggerAttackRelease("C6", "8n");
        } else if (type === 'over') {
            synth.triggerAttackRelease("C3", "4n");
        }
    } catch (e) {
        // Ignore audio context errors before user interaction
    }
}

// --- Seasonal Event Banner Handling ---
function dismissFestivalBanner() {
    playRetroSound('click');
    const banner = document.getElementById('moonFestivalBanner');
    if (banner) {
        banner.style.display = 'none';
        try {
            sessionStorage.setItem('november_event_banner_dismissed', 'true');
            sessionStorage.setItem('moon_festival_banner_dismissed', 'true');
        } catch (e) {}
    }
}

function checkFestivalBanner() {
    try {
        if (sessionStorage.getItem('november_event_banner_dismissed') === 'true') {
            const banner = document.getElementById('moonFestivalBanner');
            if (banner) banner.style.display = 'none';
        }
    } catch (e) {}
}

// Genre Route Metadata (GamesNostalgia Style — Full 12 Genres)
const GENRE_METADATA = {
    'all': { label: 'ALL RETRO CLASSICS', path: '/games/all', filterId: 'vaultFilter-all' },
    'shooter': { label: 'SHOOTER GAMES', path: '/games/shooter', filterId: 'vaultFilter-shooter' },
    'platformer': { label: 'PLATFORMER & SIDE-SCROLLERS', path: '/games/platformer', filterId: 'vaultFilter-platformer' },
    'strategy': { label: 'STRATEGY & TACTICAL LOGIC', path: '/games/strategy', filterId: 'vaultFilter-strategy' },
    'arcade': { label: 'ARCADE CLASSICS', path: '/games/arcade', filterId: 'vaultFilter-arcade' },
    'brawler': { label: 'BEAT \'EM UP BRAWLERS', path: '/games/brawler', filterId: 'vaultFilter-brawler' },
    'rpg': { label: 'RETRO RPG & MATH QUESTS', path: '/games/rpg', filterId: 'vaultFilter-rpg' },
    'adventure': { label: 'ADVENTURE QUESTS', path: '/games/adventure', filterId: 'vaultFilter-rpg' },
    'action-adventure': { label: 'ACTION-ADVENTURE', path: '/games/action-adventure', filterId: 'vaultFilter-platformer' },
    'puzzle': { label: 'PUZZLER & POLYOMINO', path: '/games/puzzler', filterId: 'vaultFilter-puzzle' },
    'puzzler': { label: 'PUZZLER & POLYOMINO', path: '/games/puzzler', filterId: 'vaultFilter-puzzle' },
    'racing': { label: 'ARCADE RACING & DRIFT', path: '/games/racing', filterId: 'vaultFilter-racing' },
    'sports': { label: 'RETRO SPORTS ARENA', path: '/games/sports', filterId: 'vaultFilter-sports' },
    'simulation': { label: 'SIMULATION & MANAGEMENT', path: '/games/simulation', filterId: 'vaultFilter-simulation' },
    'action': { label: 'ACTION ARCADE', path: '/games/action-adventure', filterId: 'vaultFilter-shooter' },
    'featured': { label: 'NOVEMBER SHOWCASE', path: '/games/featured', filterId: 'vaultFilter-featured' },
    'moon-festival': { label: 'COSMIC EVENT SHOWCASE', path: '/games/featured', filterId: 'vaultFilter-featured' }
};

// --- Responsive Genre Sidebar Menu (Coding2GO Pattern: toggleSidebar, toggleSubMenu, closeAllSubMenus) ---
function closeAllSubMenus() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    Array.from(sidebar.getElementsByClassName('show')).forEach(ul => {
        ul.classList.remove('show');
        const btn = ul.previousElementSibling;
        if (btn) {
            btn.classList.remove('rotate');
            btn.setAttribute('aria-expanded', 'false');
        }
    });
}

function toggleSidebar() {
    playRetroSound('click');
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('toggle-btn');
    if (!sidebar || !toggleBtn) return;

    const isNowClosed = sidebar.classList.toggle('close');
    toggleBtn.classList.toggle('rotate', isNowClosed);
    toggleBtn.setAttribute('aria-expanded', String(!isNowClosed));

    closeAllSubMenus();

    try {
        localStorage.setItem('retrogames4_sidebar_collapsed', isNowClosed ? 'true' : 'false');
    } catch (e) {}

    // Recalculate embedded canvas sizes after the 300ms CSS width transition completes
    setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
    }, 320);
}

function toggleSubMenu(button) {
    if (!button) return;
    playRetroSound('click');

    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('toggle-btn');
    const subMenu = button.nextElementSibling;
    if (!subMenu) return;

    const willOpen = !subMenu.classList.contains('show');
    if (willOpen) {
        closeAllSubMenus();
    }

    subMenu.classList.toggle('show', willOpen);
    button.classList.toggle('rotate', willOpen);
    button.setAttribute('aria-expanded', String(willOpen));

    // If desktop sidebar is collapsed when a dropdown is clicked, expand it automatically
    if (sidebar && sidebar.classList.contains('close') && window.innerWidth >= 768) {
        sidebar.classList.remove('close');
        if (toggleBtn) {
            toggleBtn.classList.remove('rotate');
            toggleBtn.setAttribute('aria-expanded', 'true');
        }
        try {
            localStorage.setItem('retrogames4_sidebar_collapsed', 'false');
        } catch (e) {}
        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
        }, 320);
    }
}

function syncSidebarActiveState(normalizedGenre) {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    const genreKey = normalizedGenre === 'puzzle' ? 'puzzler' : (normalizedGenre === 'moon-festival' ? 'featured' : normalizedGenre);
    const links = sidebar.querySelectorAll('.sidebar-link[data-genre]');
    const dropdownBtns = sidebar.querySelectorAll('.dropdown-btn');

    dropdownBtns.forEach(btn => btn.classList.remove('has-active-child'));

    links.forEach(link => {
        const linkGenre = (link.getAttribute('data-genre') || '').toLowerCase();
        const isMatch = linkGenre === genreKey;
        link.classList.toggle('active', isMatch);
        if (isMatch) {
            link.setAttribute('aria-current', 'page');
            const parentSubMenu = link.closest('.sub-menu');
            if (parentSubMenu && parentSubMenu.previousElementSibling) {
                parentSubMenu.previousElementSibling.classList.add('has-active-child');
            }
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

function updateSidebarGenreCounts() {
    const cards = Array.from(document.querySelectorAll('.game-card'));
    const badges = document.querySelectorAll('#sidebar .genre-count-badge[data-genre-count]');
    badges.forEach(badge => {
        const genre = (badge.getAttribute('data-genre-count') || '').toLowerCase();
        const count = genre === 'all'
            ? cards.length
            : cards.filter(card => card.classList.contains(genre)).length;

        if (count > 0) {
            badge.textContent = String(count);
            badge.classList.remove('is-soon');
        } else {
            badge.textContent = 'SOON';
            badge.classList.add('is-soon');
        }
    });
}

function initGenreSidebar() {
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('toggle-btn');
    if (!sidebar) return;

    updateSidebarGenreCounts();

    // Restore collapsed preference on desktop screens
    try {
        if (window.innerWidth >= 768 && localStorage.getItem('retrogames4_sidebar_collapsed') === 'true') {
            sidebar.classList.add('close');
            if (toggleBtn) {
                toggleBtn.classList.add('rotate');
                toggleBtn.setAttribute('aria-expanded', 'false');
            }
        }
    } catch (e) {}

    // Close open mobile pop-up submenus when tapping outside the sidebar
    document.addEventListener('click', (e) => {
        if (window.innerWidth < 768 && !sidebar.contains(e.target)) {
            closeAllSubMenus();
        }
    });

    // Close open submenus on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllSubMenus();
        }
    });
}

// Vault Filtering function
function filterVault(category, btnElement) {
    playRetroSound('click');
    const normalized = (category || 'all').toLowerCase();
    const meta = GENRE_METADATA[normalized] || {
        label: normalized.toUpperCase(),
        path: `/games/${normalized}`,
        filterId: `vaultFilter-${normalized}`
    };

    const buttons = document.querySelectorAll('.vault-filter-btn');
    buttons.forEach(btn => {
        btn.classList.remove('bg-neon-pink', 'text-white', 'bg-neon-yellow', 'text-black', 'border-neon-yellow', 'bg-gradient-to-r', 'from-yellow-400', 'to-amber-500');
        btn.classList.add('bg-neon-card', 'text-gray-300', 'border-gray-700');
    });

    const activeBtn = btnElement || document.getElementById(meta.filterId) || (typeof window !== 'undefined' && window.event?.currentTarget ? window.event.currentTarget : null);
    if (activeBtn && activeBtn.classList && activeBtn.classList.contains('vault-filter-btn')) {
        activeBtn.classList.remove('bg-neon-card', 'text-gray-300', 'border-gray-700');
        if (normalized === 'moon-festival' || normalized === 'featured') {
            activeBtn.classList.add('bg-gradient-to-r', 'from-yellow-400', 'to-amber-500', 'text-black', 'font-bold');
        } else {
            activeBtn.classList.add('bg-neon-pink', 'text-white', 'font-bold');
        }
    }

    const labelEl = document.getElementById('activeGenreLabel');
    const pathEl = document.getElementById('activeGenrePath');
    if (labelEl) labelEl.textContent = meta.label;
    if (pathEl) pathEl.textContent = `(${meta.path})`;

    const cards = document.querySelectorAll('.game-card');
    let visibleCount = 0;
    cards.forEach(card => {
        if (normalized === 'all' || card.classList.contains(normalized)) {
            card.style.display = 'block';
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });

    // Show/hide Coming Soon empty state when a genre has no playable titles yet
    const emptyState = document.getElementById('emptyGenreState');
    const emptyTitle = document.getElementById('emptyGenreTitle');
    const emptyDesc = document.getElementById('emptyGenreDesc');
    if (emptyState) {
        if (visibleCount === 0) {
            if (emptyTitle) emptyTitle.textContent = `${meta.label} — COMING SOON`;
            if (emptyDesc) emptyDesc.textContent = `New retro cabinets for ${meta.label.toLowerCase()} (${meta.path}) are currently in development! Meanwhile, explore all playable classics in the vault.`;
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
        }
    }

    syncSidebarActiveState(normalized);
}

function selectGenreCategory(genre, evt) {
    if (evt && typeof evt.preventDefault === 'function') {
        evt.preventDefault();
    }
    const meta = GENRE_METADATA[genre] || GENRE_METADATA['all'];
    const targetBtn = document.getElementById(meta.filterId);
    filterVault(genre, targetBtn);

    // Close mobile floating submenu tray after picking a genre
    if (window.innerWidth < 768) {
        closeAllSubMenus();
    }

    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
    }
}

// Launch demo function
function launchDemo(title) {
    if (title === 'Neon Defender' || title === 'Galaxian') {
        alert(`[${title}] is coming soon!`);
        return;
    }
    playRetroSound('click');
    if (title === 'Raiden' || title === 'raiden' || title === 'Raiden: Cosmic Air-Raid') {
        // Open Raiden vertical shooter game
        window.location.href = 'games/raiden/index.html';
    } else if (title === 'Cyber Maze' || title === 'cyber-maze' || title === 'CyberMaze') {
        // Open Cyber Maze game
        window.location.href = 'games/cyber-maze/index.html';
    } else if (title === 'Moon Festival' || title === 'Jade Rabbit' || title === 'Moon Festival: Jade Rabbit') {
        // Open Moon Festival game
        window.location.href = 'games/moon-festival/index.html';
    } else if (title === 'Block Stacker' || title === 'BlockStacker' || title === 'block-stacker') {
        // Open Block Stacker game
        window.location.href = 'games/block-stacker/index.html';
    } else if (title === 'Streets of Neon' || title === 'streets-of-neon' || title === 'StreetsOfNeon') {
        // Open Streets of Neon 2.5D beat 'em up game
        window.location.href = 'games/streets-of-neon/index.html';
    } else if (title === 'LCM Hero Adventure' || title === 'LCM Hero' || title === 'lcm-hero') {
        // Open LCM Hero Adventure math JRPG game
        window.location.href = 'games/lcm-hero/index.html';
    } else if (title === 'K-Pop Demon Hunters' || title === 'HUNTRIX: K-Pop Demon Hunters' || title === 'HUNTRIX' || title === 'kpop-demon-hunters' || title === 'KPopDemonHunters') {
        // Open HUNTRIX: K-Pop Demon Hunters 16-bit beat 'em up game
        window.location.href = 'games/kpop-demon-hunters/index.html';
    } else if (title === 'Avengers: Doomsday' || title === 'Avengers Doomsday' || title === 'avengers-doomsday' || title === 'AvengersDoomsday') {
        // Open Avengers: Doomsday 16-bit multiverse beat 'em up game
        window.location.href = 'games/avengers-doomsday/index.html';
    } else {
        alert(`Loading demo instance for [${title}] on retrogames4.net!`);
    }
}

// --- In-Cabinet Game Switcher UI Helper ---
function updateCabinetSwitcherUI(mode) {
    const breakoutBtn = document.getElementById('cabinetBreakoutBtn');
    const cyberMazeBtn = document.getElementById('cabinetCyberMazeBtn');
    if (breakoutBtn && cyberMazeBtn) {
        if (mode === 'cyber-maze') {
            cyberMazeBtn.className = 'font-arcade text-[9px] sm:text-[10px] px-3 py-1.5 rounded bg-neon-pink text-white font-bold transition-all';
            breakoutBtn.className = 'font-arcade text-[9px] sm:text-[10px] px-3 py-1.5 rounded text-gray-300 hover:text-neon-cyan transition-all';
        } else {
            breakoutBtn.className = 'font-arcade text-[9px] sm:text-[10px] px-3 py-1.5 rounded bg-neon-cyan text-neon-dark font-bold transition-all';
            cyberMazeBtn.className = 'font-arcade text-[9px] sm:text-[10px] px-3 py-1.5 rounded text-gray-300 hover:text-neon-cyan transition-all';
        }
    }
}

function switchArcadeCabinet(mode) {
    if (mode === 'cyber-maze') {
        startCyberMazeGame();
    } else {
        playRetroSound('click');
        updateCabinetSwitcherUI('breakout');
        if (typeof window._cleanupCyberMaze === 'function') {
            window._cleanupCyberMaze();
        }
        if (typeof window.startGame === 'function') {
            window.startGame();
        }
    }
}

// --- Cyber Maze In-Arcade Game ---
function startCyberMazeGame() {
    playRetroSound('click');
    updateCabinetSwitcherUI('cyber-maze');

    if (typeof window._cleanupCyberMaze === 'function') {
        window._cleanupCyberMaze();
    }

    const arcadeSection = document.getElementById('arcade');
    if (arcadeSection) {
        arcadeSection.scrollIntoView({ behavior: 'smooth' });
    }

    // Pause Breakout game and use its overlay
    if (typeof endGame === 'function') {
        endGame(false); // This stops Breakout loop and shows the overlay
    }

    // Get elements from the existing overlay
    const canvas = document.getElementById('arcadeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('gameOverlay');
    const scoreEl = document.getElementById('gameScore');

    // Store original overlay content for restoration
    const originalOverlayHtml = overlay ? overlay.innerHTML : '';

    // Cyber Maze game state
    const maze = [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0],
        [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0],
        [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0],
        [0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0],
        [0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0],
        [0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
        [0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0],
        [0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0],
        [0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
        [0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ];
    // Set goal
    maze[13][13] = 2;

    let tileSize = 20;
    let offsetX = 0;
    let offsetY = 0;
    let player = { x: 1, y: 1 };
    let gameActive = false;
    let animationFrameId;
    const keys = {};
    let lastMoveTime = 0;
    const moveCooldown = 130; // ms between continuous steps

    // Set canvas size and calculate tile size with centering
    function resizeCanvas() {
        const container = canvas.parentElement;
        if (!container) return;
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        tileSize = Math.floor(Math.min((canvas.width - 20) / maze[0].length, (canvas.height - 20) / maze.length));
        offsetX = Math.floor((canvas.width - maze[0].length * tileSize) / 2);
        offsetY = Math.floor((canvas.height - maze.length * tileSize) / 2);
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // Draw the maze
    function drawMaze() {
        for (let row = 0; row < maze.length; row++) {
            for (let col = 0; col < maze[row].length; col++) {
                const x = offsetX + col * tileSize;
                const y = offsetY + row * tileSize;

                if (maze[row][col] === 0) {
                    // Wall
                    ctx.fillStyle = '#121225';
                    ctx.fillRect(x, y, tileSize, tileSize);
                    ctx.strokeStyle = '#2a2a4a';
                    ctx.strokeRect(x, y, tileSize, tileSize);
                } else if (maze[row][col] === 2) {
                    // Goal
                    ctx.fillStyle = '#00ff00';
                    ctx.shadowColor = '#00ff00';
                    ctx.shadowBlur = 10;
                    ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
                    ctx.shadowBlur = 0;
                } else {
                    // Path
                    ctx.fillStyle = '#0a0a12';
                    ctx.fillRect(x, y, tileSize, tileSize);
                }
            }
        }
    }

    // Draw the player
    function drawPlayer() {
        const x = offsetX + player.x * tileSize;
        const y = offsetY + player.y * tileSize;
        ctx.fillStyle = '#ff007f';
        ctx.shadowColor = '#ff007f';
        ctx.shadowBlur = 12;
        ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
        ctx.shadowBlur = 0;
    }

    // Move player
    function movePlayer(dx, dy) {
        if (!gameActive) return;
        const newX = player.x + dx;
        const newY = player.y + dy;

        if (newX >= 0 && newX < maze[0].length && newY >= 0 && newY < maze.length) {
            if (maze[newY][newX] !== 0) {
                player.x = newX;
                player.y = newY;
                playRetroSound('click');

                // Check if reached goal
                if (player.x === 13 && player.y === 13) {
                    gameOver(true);
                }
            }
        }
    }

    // Handle keyboard input
    const handleKeyDown = (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
            e.preventDefault();
        }
        keys[e.key] = true;

        if (gameActive) {
            const now = Date.now();
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                movePlayer(0, -1);
                lastMoveTime = now;
            } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
                movePlayer(0, 1);
                lastMoveTime = now;
            } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
                movePlayer(-1, 0);
                lastMoveTime = now;
            } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
                movePlayer(1, 0);
                lastMoveTime = now;
            }
        }
    };
    const handleKeyUp = (e) => {
        keys[e.key] = false;
    };

    // Touch controls
    const btnLeft = document.getElementById('btnLeft');
    const btnRight = document.getElementById('btnRight');
    const handleTouchLeft = (e) => { e.preventDefault(); movePlayer(-1, 0); };
    const handleTouchRight = (e) => { e.preventDefault(); movePlayer(1, 0); };

    // Update player position continuously when holding keys
    function updatePlayer() {
        if (!gameActive) return;
        const now = Date.now();
        if (now - lastMoveTime < moveCooldown) return;

        let dx = 0;
        let dy = 0;

        if (keys['ArrowUp'] || keys['w'] || keys['W']) {
            dy = -1;
        } else if (keys['ArrowDown'] || keys['s'] || keys['S']) {
            dy = 1;
        } else if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
            dx = -1;
        } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
            dx = 1;
        }

        if (dx !== 0 || dy !== 0) {
            movePlayer(dx, dy);
            lastMoveTime = now;
        }
    }

    // Game loop
    function gameLoop() {
        if (!gameActive) return;

        updatePlayer();

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawMaze();
        drawPlayer();

        animationFrameId = requestAnimationFrame(gameLoop);
    }

    // Start the game
    function startGame() {
        gameActive = true;
        if (overlay) overlay.style.display = 'none';
        resetGame();
        resizeCanvas();
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        if (btnLeft) btnLeft.addEventListener('touchstart', handleTouchLeft);
        if (btnRight) btnRight.addEventListener('touchstart', handleTouchRight);
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        gameLoop();
    }

    // Reset game state
    function resetGame() {
        player.x = 1;
        player.y = 1;
        if (scoreEl) scoreEl.innerText = '0000';
    }

    function cleanupListeners() {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        window.removeEventListener('resize', resizeCanvas);
        if (btnLeft) btnLeft.removeEventListener('touchstart', handleTouchLeft);
        if (btnRight) btnRight.removeEventListener('touchstart', handleTouchRight);
    }

    // Game over
    function gameOver(won) {
        gameActive = false;
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        cleanupListeners();

        const mazeScore = won ? 1000 : 100;
        if (scoreEl) {
            scoreEl.innerText = String(mazeScore).padStart(4, '0');
        }

        if (overlay) {
            overlay.style.display = 'flex';
            overlay.innerHTML = `
                <h3 id="overlayTitle" class="font-arcade text-xl sm:text-2xl ${won ? 'text-neon-cyan' : 'text-neon-pink'}">${won ? 'YOU ESCAPED!' : 'GAME OVER'}</h3>
                <p id="overlaySub" class="text-gray-300 text-sm max-w-md">${won ? `Congratulations! You reached the goal. Score: ${mazeScore}` : `Try again! Score: ${mazeScore}`}</p>
                <div class="flex flex-wrap justify-center gap-3 mt-4">
                    <button id="cyberMazePlayAgainBtn" class="font-arcade text-xs px-5 py-2.5 bg-neon-cyan text-neon-dark font-bold rounded glow-cyan hover:scale-105 transition-transform" aria-label="Play Cyber Maze Again">
                        PLAY AGAIN
                    </button>
                    <button id="cyberMazeBackBreakoutBtn" class="font-arcade text-xs px-5 py-2.5 bg-neon-card text-neon-pink border border-neon-pink font-bold rounded hover:bg-neon-pink/20 transition-all" aria-label="Back to Breakout">
                        PLAY BREAKOUT
                    </button>
                </div>
            `;

            const playAgainBtn = document.getElementById('cyberMazePlayAgainBtn');
            if (playAgainBtn) {
                playAgainBtn.onclick = () => {
                    startCyberMazeGame();
                };
            }

            const breakoutBtn = document.getElementById('cyberMazeBackBreakoutBtn');
            if (breakoutBtn) {
                breakoutBtn.onclick = () => {
                    overlay.innerHTML = originalOverlayHtml;
                    if (typeof window.endGame === 'function') {
                        window.endGame(false);
                    }
                };
            }
        }

        if (won) {
            playRetroSound('win');
        } else {
            playRetroSound('over');
        }

        if (typeof submitGameScore === 'function') {
            submitGameScore('cyber-maze', mazeScore, {
                onSuccess: () => {
                    const notice = document.createElement('div');
                    notice.className = 'text-[9px] font-arcade text-neon-cyan mt-2 animate-pulse';
                    notice.textContent = '✓ Score recorded to Cyber Maze Leaderboard!';
                    const sub = document.getElementById('overlaySub');
                    if (sub) sub.appendChild(notice);
                }
            });
        }
    }

    // Setup Cyber Maze start overlay
    if (overlay) {
        overlay.style.display = 'flex';
        overlay.innerHTML = `
            <h3 id="overlayTitle" class="font-arcade text-xl sm:text-2xl text-neon-cyan">CYBER MAZE</h3>
            <p id="overlaySub" class="text-gray-300 text-sm max-w-md">Use Arrow keys or WASD to navigate the neon labyrinth and reach the green goal!</p>
            <div class="flex flex-wrap justify-center gap-3 mt-4">
                <button id="cyberMazeStartBtn" class="font-arcade text-xs px-6 py-3 bg-neon-cyan text-neon-dark font-bold rounded glow-cyan hover:scale-105 transition-transform" aria-label="Start Cyber Maze">
                    START CYBER MAZE
                </button>
                <button id="cyberMazeCancelBtn" class="font-arcade text-xs px-5 py-2.5 bg-neon-card text-gray-400 border border-gray-700 font-bold rounded hover:text-white transition-all" aria-label="Cancel and back to Breakout">
                    BACK
                </button>
            </div>
        `;

        const startBtnEl = document.getElementById('cyberMazeStartBtn');
        if (startBtnEl) {
            startBtnEl.onclick = startGame;
        }

        const cancelBtnEl = document.getElementById('cyberMazeCancelBtn');
        if (cancelBtnEl) {
            cancelBtnEl.onclick = () => {
                cleanupListeners();
                overlay.innerHTML = originalOverlayHtml;
                if (typeof window.endGame === 'function') {
                    window.endGame(false);
                }
            };
        }
    }

    // Render initial maze preview on canvas behind overlay
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawMaze();
    drawPlayer();
}

// Authentication & Score state
let currentUser = null;
const API_BASE_URL = window.API_BASE_URL || 'https://retrogames-service.onrender.com';
let currentLeaderboardGame = 'breakout';
let userScoresData = [];

// Game Display Names Map
const GAME_NAMES = {
    'breakout': 'Retro Breakout',
    'cyber-maze': 'Cyber Maze',
    'moon-festival': 'Moon Festival',
    'neon-defender': 'Neon Defender',
    'block-stacker': 'Block Stacker',
    'galaxian': 'Galaxian'
};

function getGameDisplayName(gameId) {
    if (!gameId) return 'Arcade Game';
    return GAME_NAMES[gameId] || gameId.replace(/[-_]/g, ' ').toUpperCase();
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// --- POST /scores: Submit a new score for a player and game ---
async function submitGameScore(gameId, score, options = {}) {
    const numScore = Number(score);
    if (isNaN(numScore) || numScore < 0) {
        return { success: false, message: 'Invalid score' };
    }

    if (!currentUser) {
        if (typeof options.onNotLoggedIn === 'function') {
            options.onNotLoggedIn();
        }
        return { success: false, message: 'User not logged in' };
    }

    const userId = currentUser.id || currentUser.userId || currentUser._id;
    const email = currentUser.email || '';

    const payload = {
        user_id: userId,
        userId: userId,
        game_id: gameId,
        gameId: gameId,
        score: numScore,
        email: email
    };

    try {
        const response = await fetch(`${API_BASE_URL}/scores`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to submit score');
        }

        // Cache score in local storage for the user
        if (userId) {
            const cachedKey = `retrogames4_scores_${userId}`;
            let cached = [];
            try {
                cached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
            } catch (e) { cached = []; }
            cached.unshift({
                id: data.id || Date.now(),
                user_id: userId,
                userId: userId,
                game_id: gameId,
                gameId: gameId,
                score: numScore,
                created_at: new Date().toISOString()
            });
            localStorage.setItem(cachedKey, JSON.stringify(cached));
        }

        // Refresh user score list and leaderboard
        loadUserScores();
        loadLeaderboard(currentLeaderboardGame);

        if (typeof options.onSuccess === 'function') {
            options.onSuccess(data);
        }

        return { success: true, data };
    } catch (error) {
        console.warn('Error submitting score to server:', error.message);

        // Fallback: cache score in local storage so user doesn't lose progress offline
        if (userId) {
            const cachedKey = `retrogames4_scores_${userId}`;
            let cached = [];
            try {
                cached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
            } catch (e) { cached = []; }
            cached.unshift({
                id: Date.now(),
                user_id: userId,
                userId: userId,
                game_id: gameId,
                gameId: gameId,
                score: numScore,
                created_at: new Date().toISOString()
            });
            localStorage.setItem(cachedKey, JSON.stringify(cached));
            renderUserScores(cached);
        }

        if (typeof options.onError === 'function') {
            options.onError(error);
        }
        return { success: false, error: error.message };
    }
}

// --- GET /scores/<game_id> or GET /scores/leaderboard/<game_id>: Retrieve top scores ---
async function loadLeaderboard(gameId = currentLeaderboardGame) {
    currentLeaderboardGame = gameId;
    updateLeaderboardTabUI(gameId);

    const listEl = document.getElementById('leaderboardList');
    if (!listEl) return;

    listEl.innerHTML = `
        <div class="p-6 text-center text-neon-cyan font-arcade text-xs">
            <i class="fa-solid fa-spinner fa-spin mr-2"></i> FETCHING SCORES...
        </div>
    `;

    try {
        let response = await fetch(`${API_BASE_URL}/scores/${encodeURIComponent(gameId)}`);
        if (!response.ok) {
            // Fallback to /scores/leaderboard/<game_id>
            response = await fetch(`${API_BASE_URL}/scores/leaderboard/${encodeURIComponent(gameId)}`);
        }

        if (!response.ok) {
            throw new Error(`Server returned status ${response.status}`);
        }

        const data = await response.json();
        let scores = Array.isArray(data) ? data : (data.leaderboard || data.scores || data.topScores || data.data || []);

        // Sort descending by score
        scores.sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));

        renderLeaderboard(scores, gameId);
    } catch (error) {
        console.warn('Leaderboard API fetch error, using fallback high scores:', error.message);
        renderFallbackLeaderboard(gameId);
    }
}

function updateLeaderboardTabUI(activeGameId) {
    const tabs = document.querySelectorAll('.leaderboard-tab-btn');
    tabs.forEach(tab => {
        const tabGameId = tab.id.replace('leaderboardTab-', '');
        if (tabGameId === activeGameId) {
            tab.className = 'leaderboard-tab-btn px-3.5 py-1.5 rounded bg-neon-pink text-white font-bold transition-all';
        } else {
            tab.className = 'leaderboard-tab-btn px-3.5 py-1.5 rounded bg-neon-card text-gray-300 border border-gray-700 hover:border-neon-cyan transition-all';
        }
    });
}

function renderLeaderboard(scores, gameId) {
    const listEl = document.getElementById('leaderboardList');
    if (!listEl) return;

    if (!scores || scores.length === 0) {
        listEl.innerHTML = `
            <div class="p-8 text-center text-gray-400 font-arcade text-xs space-y-2">
                <i class="fa-solid fa-gamepad text-2xl text-gray-600 mb-1 block"></i>
                <div>NO SCORES RECORDED YET FOR ${getGameDisplayName(gameId).toUpperCase()}</div>
                <p class="text-[10px] text-neon-cyan">Be the first player to set a high score!</p>
            </div>
        `;
        return;
    }

    listEl.innerHTML = scores.slice(0, 10).map((item, index) => {
        const rank = index + 1;
        let rankBadge = `${rank}TH`;
        let rankClass = 'text-gray-400';
        if (rank === 1) { rankBadge = '1ST'; rankClass = 'text-neon-yellow'; }
        else if (rank === 2) { rankBadge = '2ND'; rankClass = 'text-gray-300'; }
        else if (rank === 3) { rankBadge = '3RD'; rankClass = 'text-amber-600'; }

        const playerName = item.username || item.player || item.email || (item.user_id ? `PLAYER #${item.user_id}` : (item.userId ? `PLAYER #${item.userId}` : 'RETRO_PLAYER'));
        const scoreVal = (Number(item.score) || 0).toLocaleString();
        const dateStr = item.created_at || item.date || item.timestamp ? new Date(item.created_at || item.date || item.timestamp).toLocaleDateString() : '';

        return `
            <div class="p-4 flex justify-between items-center hover:bg-neon-pink/10 transition-colors">
                <span class="flex items-center gap-3">
                    <span class="font-arcade text-xs ${rankClass} w-8">${rankBadge}</span>
                    <span class="text-white font-bold font-mono tracking-wide">${escapeHtml(playerName)}</span>
                    ${dateStr ? `<span class="hidden sm:inline text-[10px] text-gray-500 font-mono">(${dateStr})</span>` : ''}
                </span>
                <span class="text-neon-pink font-bold font-mono text-base sm:text-lg">${scoreVal}</span>
            </div>
        `;
    }).join('');
}

function renderFallbackLeaderboard(gameId) {
    const listEl = document.getElementById('leaderboardList');
    if (!listEl) return;

    const fallbackData = {
        'breakout': [
            { player: 'CYBER_KING99', score: 999850 },
            { player: 'PIXEL_QUEEN', score: 874200 },
            { player: 'NEON_WAVE', score: 752110 }
        ],
        'cyber-maze': [
            { player: 'MAZE_MASTER', score: 1000 },
            { player: 'NEO_RUNNER', score: 1000 },
            { player: 'BYTE_SURFER', score: 100 }
        ],
        'moon-festival': [
            { player: 'JADE_BUNNY', score: 125400 },
            { player: 'MOON_DEFENDER', score: 98300 },
            { player: 'RABBIT_ONE', score: 65100 }
        ],
        'block-stacker': [
            { player: 'STACK_MASTER', score: 84500 },
            { player: 'POLY_KING', score: 62100 },
            { player: 'TETRO_NINJA', score: 45800 }
        ]
    };

    const scores = fallbackData[gameId] || fallbackData['breakout'];
    renderLeaderboard(scores, gameId);
}

function switchLeaderboardTab(gameId) {
    playRetroSound('click');
    loadLeaderboard(gameId);
}

function refreshCurrentLeaderboard() {
    playRetroSound('click');
    loadLeaderboard(currentLeaderboardGame);
}

// --- GET /users/<user_id>/scores: Retrieve all scores recorded for player ---
async function loadUserScores() {
    if (!currentUser) {
        userScoresData = [];
        renderUserScores([]);
        return;
    }

    const userId = currentUser.id || currentUser.userId || currentUser._id;
    if (!userId) {
        renderUserScores([]);
        return;
    }

    const loadingEl = document.getElementById('userScoresLoading');
    const listEl = document.getElementById('userScoresList');
    const emptyEl = document.getElementById('userScoresEmpty');
    const emailEl = document.getElementById('userScoresEmail');

    if (emailEl) emailEl.textContent = currentUser.email || `Player #${userId}`;
    if (loadingEl) loadingEl.classList.remove('hidden');
    if (listEl) listEl.classList.add('hidden');
    if (emptyEl) emptyEl.classList.add('hidden');

    try {
        const response = await fetch(`${API_BASE_URL}/users/${encodeURIComponent(userId)}/scores`);
        if (!response.ok) {
            throw new Error(`Server returned status ${response.status}`);
        }

        const data = await response.json();
        userScoresData = Array.isArray(data) ? data : (data.scores || data.userScores || data.data || []);

        // Cache user scores locally
        localStorage.setItem(`retrogames4_scores_${userId}`, JSON.stringify(userScoresData));
        renderUserScores(userScoresData);
    } catch (error) {
        console.warn('Error loading user scores from server:', error.message);
        // Load cached scores if available
        const cached = localStorage.getItem(`retrogames4_scores_${userId}`);
        if (cached) {
            try {
                userScoresData = JSON.parse(cached);
            } catch (e) {
                userScoresData = [];
            }
        } else {
            userScoresData = [];
        }
        renderUserScores(userScoresData);
    }
}

function renderUserScores(scores) {
    const loadingEl = document.getElementById('userScoresLoading');
    const listEl = document.getElementById('userScoresList');
    const emptyEl = document.getElementById('userScoresEmpty');
    const totalEl = document.getElementById('userStatsTotalGames');
    const bestEl = document.getElementById('userStatsBestScore');
    const recentEl = document.getElementById('userStatsRecentScore');

    if (loadingEl) loadingEl.classList.add('hidden');

    // Sort by date or id descending
    scores.sort((a, b) => {
        const timeA = new Date(a.created_at || a.date || a.timestamp || 0).getTime();
        const timeB = new Date(b.created_at || b.date || b.timestamp || 0).getTime();
        return (timeB - timeA) || ((b.id || 0) - (a.id || 0));
    });

    const totalCount = scores.length;
    const bestScore = totalCount > 0 ? Math.max(...scores.map(s => Number(s.score) || 0)) : 0;
    const recentScore = totalCount > 0 ? (Number(scores[0]?.score) || 0) : 0;

    if (totalEl) totalEl.textContent = totalCount;
    if (bestEl) bestEl.textContent = bestScore.toLocaleString();
    if (recentEl) recentEl.textContent = recentScore.toLocaleString();

    if (!listEl || !emptyEl) return;

    if (scores.length === 0) {
        emptyEl.classList.remove('hidden');
        listEl.classList.add('hidden');
    } else {
        emptyEl.classList.add('hidden');
        listEl.classList.remove('hidden');

        listEl.innerHTML = scores.map(item => {
            const gameId = item.game_id || item.gameId || item.game || 'breakout';
            const gameName = getGameDisplayName(gameId);
            const scoreVal = (Number(item.score) || 0).toLocaleString();
            const dateStr = item.created_at || item.date || item.timestamp ? new Date(item.created_at || item.date || item.timestamp).toLocaleDateString(undefined, {
                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            }) : 'Recent';

            return `
                <div class="p-3 bg-neon-dark/80 rounded border border-neon-purple/30 flex justify-between items-center hover:border-neon-cyan transition-colors">
                    <div class="space-y-1">
                        <div class="font-arcade text-[10px] text-neon-cyan uppercase">${escapeHtml(gameName)}</div>
                        <div class="text-[10px] text-gray-500 font-mono">${escapeHtml(dateStr)}</div>
                    </div>
                    <div class="text-right">
                        <div class="text-neon-pink font-bold font-mono text-base">${scoreVal}</div>
                        <div class="text-[9px] text-gray-400 font-mono">PTS</div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function openUserScoresModal() {
    playRetroSound('click');
    const modal = document.getElementById('userScoresModal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        loadUserScores();
    }
}

function closeUserScoresModal() {
    const modal = document.getElementById('userScoresModal');
    if (modal) {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
    }
}

function initAuth() {
    // DOM Elements - Desktop
    const authButtons = document.getElementById('authButtons');
    const userInfo = document.getElementById('userInfo');
    const userEmail = document.getElementById('userEmail');
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const myScoresBtn = document.getElementById('myScoresBtn');

    // DOM Elements - Mobile
    const mobileAuthButtons = document.getElementById('mobileAuthButtons');
    const mobileUserInfo = document.getElementById('mobileUserInfo');
    const mobileUserEmail = document.getElementById('mobileUserEmail');
    const mobileLoginBtn = document.getElementById('mobileLoginBtn');
    const mobileRegisterBtn = document.getElementById('mobileRegisterBtn');
    const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
    const mobileMyScoresBtn = document.getElementById('mobileMyScoresBtn');

    // Modals & Forms
    const loginModal = document.getElementById('loginModal');
    const registerModal = document.getElementById('registerModal');
    const userScoresModal = document.getElementById('userScoresModal');
    const closeLoginModal = document.getElementById('closeLoginModal');
    const closeRegisterModal = document.getElementById('closeRegisterModal');
    const closeUserScoresModalBtn = document.getElementById('closeUserScoresModal');
    const closeUserScoresBottomBtn = document.getElementById('closeUserScoresBottomBtn');
    const refreshUserScoresBtn = document.getElementById('refreshUserScoresBtn');

    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginError = document.getElementById('loginError');
    const registerError = document.getElementById('registerError');
    const loginEmail = document.getElementById('loginEmail');
    const loginPassword = document.getElementById('loginPassword');
    const registerEmail = document.getElementById('registerEmail');
    const registerPassword = document.getElementById('registerPassword');

    // Update UI based on auth state
    function updateAuthUI() {
        if (currentUser) {
            // Desktop
            if (authButtons) {
                authButtons.classList.add('hidden');
                authButtons.classList.remove('flex');
            }
            if (userInfo) {
                userInfo.classList.remove('hidden');
                userInfo.classList.add('flex');
            }
            if (userEmail) userEmail.textContent = currentUser.email;

            // Mobile
            if (mobileAuthButtons) {
                mobileAuthButtons.classList.add('hidden');
                mobileAuthButtons.classList.remove('flex');
            }
            if (mobileUserInfo) {
                mobileUserInfo.classList.remove('hidden');
                mobileUserInfo.classList.add('flex');
            }
            if (mobileUserEmail) mobileUserEmail.textContent = currentUser.email;

            // Load player scores after login
            loadUserScores();
        } else {
            // Desktop
            if (authButtons) {
                authButtons.classList.remove('hidden');
                authButtons.classList.add('flex');
            }
            if (userInfo) {
                userInfo.classList.add('hidden');
                userInfo.classList.remove('flex');
            }

            // Mobile
            if (mobileAuthButtons) {
                mobileAuthButtons.classList.remove('hidden');
                mobileAuthButtons.classList.add('flex');
            }
            if (mobileUserInfo) {
                mobileUserInfo.classList.add('hidden');
                mobileUserInfo.classList.remove('flex');
            }

            // Clear scores modal state
            renderUserScores([]);
        }
    }

    // Check if we have a user in localStorage
    const storedUser = localStorage.getItem('retrogames4User');
    if (storedUser) {
        try {
            currentUser = JSON.parse(storedUser);
        } catch (e) {
            currentUser = null;
        }
    }
    // Update auth UI based on current user state
    updateAuthUI();

    function openLogin() {
        if (loginModal) {
            loginModal.classList.remove('hidden');
            loginModal.classList.add('flex');
            if (loginEmail) loginEmail.value = '';
            if (loginPassword) loginPassword.value = '';
            if (loginError) loginError.textContent = '';
            if (loginEmail) loginEmail.focus();
        }
    }

    function openRegister() {
        if (registerModal) {
            registerModal.classList.remove('hidden');
            registerModal.classList.add('flex');
            if (registerEmail) registerEmail.value = '';
            if (registerPassword) registerPassword.value = '';
            if (registerError) registerError.textContent = '';
            if (registerEmail) registerEmail.focus();
        }
    }

    function closeMobileMenuIfOpen() {
        const mobileMenu = document.getElementById('mobileMenu');
        if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
            mobileMenu.classList.add('hidden');
            const mobileMenuIcon = document.getElementById('mobileMenuIcon');
            if (mobileMenuIcon) mobileMenuIcon.className = 'fa-solid fa-bars text-lg';
            const mobileMenuBtn = document.getElementById('mobileMenuBtn');
            if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
        }
    }

    // Show/Hide modals
    if (loginBtn) {
        loginBtn.addEventListener('click', openLogin);
    }
    if (mobileLoginBtn) {
        mobileLoginBtn.addEventListener('click', () => {
            playRetroSound('click');
            closeMobileMenuIfOpen();
            openLogin();
        });
    }

    if (registerBtn) {
        registerBtn.addEventListener('click', openRegister);
    }
    if (mobileRegisterBtn) {
        mobileRegisterBtn.addEventListener('click', () => {
            playRetroSound('click');
            closeMobileMenuIfOpen();
            openRegister();
        });
    }

    if (myScoresBtn) {
        myScoresBtn.addEventListener('click', openUserScoresModal);
    }
    if (mobileMyScoresBtn) {
        mobileMyScoresBtn.addEventListener('click', () => {
            closeMobileMenuIfOpen();
            openUserScoresModal();
        });
    }

    if (closeLoginModal && loginModal) {
        closeLoginModal.addEventListener('click', () => {
            loginModal.classList.remove('flex');
            loginModal.classList.add('hidden');
        });
    }

    if (closeRegisterModal && registerModal) {
        closeRegisterModal.addEventListener('click', () => {
            registerModal.classList.remove('flex');
            registerModal.classList.add('hidden');
        });
    }

    if (closeUserScoresModalBtn && userScoresModal) {
        closeUserScoresModalBtn.addEventListener('click', closeUserScoresModal);
    }

    if (closeUserScoresBottomBtn && userScoresModal) {
        closeUserScoresBottomBtn.addEventListener('click', closeUserScoresModal);
    }

    if (refreshUserScoresBtn) {
        refreshUserScoresBtn.addEventListener('click', () => {
            playRetroSound('click');
            loadUserScores();
        });
    }

    // Close modals when clicking outside
    if (loginModal) {
        loginModal.addEventListener('click', (e) => {
            if (e.target === loginModal) {
                loginModal.classList.remove('flex');
                loginModal.classList.add('hidden');
            }
        });
    }

    if (registerModal) {
        registerModal.addEventListener('click', (e) => {
            if (e.target === registerModal) {
                registerModal.classList.remove('flex');
                registerModal.classList.add('hidden');
            }
        });
    }

    if (userScoresModal) {
        userScoresModal.addEventListener('click', (e) => {
            if (e.target === userScoresModal) {
                closeUserScoresModal();
            }
        });
    }

    // Handle login form submission
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (loginError) loginError.textContent = '';

            const email = loginEmail ? loginEmail.value.trim() : '';
            const password = loginPassword ? loginPassword.value : '';

            if (!email || !password) {
                if (loginError) loginError.textContent = 'Please fill in all fields';
                return;
            }

            try {
                const response = await fetch(`${API_BASE_URL}/login`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || 'Login failed');
                }

                // Login successful
                currentUser = data.user;
                localStorage.setItem('retrogames4User', JSON.stringify(currentUser));
                updateAuthUI();

                // Close modal
                if (loginModal) {
                    loginModal.classList.remove('flex');
                    loginModal.classList.add('hidden');
                }

                alert('Login successful! You can now record and view your game scores.');

            } catch (error) {
                if (loginError) loginError.textContent = error.message;
            }
        });
    }

    // Handle register form submission
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (registerError) registerError.textContent = '';

            const email = registerEmail ? registerEmail.value.trim() : '';
            const password = registerPassword ? registerPassword.value : '';

            if (!email || !password) {
                if (registerError) registerError.textContent = 'Please fill in all fields';
                return;
            }

            if (password.length < 6) {
                if (registerError) registerError.textContent = 'Password must be at least 6 characters';
                return;
            }

            try {
                const response = await fetch(`${API_BASE_URL}/register`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || 'Registration failed');
                }

                // Registration successful
                alert('Registration successful! Please login.');

                // Switch to login modal
                if (registerModal) {
                    registerModal.classList.remove('flex');
                    registerModal.classList.add('hidden');
                }
                if (loginModal) {
                    loginModal.classList.remove('hidden');
                    loginModal.classList.add('flex');
                }
                if (loginEmail) loginEmail.value = email; // Pre-fill email
                if (loginPassword) loginPassword.focus();

            } catch (error) {
                if (registerError) registerError.textContent = error.message;
            }
        });
    }

    function handleLogout() {
        currentUser = null;
        localStorage.removeItem('retrogames4User');
        updateAuthUI();
        closeUserScoresModal();
    }

    // Handle logout
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', () => {
            playRetroSound('click');
            handleLogout();
        });
    }
}

function initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileMenuIcon = document.getElementById('mobileMenuIcon');

    if (!mobileMenuBtn || !mobileMenu) return;

    function toggleMenu(forceOpen) {
        const shouldOpen = forceOpen !== undefined ? forceOpen : mobileMenu.classList.contains('hidden');
        if (shouldOpen) {
            mobileMenu.classList.remove('hidden');
            mobileMenuBtn.setAttribute('aria-expanded', 'true');
            if (mobileMenuIcon) {
                mobileMenuIcon.className = 'fa-solid fa-xmark text-lg';
            }
        } else {
            mobileMenu.classList.add('hidden');
            mobileMenuBtn.setAttribute('aria-expanded', 'false');
            if (mobileMenuIcon) {
                mobileMenuIcon.className = 'fa-solid fa-bars text-lg';
            }
        }
    }

    mobileMenuBtn.addEventListener('click', () => {
        playRetroSound('click');
        toggleMenu();
    });

    // Close menu when clicking any mobile nav link or mobile arcade launch button
    const mobileLinks = mobileMenu.querySelectorAll('.mobile-nav-link, #mobileLaunchArcadeBtn');
    mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
            toggleMenu(false);
        });
    });

    // Automatically close mobile menu if resized to desktop
    window.addEventListener('resize', () => {
        if (window.innerWidth >= 768 && !mobileMenu.classList.contains('hidden')) {
            toggleMenu(false);
        }
    });
}

// Initialize on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        checkFestivalBanner();
        initAuth();
        initMobileMenu();
        initGenreSidebar();
        loadLeaderboard('breakout');
    });
} else {
    checkFestivalBanner();
    initAuth();
    initMobileMenu();
    initGenreSidebar();
    loadLeaderboard('breakout');
}

// Register November Showcase & new playable games display names & fallback leaderboards
GAME_NAMES['raiden'] = 'Raiden';
GAME_NAMES['streets-of-neon'] = 'Streets of Neon';
GAME_NAMES['lcm-hero'] = 'LCM Hero Adventure';
GAME_NAMES['kpop-demon-hunters'] = 'K-Pop Demon Hunters';
GAME_NAMES['avengers-doomsday'] = 'Avengers: Doomsday';

const _origRenderFallbackLeaderboard = renderFallbackLeaderboard;
renderFallbackLeaderboard = function(gameId) {
    if (gameId === 'raiden') {
        renderLeaderboard([
            { player: 'ACE_INTERCEPTOR', score: 248500 },
            { player: 'LEONID_PILOT', score: 192400 },
            { player: 'RAIDEN_ONE', score: 154000 }
        ], 'raiden');
        return;
    }
    if (gameId === 'streets-of-neon') {
        renderLeaderboard([
            { player: 'AXEL_SYNDICATE', score: 42800 },
            { player: 'NEON_BRAWLER', score: 31500 },
            { player: 'ALLEY_STRIKER', score: 22900 }
        ], 'streets-of-neon');
        return;
    }
    if (gameId === 'lcm-hero') {
        renderLeaderboard([
            { player: 'GRAND_ARITHMANCER', score: 1850 },
            { player: 'SIR_EUCLID', score: 1400 },
            { player: 'LADY_HYPATIA', score: 1050 }
        ], 'lcm-hero');
        return;
    }
    if (gameId === 'kpop-demon-hunters') {
        renderLeaderboard([
            { player: 'HUNTRIX_RUMI', score: 14850 },
            { player: 'MIRA_ENCORE', score: 11200 },
            { player: 'ZOEY_SLAYER', score: 8900 }
        ], 'kpop-demon-hunters');
        return;
    }
    if (gameId === 'avengers-doomsday') {
        renderLeaderboard([
            { player: 'GOD_EMPEROR_SLAYER', score: 86400 },
            { player: 'CAPTAIN_SAM_16B', score: 68200 },
            { player: 'TEN_RINGS_MASTER', score: 54900 }
        ], 'avengers-doomsday');
        return;
    }
    _origRenderFallbackLeaderboard(gameId);
};

// Export functions needed by HTML onclick attributes and games
window.toggleSound = toggleSound;
window.playRetroSound = playRetroSound;
window.filterVault = filterVault;
window.selectGenreCategory = selectGenreCategory;
window.toggleSidebar = toggleSidebar;
window.toggleSubMenu = toggleSubMenu;
window.closeAllSubMenus = closeAllSubMenus;
window.launchDemo = launchDemo;
window.startCyberMazeGame = startCyberMazeGame;
window.switchArcadeCabinet = switchArcadeCabinet;
window.updateCabinetSwitcherUI = updateCabinetSwitcherUI;
window.dismissFestivalBanner = dismissFestivalBanner;
window.initMobileMenu = initMobileMenu;
window.submitGameScore = submitGameScore;
window.recordScore = submitGameScore;
window.loadLeaderboard = loadLeaderboard;
window.switchLeaderboardTab = switchLeaderboardTab;
window.refreshCurrentLeaderboard = refreshCurrentLeaderboard;
window.loadUserScores = loadUserScores;
window.openUserScoresModal = openUserScoresModal;
window.closeUserScoresModal = closeUserScoresModal;