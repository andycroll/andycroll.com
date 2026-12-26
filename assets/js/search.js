const RESULT_LIMIT = 20;

const form = document.querySelector("[data-search-form]");
const input = document.querySelector("[data-search-input]");
const status = document.querySelector("[data-search-status]");
const list = document.querySelector("[data-search-results]");

const pagefind = await import("/pagefind/pagefind.js");
pagefind.init();

function renderResult(data) {
  const item = document.createElement("li");
  item.className = "mb-6";

  const link = document.createElement("a");
  link.href = data.url;
  link.textContent = data.meta.title;
  link.className = "font-serif text-lg underline decoration-red-700 dark:decoration-red-500 underline-offset-4 hover:text-red-800 dark:hover:text-red-400";
  item.append(link);

  if (data.meta.date) {
    const date = document.createElement("small");
    date.textContent = data.meta.date;
    date.className = "block text-gray-500 dark:text-gray-400";
    item.append(date);
  }

  const excerpt = document.createElement("p");
  excerpt.className = "mt-1 text-stone-700 dark:text-stone-300";
  // Pagefind encodes the page text; the only markup is its own <mark>.
  excerpt.innerHTML = data.excerpt;
  item.append(excerpt);

  return item;
}

async function runSearch(term) {
  const url = new URL(location.href);
  if (term) {
    url.searchParams.set("q", term);
  } else {
    url.searchParams.delete("q");
  }
  history.replaceState(null, "", url);

  if (!term) {
    list.replaceChildren();
    status.textContent = "";
    return;
  }

  const search = await pagefind.debouncedSearch(term);
  if (search === null) return;

  const results = await Promise.all(search.results.slice(0, RESULT_LIMIT).map((result) => result.data()));
  list.replaceChildren(...results.map(renderResult));

  const count = search.results.length;
  status.textContent = count === 0 ? `No articles match “${term}”.` : `${count} article${count === 1 ? "" : "s"} match “${term}”.`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  runSearch(input.value.trim());
});

input.addEventListener("input", () => runSearch(input.value.trim()));

const initial = new URLSearchParams(location.search).get("q");
if (initial) {
  input.value = initial;
  runSearch(initial);
}
input.focus();
