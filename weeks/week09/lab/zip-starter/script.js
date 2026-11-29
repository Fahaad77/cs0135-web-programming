const form = document.querySelector("#lookup");
const output = document.querySelector("#result");

form.addEventListener("submit", event => {
    event.preventDefault();
    const zip = document.querySelector("#zip").value.trim();
    // Validate five digits, then request locations.json with XMLHttpRequest.
    // Parse the successful response and display matching city and state.
});
