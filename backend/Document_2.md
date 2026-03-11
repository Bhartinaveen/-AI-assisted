# Document 2: Approach, AI Prompt Log, and Observations

---

## Section 1: Process / Approach Note

### Tools Used
- **Node.js** — Runtime environment for the scraping script
- **Puppeteer + puppeteer-extra-plugin-stealth** — Headless browser automation to render and interact with Amazon's dynamic pages while bypassing basic bot detection
- **csv-writer** — To serialize structured data into a CSV file
- **React.js + Vite + Tailwind CSS** — Frontend to visualize the dataset in a clean, card-based UI
- **Antigravity AI (Google DeepMind)** — Used as an AI pair-programmer throughout the development process

---

### How I Approached the Task

**Stage 1 — Understanding the Page Structure**  
I first inspected the Amazon Kindle Bestsellers page for Paranormal Romance using browser developer tools. I identified the parent grid container (`#gridItemRoot`) that wraps each book entry, and the inner elements for rank (`.zg-bdg-text`), title, author, ratings, review count, price, and the product URL.

**Stage 2 — Designing the Scraping Workflow**  
I used Puppeteer in headless mode with the `stealth` plugin to launch a real Chromium instance. This avoids most of Amazon's bot-detection mechanisms that block standard HTTP fetch requests. The scraper:
1. Navigates to the Bestseller page and waits for full network idle
2. Runs a `page.evaluate()` block to extract all book card data
3. Iterates over each book URL and navigates to the individual product page
4. Waits for `networkidle2` on each page to ensure dynamic content (like product details) is fully loaded before extracting Description, Publisher, and Publication Date
5. Applies random delays between requests (2–4 seconds) to mimic human browsing behaviour

**Stage 3 — Data Cleaning**  
After extraction, the following transformations were applied:
- Ratings: Extracted the numeric value from strings like `"4.5 out of 5 stars"` using regex
- Review counts: Stripped commas and converted to integers
- URLs: Cleaned to canonical product URLs (e.g., `https://www.amazon.com/…/dp/ASIN`)
- Dates: Parsed and standardized to ISO `YYYY-MM-DD` format using the JavaScript `Date` object
- Missing values: Left blank rather than guessed, matching the spirit of honest data extraction

**Stage 4 — Output**  
The cleaned dataset is written to:
- `dataset.csv` — Compatible with Excel, Google Sheets
- `dataset.json` — For direct consumption by the React frontend

**Stage 5 — Visualization**  
A React.js frontend (powered by Vite and styled with Tailwind CSS) reads the CSV and renders each book as a card showing title, author, rating, reviews, description (with a "Read More" toggle), and links to the Amazon product page.

---

### Issues and Edge Cases Encountered

| Issue | Solution |
|-------|----------|
| Amazon blocks simple HTTP requests | Used Puppeteer with the stealth plugin to render pages in a real browser |
| DOM structure varies across book pages | Added multiple fallback CSS selectors and used `#detailBullets_feature_div` as primary, `#productDetailsTable` as fallback |
| Price and publisher hidden for Kindle Unlimited books | Filed as blank; noted as a systemic Amazon behaviour for subscription-model content |
| Dynamic content (description, details) not present on `DOMContentLoaded` | Switched individual book page navigation to `networkidle2` + extra 1000ms wait |
| Rank badge class names vary | Added fallback selectors and finally a positional index fallback (`#N`) |

---

### How I Would Scale This Workflow

**For another Kindle category page:**
- Simply change the `categoryUrl` constant at the top of `scraper.js` — the entire pipeline is already parameterized. No other code changes needed.

**For many pages at scale:**
- Maintain a manifest of all Kindle category URLs as a JSON/database table
- Implement a **task queue** (e.g., BullMQ or AWS SQS) where each category URL is a task
- Run multiple **Puppeteer workers** in parallel (e.g., via Kubernetes pods), each pulling tasks from the queue
- Persist all results to a **database** (PostgreSQL or MongoDB) instead of per-run CSV files, with de-duplication by Book ASIN
- Integrate **rotating residential proxies** and regular User-Agent rotation to avoid IP bans at high volume
- Schedule scraping jobs using a cron system (e.g., GitHub Actions, AWS Lambda cron) for periodic refresh

