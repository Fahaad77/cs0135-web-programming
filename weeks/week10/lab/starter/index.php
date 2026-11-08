<?php
session_start();
$errors = [];
$name = "";
$email = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $name = trim(filter_input(INPUT_POST, "name", FILTER_UNSAFE_RAW) ?? "");
    $email = trim(filter_input(INPUT_POST, "email", FILTER_UNSAFE_RAW) ?? "");
}
?><!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>PHP Registration</title><link rel="stylesheet" href="styles.css"></head>
<body><main class="page"><p class="eyebrow">Week 10 lab</p><h1>Registration</h1><form method="post"><label for="name">Name</label><input id="name" name="name" value="<?= htmlspecialchars($name, ENT_QUOTES, "UTF-8") ?>"><label for="email">Email</label><input id="email" name="email" type="email" value="<?= htmlspecialchars($email, ENT_QUOTES, "UTF-8") ?>"><button type="submit">Submit</button></form><p id="message" role="status">Complete the validation.</p></main></body>
</html>
