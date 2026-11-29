const result = document.querySelector("#result");

function load(file, render) {
    // 1. Create an XMLHttpRequest and open an asynchronous GET.
    // 2. On completion, check readyState and status.
    // 3. Pass responseText to render, then send the request.
}

document.querySelector("#load-text").onclick = () =>
    load("message.txt", text => { result.textContent = text; });

document.querySelector("#load-json").onclick = () =>
    load("student.json", text => {
        // Parse the JSON and display the student's name and grade.
    });
