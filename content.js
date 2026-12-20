// Everything the universe knows. Edit the words here; universe.js does the rest.
const LINKS = { github: "https://github.com/Sanchit-Code22", bis: "https://web-builder-vert-beta.vercel.app",
  buildrush: "https://github.com/Sanchit-Code22/Web-Builder", timetable: "https://github.com/Krishwastaken/Time-Table-Clash-detection-system" };

const PLACES = {
  about: { name: "Sanchit", short: "Sanchit", title: "Hi, I'm Sanchit", html: `
    <p>I'm an AI engineer from India. I like AI that shows its sources, and says so when it doesn't know.</p>
    <p>Each planet here is something I've built. The bright stars around them are notes about how. Ask a question and the closest notes light up.</p>
    <h3>Three planets have lost their signal</h3>
    <p>Each one has a bug to fix. Repair all three and watch the sun.</p>
    <p><a href="${LINKS.github}">See my code on GitHub</a></p>` },
  bis: { name: "BIS Standards Copilot", short: "BIS Copilot", title: "BIS Standards Copilot", tools: "Python, FastAPI, pgvector, PostgreSQL, Next.js", moons: ["FastAPI", "pgvector", "Next.js"], html: `
    <p>An AI assistant that answers questions about Indian product standards and cites where each answer came from. My team built it for Smart India Hackathon 2026.</p>
    <h3>Send it a question</h3>
    <p>This is a replay of the steps it follows.</p>
    <div class="choices" data-demo="rag"><button data-v="geyser">Which standard covers a geyser?</button><button data-v="cricket">Who won the cricket?</button></div>
    <div class="out"></div><p><a href="${LINKS.bis}">Open the live app</a></p>`,
    quest: { q: "A visitor asks about a helmet standard. The search finds no matching document, but the model has a confident answer ready. What should it do?",
      a: [["Show the confident answer", "A factory follows it and fails inspection. Try the other one."], ["Say it found no source", "Right. A made-up rule is worse than no answer.", 1]] } },
  buildrush: { name: "BuildRush", short: "BuildRush", title: "BuildRush", tools: "JavaScript, Supabase, Vercel", moons: ["JavaScript", "Supabase"], html: `
    <p>A website building competition with a 30-minute clock. Pick a template, build in the browser, submit, and get scored on a live leaderboard.</p>
    <h3>Redesign this planet</h3>
    <p>Builders start by choosing a theme. So can you.</p>
    <div class="choices side" data-demo="theme"><button data-v="0" aria-pressed="true">Lava</button><button data-v="1" aria-pressed="false">Ocean</button><button data-v="2" aria-pressed="false">Moss</button><button data-v="3" aria-pressed="false">Candy</button></div>
    <p><a href="${LINKS.buildrush}">See the code</a></p>`,
    quest: { q: "Builders get 30 minutes, but refreshing the page gives them a fresh 30. Where should the start time be kept?",
      a: [["In a JavaScript variable", "Refresh, and it's gone. Try the other one."], ["In storage that survives a refresh", "Right. Now the clock keeps running.", 1]] } },
  timetable: { name: "Timetable Clash Detection", short: "Timetable", title: "Timetable Clash Detection", tools: "C++, JavaScript, SQL", moons: ["C++", "SQL"], html: `
    <p>A university timetable system that finds clashes between classes, teachers and rooms, then suggests fixes with graph colouring. A team project.</p>
    <h3>Cause a clash</h3>
    <p>Both classes are in Room 101. Move Physics and watch the planet.</p>
    <div class="tt"><div class="m">Maths</div><div class="p">Physics</div></div><div class="hours"><span>8:00</span><span>9:00</span><span>10:00</span><span>11:00</span><span>12:00</span></div>
    <input type="range" min="0" max="6" value="4" data-demo="clash" aria-label="Physics start time"><p class="say out" role="status"></p>
    <p><a href="${LINKS.timetable}">See the code</a></p>`,
    quest: { q: "Maths ends at 10:00 and Physics starts at 10:00, but the code says they clash:", code: "a.start <= b.end && b.start <= a.end",
      a: [["Sort the classes by start time", "Nothing changes. The order was never the problem."], ["Change both <= to <", "Right. One class may end exactly when the next begins.", 1]] } },
};

const NOTES = [
  ["about", "Who I am", "Sanchit Gupta is an AI engineer from India who builds AI that shows its sources."],
  ["about", "Get in touch", "Find my code, contact and follow me on GitHub as Sanchit-Code22. Hire, work or collaborate with me there."],
  ["about", "Languages I use", "Programming languages and skills: Python, C++, JavaScript, TypeScript and SQL."],
  ["bis", "No source, no answer", "To stop AI making things up, the assistant checks that the evidence really mentions the subject. If it doesn't, it refuses instead of guessing. This prevents hallucination and wrong answers."],
  ["bis", "Two searches, one ranking", "Hybrid search runs keyword search and vector search together, then merges both lists with reciprocal rank fusion. This retrieval is the R in RAG."],
  ["bis", "Every answer is cited", "Answers carry citations with the source document, its section and a link, so people can check and trust them."],
  ["bis", "Understanding the question", "A query classifier spots greetings, standard numbers and off-topic questions, and expands everyday words: geyser also searches for water heater and IS 2082."],
  ["bis", "Meaning as numbers", "Embeddings turn text into vectors so similar meanings sit close together. It uses an OpenAI embedding model, with an offline fallback for demos."],
  ["bis", "A database that stores vectors", "PostgreSQL with pgvector stores document chunks beside their embeddings."],
  ["bis", "Testing an AI system", "A benchmark of 50 questions measures retrieval precision, recall, citations, hallucination and speed. Evaluation and testing use pytest."],
  ["bis", "Reading the documents", "The ingestion pipeline extracts text from PDF files and web pages, cleans it and splits it into chunks."],
  ["bis", "Rules beside the model", "Fixed compliance rules are handled by ordinary code, not left to the language model (LLM)."],
  ["bis", "The backend", "A Python API built with FastAPI, Pydantic and SQLAlchemy, packaged with Docker for deployment."],
  ["bis", "The frontend", "The interface is made with Next.js, React, TypeScript and Tailwind CSS."],
  ["bis", "Smart India Hackathon 2026", "My hackathon team built BIS Standards Copilot for Smart India Hackathon 2026, to help manufacturers find the Indian standards they must follow."],
  ["buildrush", "Websites in 30 minutes", "BuildRush is a website builder competition made for Technova 2026. Choose a template, edit it in the browser and submit."],
  ["buildrush", "A clock you can't cheat", "The countdown timer saves its start time, so refreshing the page doesn't reset the 30 minutes."],
  ["buildrush", "Live scores", "Judges score each entry and a leaderboard ranks them. Supabase stores the data."],
  ["timetable", "Finding clashes", "The timetable engine detects conflicts when a room, teacher or class is booked twice at the same time."],
  ["timetable", "Fixing clashes with graph colouring", "Classes become points in a graph, clashes become lines, and a greedy graph colouring algorithm gives neighbours different time slots."],
  ["timetable", "Fast code where it matters", "The clash engine is written in C++ for performance and called from a Node.js server."],
];
