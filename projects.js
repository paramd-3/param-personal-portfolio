const projectList = document.querySelector("#project-list");
const projectStatus = document.querySelector("#projects-status");

function parseProjects(markdown) {
  const entries = [];
  let current = null;

  markdown.split(/\r?\n/).forEach((line, index) => {
    if (!line.startsWith("## ")) {
      if (current) current.lines.push(line);
      return;
    }

    if (current) entries.push(current);
    const heading = line.match(/^## \[([^\]]+)\]\(([^)\s]+)\)$/);
    if (!heading) {
      throw new Error(`Invalid project heading on line ${index + 1}. Use ## [Title](path/to/page.html).`);
    }
    current = { title: heading[1].trim(), href: heading[2], lines: [] };
  });

  if (current) entries.push(current);
  return entries.map(({ title, href, lines }) => {
    const paragraphs = lines.join("\n").trim().split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean);
    const category = paragraphs.shift()?.replace(/^\*\*(.*)\*\*$/, "$1").trim();
    const description = paragraphs.shift()?.replace(/\s*\n\s*/g, " ").trim();

    if (!title || !category || !description) {
      throw new Error(`Project "${title || "untitled"}" needs a category and a short description.`);
    }

    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol)) {
      throw new Error(`Project "${title}" must link to a page on this site.`);
    }

    return { title, category, description, href: url.href };
  });
}

function createProjectCard(project, index) {
  const card = document.createElement("a");
  card.className = "project-card";
  card.href = project.href;
  card.style.setProperty("--card-index", index);

  const art = document.createElement("div");
  art.className = `project-art project-art-${(index % 3) + 1}`;
  art.setAttribute("aria-hidden", "true");

  const number = document.createElement("span");
  number.className = "cover-number";
  number.textContent = String(index + 1).padStart(2, "0");

  const title = document.createElement("span");
  title.className = "cover-title";
  title.textContent = project.title;

  const caption = document.createElement("span");
  caption.className = "cover-caption";
  caption.textContent = "Selected work";
  art.append(number, title, caption);

  const meta = document.createElement("div");
  meta.className = "project-meta";
  const metaIndex = document.createElement("span");
  metaIndex.textContent = `${String(index + 1).padStart(2, "0")} / Project`;
  const category = document.createElement("span");
  category.textContent = project.category;
  meta.append(metaIndex, category);

  const heading = document.createElement("h3");
  heading.append(document.createTextNode(project.title));
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  heading.append(arrow);

  const description = document.createElement("p");
  description.textContent = project.description;
  card.append(art, meta, heading, description);
  return card;
}

async function loadProjects() {
  const response = await fetch("projects.md");
  if (!response.ok) {
    throw new Error(`Could not load projects.md (HTTP ${response.status}).`);
  }

  const projects = parseProjects(await response.text());
  if (projects.length === 0) {
    throw new Error("No project entries found. Add one using the format in projects.md.");
  }

  projectList.replaceChildren(...projects.map(createProjectCard));
  projectStatus.hidden = true;
}

loadProjects().catch((error) => {
  projectStatus.textContent = `Projects could not be displayed: ${error.message}`;
});
