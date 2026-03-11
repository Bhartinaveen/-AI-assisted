# Process & Approach Note: KindleWise Project

## 1. Tools & Technologies Used
To build a robust and modern data pipeline, the following tools were selected:
- **Backend Architecture**: Node.js core with `Puppeteer-extra` and the `StealthPlugin` for undetectable browser automation.
- **Data Persistence**: `csv-writer` for structured storage in `CSV` format, ensuring compatibility with the frontend and spreadsheet software.
- **Frontend Framework**: **React.js** (via Vite) for a lightning-fast UI, utilizing **Tailwind CSS** for premium styling and **Lucide React** for high-quality iconography.
- **Development Process**: AI-driven pair programming was used throughout to accelerate debugging, design, and architecture decisions.

## 2. Technical Approach & AI Integration
My approach focused on creating a **seamless sync** between a deeply-nested scraper and a live dashboard.

### AI-Assisted Development
The integration of AI allowed for:
- **Rapid Prototyping**: Generating the complex CSS grid and glassmorphism layouts in the frontend within minutes.
- **Advanced Logic Design**: Designing the bot-bypass headers and cookie management strategies by analyzing Amazon's anti-bot responses in real-time.
- **Real-Time Debugging**: AI was used to identify that the "one-day date lag" was caused by `toISOString()` shifting dates to UTC, and provided the solution to use local date parts instead.

## 3. Issues, Edge Cases & Solutions
- **Challenge: Amazon "Robot Check" / 503 Errors**:
    - *Solution*: Implemented the `x-forwarded-for` header and regional cookie synchronization (`i18n-prefs`). I also shifted from `networkidle2` to `domcontentloaded` to ensure the scraper was less susceptible to "waiting forever" for heavy background trackers.
- **Challenge: Pricing Currency Localization**:
    - *Solution*: By research and iteration, I discovered the specific cookie combination that forces Amazon.com to serve prices in **INR**, satisfying the user's specific location requirements.
- **Challenge: Desynchronized Data**:
    - *Solution*: Developed an auto-copy mechanism in the backend that pushes the latest CSV to the frontend's public directory using absolute pathing, eliminating manual file movements.

## 4. Scalability & Workflow Adaptation
To scale this solution across the Kindle ecosystem, I propose the following enhancements:

### A. Adapting to New Categories
- **Abstraction**: Move the `categoryUrl` and `MAX_BOOKS` variables into a `config.json` file. 
- **Selector Mapping**: Since different categories sometimes have slightly different layouts (e.g., Kindle vs. Physical Books), I would implement a "Selector Map" that chooses the correct extraction path based on a detected "Page Type" attribute.

### B. Scaling to Thousands of Pages
Instead of running a single linear script, the workflow would migrate to:
- **Distributed Queuing**: Using **Redis** and **BullMQ** to manage thousands of URLs, allowing multiple worker instances to scrape in parallel.
- **Proxy Rotation**: Integrating a residential proxy pool (like Bright Data or Oxylabs) to avoid IP-based rate limiting across high-volume requests.
- **Headless Cloud Scaling**: Running the Puppeteer instances in Docker containers on AWS Fargate or Kubernetes to scale resources up or down based on the queue size.
- **Incremental Updates**: Only scraping book pages that have changed since the last run (using breadcrumbs or modified-date checks) to save bandwidth and compute time.
