const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());
const fs = require('fs');
const path = require('path');
const { createObjectCsvWriter } = require('csv-writer');

const categoryUrl = 'https://www.amazon.com/Best-Sellers-Kindle-Store-Paranormal-Romance/zgbs/digital-text/6190484011';

// We will limit to top 15 books for faster execution and demonstration.
const MAX_BOOKS = 15;

async function scrapeAmazon() {
    console.log('Launching browser...');
    const browser = await puppeteer.launch({
        headless: 'new',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--window-size=1280,900',
            '--disable-blink-features=AutomationControlled',
            '--disable-infobars',
        ],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await page.setExtraHTTPHeaders({
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Referer': 'https://www.google.com/',
        'x-forwarded-for': '4.2.2.2'
    });
    // Remove the 'webdriver' navigator property
    await page.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, 'webdriver', { get: () => false });
    });
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36');
    
    // Force US region but with INR currency (as requested)
    await page.setCookie(
        { name: 'i18n-prefs', value: 'INR', domain: '.amazon.com' },
        { name: 'lc-main', value: 'en_IN', domain: '.amazon.com' },
        { name: 'sp-cdn', value: '"L5Z9:US"', domain: '.amazon.com' }
    );

    let booksData = [];

    try {
        console.log(`Navigating to category URL: ${categoryUrl}`);
        await page.goto(categoryUrl, { waitUntil: 'networkidle2', timeout: 60000 });
        
        console.log('Extracting initial list data...');
        
        booksData = await page.evaluate((maxBooks) => {
            const items = Array.from(document.querySelectorAll('#gridItemRoot'));
            const data = [];
            
            for(let i = 0; i < Math.min(items.length, maxBooks); i++) {
                const item = items[i];
                
                // Rank
                const rankEl = item.querySelector('.zg-bdg-text');
                let rank = rankEl ? rankEl.innerText.trim() : ``;
                if (!rank) {
                    // Fallback for rank, it's often in a span with zg-bdg-text inside a badge
                    const badge = item.querySelector('.zg-badge-text');
                    if (badge) rank = badge.innerText.trim();
                }
                
                // If it STILL doesn't get a rank, construct one from its grid index (though Amazon usually has it)
                if(!rank) {
                   rank = `#${i + 1}`; 
                }
                // Title (often the first link with child div that's clamped)
                let title = '';
                const titleEl = item.querySelector('div[class*="p13n-sc-css-line-clamp-1"], div[class*="p13n-sc-css-line-clamp-2"]');
                if (titleEl) {
                    title = titleEl.innerText.trim();
                } else {
                    // Fallback
                    const firstImage = item.querySelector('img');
                    if(firstImage && firstImage.alt) {
                        title = firstImage.alt.trim();
                    }
                }
                
                // URL
                let url = '';
                const linkEl = item.querySelector('a.a-link-normal');
                if (linkEl) {
                    url = linkEl.href;
                }
                
                // Author
                let author = '';
                const authorEl = item.querySelector('div.a-row.a-size-small'); 
                if (authorEl) {
                    author = authorEl.innerText.trim();
                } else {
                    // Another common structure for author
                    const authorLinks = item.querySelectorAll('a.a-size-small.a-link-child');
                    if (authorLinks.length > 0) author = authorLinks[0].innerText.trim();
                }
                
                // Rating
                let rating = '';
                const ratingEl = item.querySelector('i.a-icon-star-small > span.a-icon-alt');
                if (ratingEl) {
                    rating = ratingEl.innerText.trim(); // "4.5 out of 5 stars"
                }
                
                // Reviews
                let reviews = '';
                const ratingParent = item.querySelector('i.a-icon-star-small');
                if(ratingParent && ratingParent.parentElement) {
                     const sib = ratingParent.parentElement.nextElementSibling;
                     if(sib && sib.innerText) {
                         reviews = sib.innerText.trim();
                     } else {
                         // Sometimes the span isn't direct next sibling
                         const reviewsEl = ratingParent.closest('div.a-row').querySelector('span.a-size-small');
                         if(reviewsEl) reviews = reviewsEl.innerText.trim();
                     }
                }
                // Fallback for reviews using a-size-small icon text
                if(!reviews) {
                    const reviewIcon = item.querySelector('span.a-size-small');
                    if(reviewIcon) reviews = reviewIcon.innerText.trim();
                }
                
                // Price
                let price = '';
                const priceEl = item.querySelector('span.p13n-sc-price, span.a-price span.a-offscreen, [class*="p13n-sc-price"]');
                if (priceEl) {
                    price = priceEl.innerText.trim();
                }
                
                // If price is still empty, look deeper for the price span
                if (!price) {
                    const deepestPriceEl = item.querySelector('span[class*="p13n-sc-price"]');
                    if(deepestPriceEl) price = deepestPriceEl.innerText.trim();
                }

                data.push({
                    rank,
                    title,
                    author,
                    rating,
                    reviews,
                    price,
                    url
                });
            }
            return data;
        }, MAX_BOOKS);

        console.log(`Extracted ${booksData.length} books from the bestseller page.`);

        // Now visit each individual page
        for (let i = 0; i < booksData.length; i++) {
            const book = booksData[i];
            
            // Clean initial data
            if(book.rating) {
                // Keep only numeric part e.g. "4.5 out of 5 stars" -> 4.5
                const match = book.rating.match(/([\d\.]+)/);
                book.rating = match ? match[1] : book.rating;
            }
            if(book.reviews) {
                // Remove commas and keep numeric part
                const match = book.reviews.replace(/,/g, '').match(/(\d+)/);
                book.reviews = match ? match[1] : book.reviews;
            }
            
            if (!book.url) continue;

            // Normalize URL to remove tracking params and make it cleaner
            const cleanUrlMatch = book.url.match(/(https:\/\/www\.amazon\.com\/.*?\/dp\/[A-Z0-9]+)/);
            book.url = cleanUrlMatch ? cleanUrlMatch[1] : book.url;

            console.log(`[${i+1}/${booksData.length}] Visiting: ${book.title || book.url}`);
            
            try {
                // Sleep randomly to avoid bot detection
                await new Promise(res => setTimeout(res, 2000 + Math.random() * 2000));
                
                await page.goto(book.url, { waitUntil: 'domcontentloaded', timeout: 60000, referer: categoryUrl });
                
                // Check for Robot Check or Dog page
                const isBotPage = await page.evaluate(() => {
                    const text = document.body.innerText;
                    return text.includes("Robot Check") || text.includes("automated access") || text.includes("sorry! We experienced a temporary error");
                });

                if (isBotPage) {
                    console.log(`  ⚠ Amazon blocked this page (Robot Check). Skipping details...`);
                    continue;
                }

                // ─── Wait explicitly for the description container to appear ───
                try {
                    await page.waitForSelector('#bookDescription_feature_div, #productDescription', { timeout: 8000 });
                } catch(e) { /* element may not exist on this page */ }

                // ─── Wait for the detail pills (print length, pub date) ───
                try {
                    await page.waitForSelector('.rpi-attribute, #detailBullets_feature_div', { timeout: 5000 });
                } catch(e) {}

                // Extra buffer for JS rendering
                await new Promise(res => setTimeout(res, 1500));

                // ─── Click Read More if it exists ───
                try {
                    const readMoreBtn = await page.$('[data-action="a-expander-toggle"], .a-expander-prompt a, #bookDescription_feature_div .a-declarative');
                    if (readMoreBtn) {
                        await readMoreBtn.click();
                        await new Promise(res => setTimeout(res, 800));
                    }
                } catch(e) {}

                // ─── Extract all data from the page ───
                const pageDetails = await page.evaluate(() => {
                    let desc = '';
                    let publisher = '';
                    let pubDate = '';
                    let printLength = '';
                    let authorUrl = '';

                    // ── Description ──────────────────────────────────────────
                    const descDiv = document.querySelector('#bookDescription_feature_div, #productDescription');
                    if (descDiv) {
                        desc = descDiv.innerText.trim();
                    }

                    // ── Author URL ────────────────────────────────────────────
                    const authorLink = document.querySelector('#bylineInfo .author a, #bylineInfo a.contributorNameID, #bylineInfo a');
                    if (authorLink) authorUrl = 'https://www.amazon.com' + (authorLink.getAttribute('href') || '').split('?')[0];

                    // ── RPI Pill attributes (Print length, Publication date) ──
                    // These are the icon pills visible on the page: "319 pages", "March 5, 2026"
                    const rpiAttrs = document.querySelectorAll('[id^="rpi-attribute-book_details"]');
                    rpiAttrs.forEach(rpi => {
                        const label = rpi.querySelector('.rpi-attribute-label span');
                        const value = rpi.querySelector('.rpi-attribute-value span, .rpi-attribute-value');
                        if (!label || !value) return;
                        const labelText = label.innerText.trim().toLowerCase();
                        const valueText = value.innerText.trim();
                        if (labelText.includes('print length') || labelText.includes('page')) printLength = valueText;
                        if (labelText.includes('publication date') || labelText.includes('publish')) pubDate = valueText;
                        if (labelText.includes('publisher')) publisher = valueText;
                    });

                    // Also try the carousel-style rpi-attribute elements (used on some layouts)
                    if (!printLength || !pubDate) {
                        document.querySelectorAll('.rpi-attribute').forEach(el => {
                            const label = el.querySelector('.rpi-attribute-label');
                            const value = el.querySelector('.rpi-attribute-value');
                            if (!label || !value) return;
                            const lText = label.innerText.trim().toLowerCase();
                            const vText = value.innerText.trim();
                            if (lText.includes('print') || lText.includes('page')) printLength = printLength || vText;
                            if (lText.includes('publication') || lText.includes('publish')) pubDate = pubDate || vText;
                            if (lText.includes('publisher')) publisher = publisher || vText;
                        });
                    }

                    // ── Detail Bullets fallback ────────────────────────────────
                    if (!pubDate || !publisher) {
                        document.querySelectorAll('#detailBullets_feature_div li').forEach(li => {
                            const text = li.innerText.replace(/\u200e/g, '').trim();
                            const lower = text.toLowerCase();
                            if (lower.includes('publisher') && !publisher) {
                                const val = text.split(':').slice(1).join(':').trim();
                                const paren = val.match(/\(([^)]+)\)/);
                                if (paren && !pubDate) pubDate = paren[1].trim();
                                publisher = val.replace(/\(.*?\)/g, '').trim();
                            }
                            if (lower.includes('publication date') && !pubDate) {
                                pubDate = text.split(':').slice(1).join(':').trim();
                            }
                        });
                    }

                    return { desc, publisher, pubDate, printLength, authorUrl };
                });

                // Standardize date (avoid UTC lag by using local parts)
                if (pageDetails.pubDate) {
                    try {
                        const d = new Date(pageDetails.pubDate);
                        if (!isNaN(d.getTime())) {
                            const year = d.getFullYear();
                            const month = String(d.getMonth() + 1).padStart(2, '0');
                            const day = String(d.getDate()).padStart(2, '0');
                            pageDetails.pubDate = `${year}-${month}-${day}`;
                        }
                    } catch(e) {}
                }

                book.description = (pageDetails.desc || '').replace(/\n\s*\n/g, '\n').substring(0, 1000);
                book.publisher = pageDetails.publisher || '';
                book.publicationDate = pageDetails.pubDate || '';
                book.printLength = pageDetails.printLength || '';
                book.authorUrl = pageDetails.authorUrl || '';

                console.log(`  → desc: ${book.description ? book.description.substring(0,50)+'...' : 'MISSING'} | pub: ${book.publisher || 'MISSING'} | date: ${book.publicationDate || 'MISSING'} | pages: ${book.printLength || 'MISSING'}`);

            } catch (err) {
                console.log(`  Failed to process book page: ${err.message}`);
            }
        } // end of for loop
        
        // Write to CSV
        console.log('Writing data to CSV...');
        const csvPath = path.join(__dirname, 'dataset.csv');
        const csvWriter = createObjectCsvWriter({
            path: csvPath,
            header: [
                {id: 'rank', title: 'Rank'},
                {id: 'title', title: 'Title'},
                {id: 'author', title: 'Author'},
                {id: 'authorUrl', title: 'Author URL'},
                {id: 'rating', title: 'Rating'},
                {id: 'reviews', title: 'Number of Reviews'},
                {id: 'price', title: 'Price'},
                {id: 'url', title: 'URL'},
                {id: 'description', title: 'Description'},
                {id: 'publisher', title: 'Publisher'},
                {id: 'publicationDate', title: 'Publication Date'},
                {id: 'printLength', title: 'Print Length (Pages)'},
            ]
        });

        await csvWriter.writeRecords(booksData);
        console.log(`Successfully written to ${csvPath}`);

        // Write to JSON
        const jsonPath = path.join(__dirname, 'dataset.json');
        fs.writeFileSync(jsonPath, JSON.stringify(booksData, null, 2));
        console.log(`Successfully written to ${jsonPath}`);

        // Auto-copy to frontend/public
        const frontendPublicPath = path.join(__dirname, '../frontend/public/dataset.csv');
        try {
            // Ensure target directory exists (though it should in this project)
            const targetDir = path.dirname(frontendPublicPath);
            if (!fs.existsSync(targetDir)) {
                fs.mkdirSync(targetDir, { recursive: true });
            }
            
            fs.copyFileSync(csvPath, frontendPublicPath);
            console.log(`Auto-copied dataset.csv to: ${frontendPublicPath}`);
        } catch(e) {
            console.warn('Could not auto-copy to frontend/public:', e.message);
        }

    } catch(err) {
        console.error("Scraping error:", err);
    } finally {
        await browser.close();
    }
}

scrapeAmazon();
