// ==UserScript==
// @name         Auto Hide Low Score Threads and Specified Retailer Threads
// @namespace    http://tampermonkey.net/
// @version      0.4
// @description  Automatically hide threads with a score lower than a specified threshold, threads containing specified retailer names, and threads with specified title keywords. All three are configurable via an in-page UI.
// @author       You
// @match        https://forums.redflagdeals.com/hot-deals-f*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // ---------------------------------------------------------------------
    // Default configuration. The score threshold is the current value (-2).
    // ---------------------------------------------------------------------
    const DEFAULT_CONFIG = {
        threshold: -2,
        retailers: ['Real Canadian Superstore'],
        words: ['Android', 'PS5', 'Fitbit', 'Flash Drive', 'vacuum', 'speaker', 'bidet', 'airpods', 'drill',
                'wrench', 'KEYBOARD', 'LAPTOP', 'speakers', 'QC', 'headphones', 'earbuds', 'charger',
                'quebec only', 'qc only', 'filament', 'gaming mouse', 'gaming monitor', 'lego', 'qhd monitor']
    };

    const STORAGE_KEY = 'rfd_thread_hider_config';

    // ---------------------------------------------------------------------
    // Config persistence (localStorage)
    // ---------------------------------------------------------------------
    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function loadConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return clone(DEFAULT_CONFIG);
            const parsed = JSON.parse(raw);
            return {
                threshold: typeof parsed.threshold === 'number' ? parsed.threshold : DEFAULT_CONFIG.threshold,
                retailers: Array.isArray(parsed.retailers) ? parsed.retailers : [...DEFAULT_CONFIG.retailers],
                words: Array.isArray(parsed.words) ? parsed.words : [...DEFAULT_CONFIG.words]
            };
        } catch (e) {
            return clone(DEFAULT_CONFIG);
        }
    }

    function saveConfig(cfg) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
            return true;
        } catch (e) {
            console.error('Thread hider: could not save config:', e);
            return false;
        }
    }

    let config = loadConfig();

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------
    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Function to extract numeric score from text (handles +63, -56, +31, etc.)
    function extractScore(scoreText) {
        if (!scoreText) return 0;
        // Remove any non-numeric characters except minus sign
        const numericStr = scoreText.replace(/[^0-9-]/g, '');
        return parseInt(numericStr, 10) || 0;
    }

    // ---------------------------------------------------------------------
    // Rule engine: applies all three rule types (score, retailer, keyword)
    // to a list of thread rows. Returns how many threads were hidden.
    // ---------------------------------------------------------------------
    function applyRules(threads) {
        let hiddenCount = 0;

        threads.forEach(thread => {
            const reasons = [];

            // 1) Low score threads
            const scoreElement = thread.querySelector('dl.post_voting dd.total_count');
            if (scoreElement) {
                const scoreText = scoreElement.textContent.trim();
                const score = extractScore(scoreText);
                if (score < config.threshold) {
                    reasons.push(`score ${score}`);
                }
            }

            // 2) Threads containing specified retailer names
            const retailerElement = thread.querySelector('h3.topictitle a.topictitle_retailer');
            if (retailerElement) {
                const retailerText = retailerElement.textContent.trim();
                if (config.retailers.some(r => r && retailerText.toLowerCase().includes(r.toLowerCase()))) {
                    reasons.push(`retailer "${retailerText}"`);
                }
            }

            // 3) Threads containing certain words in the title
            const titleElement = thread.querySelector('h3.topictitle a.topic_title_link');
            if (titleElement) {
                const title = titleElement.innerText.toLowerCase();
                const matched = config.words.find(w => w && title.includes(w.toLowerCase()));
                if (matched) {
                    reasons.push(`keyword "${matched}"`);
                }
            }

            if (reasons.length > 0) {
                const hideButton = thread.querySelector('button.thread_user_action_hide');
                if (hideButton) {
                    hideButton.click();
                    hiddenCount++;
                    console.log(`Hiding thread (${reasons.join(', ')})`);
                }
            }
        });

        console.log(`Thread hider: hid ${hiddenCount} thread(s)`);
    }

    // ---------------------------------------------------------------------
    // UI: floating button + modal (inserted under <body>, outside the
    // observed forum container so it doesn't retrigger the observer)
    // ---------------------------------------------------------------------
    function buildUI() {
        if (document.getElementById('rfd-hider-root')) return;

        const root = document.createElement('div');
        root.id = 'rfd-hider-root';

        // --- Floating button ---
        const btn = document.createElement('button');
        btn.id = 'rfd-hider-btn';
        btn.type = 'button';
        btn.textContent = '⚙ Hide Filters';
        btn.title = 'Configure thread hiding rules';
        Object.assign(btn.style, {
            position: 'fixed', right: '16px', bottom: '16px', zIndex: '999999',
            padding: '10px 14px', borderRadius: '8px', border: '1px solid #c00',
            background: '#c00', color: '#fff', fontSize: '13px', fontWeight: '600',
            cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
        });

        // --- Modal ---
        const overlay = document.createElement('div');
        overlay.id = 'rfd-hider-modal';
        Object.assign(overlay.style, {
            position: 'fixed', inset: '0', zIndex: '1000000',
            background: 'rgba(0,0,0,0.5)', display: 'none',
            alignItems: 'center', justifyContent: 'center'
        });

        const panel = document.createElement('div');
        Object.assign(panel.style, {
            width: 'min(640px, 92vw)', maxHeight: '86vh', overflowY: 'auto',
            background: '#fff', color: '#222', borderRadius: '10px',
            padding: '20px', fontFamily: 'Arial, sans-serif', fontSize: '14px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.45)'
        });

        panel.innerHTML = `
            <h2 style="margin:0 0 4px;font-size:18px;">Thread hiding filters</h2>
            <p style="margin:0 0 16px;color:#666;font-size:12px;">One entry per line. Changes are saved locally and applied after reloading the page.</p>

            <label style="display:block;font-weight:600;margin-bottom:4px;">Score threshold</label>
            <p style="margin:0 0 6px;color:#666;font-size:12px;">Hide threads whose score is <em>lower</em> than this number.</p>
            <input id="rfd-threshold" type="number" step="1" style="width:120px;padding:6px;border:1px solid #ccc;border-radius:6px;font-size:14px;margin-bottom:16px;">

            <label style="display:block;font-weight:600;margin-bottom:4px;">Retailers (tags) to hide</label>
            <textarea id="rfd-retailers" rows="6" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #ccc;border-radius:6px;font-size:13px;font-family:monospace;margin-bottom:16px;"></textarea>

            <label style="display:block;font-weight:600;margin-bottom:4px;">Title keywords to hide</label>
            <textarea id="rfd-words" rows="10" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #ccc;border-radius:6px;font-size:13px;font-family:monospace;margin-bottom:16px;"></textarea>

            <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
                <button id="rfd-reset" type="button" style="padding:8px 14px;border-radius:6px;border:1px solid #ccc;background:#f5f5f5;cursor:pointer;">Reset to defaults</button>
                <button id="rfd-cancel" type="button" style="padding:8px 14px;border-radius:6px;border:1px solid #ccc;background:#f5f5f5;cursor:pointer;">Cancel</button>
                <button id="rfd-save" type="button" style="padding:8px 14px;border-radius:6px;border:1px solid #c00;background:#c00;color:#fff;cursor:pointer;font-weight:600;">Save &amp; Reload</button>
            </div>
        `;

        overlay.appendChild(panel);
        root.appendChild(btn);
        root.appendChild(overlay);
        document.body.appendChild(root);

        const thresholdInput = panel.querySelector('#rfd-threshold');
        const retailersInput = panel.querySelector('#rfd-retailers');
        const wordsInput = panel.querySelector('#rfd-words');

        function fillForm(cfg) {
            thresholdInput.value = cfg.threshold;
            retailersInput.value = cfg.retailers.join('\n');
            wordsInput.value = cfg.words.join('\n');
        }

        function parseLines(textarea) {
            return textarea.value
                .split(/\r?\n/)
                .map(s => s.trim())
                .filter(s => s.length > 0);
        }

        function openModal() {
            fillForm(config);
            overlay.style.display = 'flex';
        }

        function closeModal() {
            overlay.style.display = 'none';
        }

        btn.addEventListener('click', openModal);
        panel.querySelector('#rfd-cancel').addEventListener('click', closeModal);
        overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

        panel.querySelector('#rfd-reset').addEventListener('click', () => {
            if (confirm('Reset all filters to their default values?')) {
                fillForm(clone(DEFAULT_CONFIG));
            }
        });

        panel.querySelector('#rfd-save').addEventListener('click', () => {
            const newThreshold = parseInt(thresholdInput.value, 10);
            const newConfig = {
                threshold: Number.isNaN(newThreshold) ? DEFAULT_CONFIG.threshold : newThreshold,
                retailers: parseLines(retailersInput),
                words: parseLines(wordsInput)
            };
            config = newConfig;
            saveConfig(newConfig);
            closeModal();
            location.reload();
        });

        // Close on Escape
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && overlay.style.display === 'flex') closeModal();
        });
    }

    // ---------------------------------------------------------------------
    // Main
    // ---------------------------------------------------------------------
    async function main() {
        // Wait for the page to fully load
        await wait(2000);

        const threads = document.querySelectorAll('li.row.topic');
        console.log(`Found ${threads.length} threads to process`);

        applyRules(threads);
    }

    main();
    buildUI();

    // ---------------------------------------------------------------------
    // Re-run when new threads are appended (infinite scroll / AJAX).
    // Scoped to the forum container and debounced; only reacts when new
    // thread rows appear (so our own UI insertions don't loop it).
    // ---------------------------------------------------------------------
    let debounceTimer = null;

    const observer = new MutationObserver(function (mutations) {
        let hasNewThread = false;
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType === 1 && (node.matches('li.row.topic') || node.querySelector('li.row.topic'))) {
                    hasNewThread = true;
                    break;
                }
            }
            if (hasNewThread) break;
        }
        if (hasNewThread) {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                applyRules(document.querySelectorAll('li.row.topic'));
            }, 500);
        }
    });

    // Start observing the forum content for changes
    const forumContent = document.querySelector('.forumbg .inner') || document.querySelector('.forum_content');
    if (forumContent) {
        observer.observe(forumContent, { childList: true, subtree: true });
    }
})();