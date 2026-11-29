const form = document.querySelector("#lookup");
const output = document.querySelector("#result");
let currentRequest;
form.addEventListener("submit", event => {
    event.preventDefault();
    currentRequest?.abort();
    const zip = document.querySelector("#zip").value.trim();
    if (!/^\d{5}$/.test(zip)) {
        output.textContent = "Enter exactly five digits.";
        return;
    }
    output.textContent = "Loading…";
    const xhr = new XMLHttpRequest();
    currentRequest = xhr;
    xhr.open("GET", "locations.json", true);
    xhr.onload = () => {
        if (xhr.status !== 200) {
            output.textContent = "Unable to retrieve ZIP data.";
            return;
        }
        const locations = JSON.parse(xhr.responseText);
        const location = Object.hasOwn(locations, zip) ? locations[zip] : null;
        output.textContent = location ? location.city + ", " + location.state : "ZIP not found.";
    };
    xhr.onerror = () => {
        output.textContent = "Network error. Try again.";
    };
    xhr.send();
});
