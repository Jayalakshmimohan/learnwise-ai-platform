const body = document.body;
const menuToggle = document.querySelector(".menu-toggle");
const navPanel = document.querySelector("#navPanel");
const themeToggle = document.querySelector(".theme-toggle");
const chips = document.querySelectorAll(".chip");
const searchInput = document.querySelector("#courseSearch");
const courseCards = document.querySelectorAll(".course-card");
const emptyState = document.querySelector("#emptyState");
const presetQuestion = document.querySelector("#presetQuestion");
const chatWindow = document.querySelector("#chatWindow");

let activeCategory = "All";

// Opens and closes the mobile navigation menu.
function toggleMenu() {
  const isOpen = navPanel.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
}

// Switches between light and dark themes.
function toggleTheme() {
  body.classList.toggle("dark");
}

// Applies category and text search filters together.
function filterCourses() {
  const query = searchInput.value.trim().toLowerCase();
  let visibleCount = 0;

  courseCards.forEach((card) => {
    const category = card.dataset.category;
    const title = card.dataset.title.toLowerCase();
    const matchesCategory = activeCategory === "All" || category === activeCategory;
    const matchesSearch = title.includes(query);
    const shouldShow = matchesCategory && matchesSearch;

    card.hidden = !shouldShow;
    if (shouldShow) visibleCount += 1;
  });

  emptyState.hidden = visibleCount > 0;
}

// Updates the active chip and refreshes course results.
function selectCategory(event) {
  chips.forEach((chip) => chip.classList.remove("active"));
  event.currentTarget.classList.add("active");
  activeCategory = event.currentTarget.dataset.filter;
  filterCourses();
}

// Adds a message bubble to the chat window.
function addMessage(text, sender) {
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${sender}`;
  bubble.innerHTML = text;
  chatWindow.appendChild(bubble);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return bubble;
}

// Shows a short typing animation before the AI answer.
function showTyping() {
  return addMessage('<span class="typing"><span></span><span></span><span></span></span>', "bot");
}

// Runs the preset Spring Boot roadmap demo.
function answerSpringBootQuestion() {
  const question = "How do I become a Spring Boot developer?";
  const roadmap = `
    <strong>Spring Boot roadmap:</strong>
    <ol>
      <li>Learn Java core: OOP, collections, exceptions, streams, and basic concurrency.</li>
      <li>Understand web basics: HTTP methods, status codes, JSON, REST, and API testing.</li>
      <li>Build Spring fundamentals: dependency injection, beans, configuration, and profiles.</li>
      <li>Create REST APIs with Spring Boot controllers, services, DTOs, and validation.</li>
      <li>Connect a database using Spring Data JPA, SQL, transactions, and migrations.</li>
      <li>Add security with authentication, authorization, password hashing, and JWT basics.</li>
      <li>Write tests with JUnit, Mockito, and integration tests for repositories and APIs.</li>
      <li>Ship a portfolio project with Docker, documentation, logging, and deployment notes.</li>
    </ol>
  `;

  presetQuestion.disabled = true;
  addMessage(question, "user");
  const typingBubble = showTyping();

  setTimeout(() => {
    typingBubble.remove();
    addMessage(roadmap, "bot");
    presetQuestion.disabled = false;
  }, 900);
}

menuToggle.addEventListener("click", toggleMenu);
themeToggle.addEventListener("click", toggleTheme);
chips.forEach((chip) => chip.addEventListener("click", selectCategory));
searchInput.addEventListener("input", filterCourses);
presetQuestion.addEventListener("click", answerSpringBootQuestion);

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navPanel.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});
