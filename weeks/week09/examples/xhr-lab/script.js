const result = document.querySelector("#result");
let activeRequest;

function load(file, render) {
    activeRequest?.abort();
    const xhr = new XMLHttpRequest();
    activeRequest = xhr;
    result.textContent = "Loading…";
    xhr.open("GET", file, true);
    xhr.onreadystatechange = () => {
        if (xhr.readyState !== 4 || xhr !== activeRequest) return;
        if (xhr.status !== 200) {
            result.textContent = xhr.status ? "HTTP " + xhr.status : "Network error.";
            return;
        }
        try {
            render(xhr.responseText);
        } catch {
            result.textContent = "Invalid response.";
        }
    };
    xhr.send();
}

document.querySelector("#load-text").onclick = () =>
    load("message.txt", text => { result.textContent = text.trim(); });

document.querySelector("#load-json").onclick = () =>
    load("student.json", text => {
        const student = JSON.parse(text);
        result.textContent = student.name + " · Grade " + student.grade;
    });