---

## Section 2: AI Prompt Log

Below are the key prompts used with AI tools during this project:

**1. Initial Setup**
> *"I need to scrape the Amazon Kindle Bestsellers page for Paranormal Romance using Node.js. Since Amazon blocks simple requests, what is the best tool or library to use?"*

→ AI recommended **Puppeteer** with `puppeteer-extra-plugin-stealth` for bypassing basic bot detection.

---

**2. Core Scraping Structure**
> *"Write a Puppeteer script that goes to this Amazon Bestseller URL, waits for the product grid (`#gridItemRoot`), and extracts Rank, Title, Author, Rating, Number of Reviews, Price, and Product URL into an array of objects."*

→ AI provided the foundational `page.evaluate()` block with CSS selectors for Amazon's layout.

---

**3. Handling Variable DOM and Data Cleaning**
> *"Some fields are returning empty because Amazon's DOM structure varies across books. What are fallback CSS selectors for Title, Author, and Reviews? Also how do I clean ratings from '4.5 out of 5 stars' to just '4.5' and strip commas from review counts?"*

→ AI suggested regex-based cleaners and additional fallback selectors including checking `img alt` text for title.

---

**4. Individual Book Page Extraction**
> *"Now I need the script to visit each book's individual page and extract Description, Publisher, and Publication Date. Can you help me extract from `#detailBullets_feature_div` and `#productDetailsTable`?"*

→ AI provided the loop structure and safe parsing logic for both Amazon product detail formats.

---

**5. CSV Output**
> *"How do I write a structured array of objects to a CSV file in Node.js?"*

→ AI recommended the `csv-writer` npm package and provided the implementation with column headers.

---

**6. Frontend Design**
> *"Build a React component that fetches dataset.csv using PapaParse and displays each book as a styled card with rank, title, author, rating, reviews, description, and an Amazon link. Use Tailwind CSS with a modern dark theme."*

→ AI provided the component scaffold, which was then refined further for aesthetics, the "Read More" toggle, and layout fixes.

---

**7. Debugging Empty Fields**
> *"The description, publisher, and publication date fields are all blank in my CSV even though the scraper visits each book page. Why?"*

→ AI identified that `domcontentloaded` fires before Amazon renders dynamic product detail content. Solution: switch to `networkidle2` with an extra `setTimeout` delay.

---

## Section 3: Observations from the Dataset

**Observation 1 — Author and Series Dominance at the Top**  
Caroline Peckham's *Zodiac Academy* series dominates the top of this subcategory, occupying **5 out of 15 spots** (ranks #6, #8, #10, #11, #12). This highlights the powerful "binge effect" in genre fiction: once readers trust an author and commit to a series, they tend to consume every book in the series. A single breakout series can saturate a category's bestseller list simultaneously.

**Observation 2 — New Releases vs. Established Titles**  
Books like *My Guide Dog is a Wolf Shifter* (#1, 81 reviews) and *Cursed with Benefits* (#4, 344 reviews) ranked extremely high with very few reviews, suggesting they are **recent releases that achieved rapid ranking through launch-day velocity**. In contrast, *The Wolf King* (#3) holds its rank with over 63,000 reviews, reflecting **long-term sustained readership**. This shows that Amazon's bestseller ranking weights recent sales momentum heavily, not just total volume.

**Observation 3 — Kindle Unlimited Suppresses Price and Publisher Visibility**  
Across all 15 books, the Price and Publisher fields were either blank or hidden. This reflects Amazon's strategy of enrolling genre fiction — particularly paranormal romance — into the **Kindle Unlimited subscription programme**, where books are borrowed rather than individually purchased. For the scraper, this means prices and publishers are often rendered behind dynamic UI components that are not present in the initial DOM, making them systematically harder to extract. This is an important edge case to document and handle gracefully.
