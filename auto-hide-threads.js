// ==UserScript==
// @name         Auto Hide Low Score Threads and Specified Retailer Threads
// @namespace    http://tampermonkey.net/
// @version      0.3
// @description  Automatically hide threads with a score lower than a specified threshold and threads containing specified retailer names
// @author       You
// @match        https://forums.redflagdeals.com/hot-deals-f*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // Constant for the score threshold
    const SCORE_THRESHOLD = -2;

    // Array of retailer names to remove
    const RETAILERS_TO_REMOVE = ['Real Canadian Superstore'];

    // Function to wait for a specified time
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

    // Function to hide threads with low scores
    function hideLowScoreThreads(threads) {
        threads.forEach(thread => {
            const scoreElement = thread.querySelector('dl.post_voting dd.total_count');

            if (scoreElement) {
                const scoreText = scoreElement.textContent.trim();
                const score = extractScore(scoreText);

                if (score < SCORE_THRESHOLD) {
                    const hideButton = thread.querySelector('button.thread_user_action_hide');
                    if (hideButton) {
                        hideButton.click();
                        console.log(`Hiding thread with score ${score}: ${scoreText}`);
                    }
                }
            }
        });
    }

    // Function to hide threads containing specified retailer names
    function hideSpecifiedRetailerThreads(threads) {
        threads.forEach(thread => {
            const retailerElement = thread.querySelector('h3.topictitle a.topictitle_retailer');
            if (retailerElement) {
                const retailerText = retailerElement.textContent.trim();
                RETAILERS_TO_REMOVE.forEach(retailer => {
                    if (retailerText.includes(retailer)) {
                        const hideButton = thread.querySelector('button.thread_user_action_hide');
                        if (hideButton) {
                            hideButton.click();
                            console.log(`Hiding thread with retailer: ${retailerText}`);
                        }
                    }
                });
            }
        });
    }

    // Function to hide threads containing certain words in the title
    function hideThreadsWithTitleWords(words) {
        const threads = document.querySelectorAll('li.row.topic');

        threads.forEach(thread => {
            const titleElement = thread.querySelector('h3.topictitle a.topic_title_link');
            if (titleElement) {
                const title = titleElement.innerText.toLowerCase();

                const containsWord = words.some(word => title.includes(word.toLowerCase()));

                if (containsWord) {
                    const hideButton = thread.querySelector('button.thread_user_action_hide');
                    if (hideButton) {
                        hideButton.click();
                        console.log(`Hiding thread with title containing keyword: ${title.substring(0, 50)}...`);
                    }
                }
            }
        });
    }

    // Main function to check thread scores and hide low score threads
    async function main() {
        // Wait for the page to fully load
        await wait(2000);

        // Select all threads using the new selector
        const threads = document.querySelectorAll('li.row.topic');

        console.log(`Found ${threads.length} threads to process`);

        // Hide low score threads
        hideLowScoreThreads(threads);

        // Hide threads containing specified retailer names
        hideSpecifiedRetailerThreads(threads);

        // Example usage - hide threads with these words in the title
        const wordsToHide = ['Android', 'PS5', 'Fitbit', 'Flash Drive', 'vacuum', 'speaker', 'bidet', 'airpods', 'drill',
                             'wrench', 'KEYBOARD', 'LAPTOP', 'speakers', 'QC', 'headphones', 'earbuds', 'charger',
                             'quebec only', 'qc only', 'filament', 'gaming mouse', 'gaming monitor', 'lego', 'qhd monitor'];
        hideThreadsWithTitleWords(wordsToHide);

    }

    // Run the main function
    main();

    // Optional: Run again when new content is loaded (if the site uses infinite scroll or pagination via AJAX)
    const observer = new MutationObserver(function(mutations) {
        // Check if new threads were added
        for (const mutation of mutations) {
            if (mutation.addedNodes.length > 0) {
                setTimeout(main, 500);
                break;
            }
        }
    });

    // Start observing the forum content for changes
    const forumContent = document.querySelector('.forumbg .inner') || document.querySelector('.forum_content');
    if (forumContent) {
        observer.observe(forumContent, { childList: true, subtree: true });
    }
})();