function searchStudent() {
    const id =
        document.getElementById("studentId").value;
    const result =
        document.getElementById("studentResult");
    const xhr = new XMLHttpRequest();
    xhr.open("GET", "students.json", true);
    xhr.onreadystatechange = function() {
        if (xhr.readyState === 4) {
            if (xhr.status === 200) {
                const students =
                    JSON.parse(xhr.responseText);
                const student =
                    students.find(s => s.id === id);
                if (student) {
                    result.textContent =
                        student.name + " | " +
                        student.program + " | Grade: " +
                        student.grade;
                } else {
                    result.textContent =
                        "Student not found.";
                }
            } else {
                result.textContent =
                    "Unable to retrieve student data.";
            }
        }
    };
    xhr.send();
}

document.getElementById("lookup").addEventListener("submit", event => {
    event.preventDefault();
    searchStudent();
});
