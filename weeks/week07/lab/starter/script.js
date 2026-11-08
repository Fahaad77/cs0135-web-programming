const form = document.querySelector("#calculator");
const message = document.querySelector("#message");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  message.textContent = "Complete the calculation.";
});
