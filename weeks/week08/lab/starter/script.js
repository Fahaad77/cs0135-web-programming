const topics = [
  { title: "HTML", status: "complete" },
  { title: "CSS", status: "complete" }
];

const students = [
  { name: "Sara", mark: 80 },
  { name: "Omar", mark: 55 },
  { name: "Lina", mark: 70 }
];

const list = document.querySelector("#topics");
const status = document.querySelector("#status");
const form = document.querySelector("#topic-form");

function renderTopics(items) {
  list.replaceChildren();
  items.forEach((topic) => {
    const item = document.createElement("li");
    item.textContent = topic.title + " - " + topic.status;
    list.append(item);
  });
}

renderTopics(topics);

// Delivered student practice:
// print names, filter marks >= 60, map marks +5, and find one named student.
// Add your solution below without changing the original students array.

form.addEventListener("submit", (event) => {
  event.preventDefault();
  status.textContent = "Complete the validation and add-topic behavior.";
});
