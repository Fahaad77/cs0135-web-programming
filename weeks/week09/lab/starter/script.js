const status = document.querySelector("#status");
const loadButton = document.querySelector("#load");
const retryButton = document.querySelector("#retry");
const list = document.querySelector("#topics");

async function loadTopics() {
  status.textContent = "Complete the loading flow.";
}

loadButton.addEventListener("click", loadTopics);
retryButton.addEventListener("click", loadTopics);
