async function logout(){
    const res = await fetch("/logout", {
        method: "POST",
        credentials: "include"
    });
    if (res.status === 200){
        location.href="/login_page";
    }
}

async function settings(){
    const res = await fetch("/get_settings", {
        credentials: "include",
    });
    const settings = await res.json();
    console.log(settings);

    const overlay = document.getElementById("overlay")
    const botAPI = document.getElementById("bot-api")
    const displayName = document.getElementById("display-name")
    const timezone = document.getElementById("time-zone")
    botAPI.value = settings.bot_api;
    displayName.value = settings.display_name;
    timezone.value = settings.timezone;
    overlay.style.display = "flex";
    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) {
            overlay.style.display = "none"
        }
    });
}

async function saveSettings(){
    const botAPI = document.getElementById("bot-api").value;
    const displayName = document.getElementById("display-name").value;
    const timezone = document.getElementById("time-zone").value;
    const errorBox = document.getElementById("error-box")
    console.log(botAPI);
    console.log(displayName);
    console.log(timezone);
    const res = await fetch("/save_settings", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        credentials: "include",
        body: JSON.stringify({ botAPI, displayName, timezone }),
    });
    const data = await res.json();
    if (res.status !== 200){

        errorBox.style.display = "block";
        errorBox.innerHTML = `<p>${data.message}</p>`
    }
    if (res.status === 200){
        errorBox.style.display = "block";
        errorBox.innerHTML = `<p>${data.message}</p>`
    }
}