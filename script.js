// Firebase configuration details
const firebaseConfig = {
  apiKey: "AIzaSyB0WxQ3-tBchbC_-3d2RIpDLi9pmzLMEDU",
  authDomain: "the-wolf-chat-2--0.firebaseapp.com",
  projectId: "the-wolf-chat-2--0",
  storageBucket: "the-wolf-chat-2--0.firebasestorage.app",
  messagingSenderId: "651239544524",
  appId: "1:651239544524:web:9e8d096ef9a9ee16eb1469"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

let currentUsername = "";
let userChatColor = "";
let isInitialLoad = true;
let authMode = "signup";
let currentRoom = "public"; 

window.addEventListener("load", function() {
  const savedUser = localStorage.getItem("wolf_chat_username");
  const savedColor = localStorage.getItem("wolf_chat_color");
  
  if (savedUser && savedColor) {
    currentUsername = savedUser;
    userChatColor = savedColor;
    
    document.getElementById("auth-container").style.display = "none";
    document.getElementById("loading-screen").style.display = "block";
    startProgressBar();
  }
});

function toggleAuthMode() {
  const title = document.getElementById("auth-title");
  const setupFields = document.getElementById("profile-setup-fields");
  const submitBtn = document.getElementById("auth-primary-btn");
  const toggleText = document.getElementById("auth-toggle-text");
  
  if (authMode === "signup") {
    authMode = "login";
    title.innerText = "Log In to Pack";
    setupFields.style.display = "none";
    submitBtn.innerText = "Log In";
    toggleText.innerText = "Need an account? Sign Up";
  } else {
    authMode = "signup";
    title.innerText = "Create Pack Profile";
    setupFields.style.display = "block";
    submitBtn.innerText = "Sign Up & Join";
    toggleText.innerText = "Already have an account? Log In";
  }
}

function handleAuthSubmit() {
  const userIn = document.getElementById("username").value.trim();
  const passIn = document.getElementById("password").value.trim();
  const selectedColor = document.getElementById("color-picker").value;
  
  if (userIn === "" || passIn === "") {
    alert("Please completely fill out the form credentials.");
    return;
  }

  if (authMode === "signup") {
    database.ref("registered_profiles/" + userIn).once("value", (snapshot) => {
      if (snapshot.exists()) {
        alert("This username is already taken!");
      } else {
        database.ref("registered_profiles/" + userIn).set({
          password: passIn,
          color: selectedColor
        }).then(() => {
          localStorage.setItem("wolf_chat_username", userIn);
          localStorage.setItem("wolf_chat_color", selectedColor);
          currentUsername = userIn;
          userChatColor = selectedColor;
          proceedToLoading();
        });
      }
    });
  } else {
    database.ref("registered_profiles/" + userIn).once("value", (snapshot) => {
      const accountData = snapshot.val();
      if (snapshot.exists() && accountData.password === passIn) {
        localStorage.setItem("wolf_chat_username", userIn);
        localStorage.setItem("wolf_chat_color", accountData.color);
        currentUsername = userIn;
        userChatColor = accountData.color;
        proceedToLoading();
      } else {
        alert("Invalid username or password match.");
      }
    });
  }
}

function proceedToLoading() {
  database.ref("active_users/" + currentUsername).set({
    color: userChatColor
  });
  document.getElementById("auth-container").style.display = "none";
  document.getElementById("loading-screen").style.display = "block";
  startProgressBar();
}

function logout() {
  if (confirm("Are you sure you want to log out?")) {
    if (currentUsername !== "") {
      database.ref("active_users/" + currentUsername).remove();
    }
    localStorage.clear();
    window.location.reload();
  }
}

function startProgressBar() {
  const progressBar = document.getElementById("progress-bar");
  let width = 0;
  
  const interval = setInterval(() => {
    if (width >= 100) {
      clearInterval(interval);
      
      document.getElementById("loading-screen").style.display = "none";
      document.getElementById("chat-container").style.display = "flex";
      document.getElementById("user-display").innerText = "🐺: " + currentUsername;
      
      if (currentUsername.toLowerCase() === "thlompho" || currentUsername.toLowerCase() === "ts") {
        document.getElementById("admin-panel").style.display = "block";
      }
      
      database.ref("system_alerts").push({
        message: currentUsername + " joined the pack!"
      });
      
      listenForMessages();
      listenForAlerts();
      listenForUserCount(); 
      
      setTimeout(() => { isInitialLoad = false; }, 1500);
    } else {
      width += 1.43; 
      progressBar.style.width = width + "%";
    }
  }, 100);
}

function listenForUserCount() {
  database.ref("active_users").on("value", (snapshot) => {
    const usersObj = snapshot.val();
    const listContainer = document.getElementById("active-users-list");
    listContainer.innerHTML = ""; 
    
    let count = 0;
    if (usersObj) {
      Object.keys(usersObj).forEach((name) => {
        count++;
        if (name !== currentUsername) {
          const userDiv = document.createElement("div");
          userDiv.classList.add("online-user");
          userDiv.id = "user-item-" + name;
          userDiv.style.borderLeftColor = usersObj[name].color || '#39ff14';
          userDiv.innerText = "💬 " + name;
          
          userDiv.onclick = function() { switchToPrivateDM(name); };
          listContainer.appendChild(userDiv);
        }
      });
    }
    document.getElementById("user-counter").innerText = "Online: " + (count - 1);
  });
}

function switchToPrivateDM(targetUser) {
  database.ref("messages/" + currentRoom).off();
  document.getElementById("messages").innerHTML = "";
  
  document.getElementById("public-room-btn").classList.remove("active-room");
  const onlineItems = document.querySelectorAll(".online-user");
  onlineItems.forEach(el => el.classList.remove("active-room"));
  document.getElementById("user-item-" + targetUser).classList.add("active-room");

  const sortedNames = [currentUsername, targetUser].sort();
  currentRoom = "private_" + sortedNames[0] + "_" + sortedNames[1];
  
  document.getElementById("current-room-display").innerText = "🔒 DM: " + targetUser;
  
  isInitialLoad = true;
  listenForMessages();
  setTimeout(() => { isInitialLoad = false; }, 1000);
}

function switchToPublicChannel() {
  database.ref("messages/" + currentRoom).off();
  document.getElementById("messages").innerHTML = "";
  
  document.getElementById("public-room-btn").classList.add("active-room");
  const onlineItems = document.querySelectorAll(".online-user");
  onlineItems.forEach(el => el.classList.remove("active-room"));
  
  currentRoom = "public";
  document.getElementById("current-room-display").innerText = "Room: Public Channel";
  
  isInitialLoad = true;
  listenForMessages();
  setTimeout(() => { isInitialLoad = false; }, 1000);
}

function sendMessage() {
  const msgInput = document.getElementById("msg-input");
  const text = msgInput.value.trim();
  
  if (text !== "") {
    database.ref("messages/" + currentRoom).push({
      username: currentUsername,
      message: text,
      color: userChatColor,
      timestamp: Date.now()
    });
    msgInput.value = "";
  }
}

function listenForMessages() {
  database.ref("messages/" + currentRoom).on("child_added", (snapshot) => {
    const data = snapshot.val();
    const timeString = data.timestamp ? new Date(data.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "";
    
    let displayContent = data.message;
    if (data.message.match(/\.(jpeg|jpg|gif|png)$/) != null || data.message.startsWith("https://images.unsplash.com")) {
      displayContent = `<img src="${data.message}" class="chat-img" alt="shared image">`;
    }
    
    const msgDiv = document.createElement("div");
    msgDiv.classList.add("msg");
    
    msgDiv.innerHTML = `
      <div class="msg-header">
        <strong style="color: ${data.color || '#39ff14'}">${data.username}</strong>
        <span class="msg-time">${timeString}</span>
      </div>
      <div>${displayContent}</div>
    `;
    
    const messagesBox = document.getElementById("messages");
    messagesBox.appendChild(msgDiv);
    messagesBox.scrollTop = messagesBox.scrollHeight;
    
    if (!isInitialLoad) {
      const sound = document.getElementById("notif-sound");
      if(sound) {
        sound.currentTime = 0;
        sound.play().catch(e => console.log("Audio waiting for user gesture"));
      }
    }
  });

  database.ref("messages/" + currentRoom).on("value", (snapshot) => {
    if (!snapshot.exists()) {
      document.getElementById("messages").innerHTML = "";
    }
  });
}

function clearChatData() {
  if (confirm("Are you sure you want to clear history for this specific active room?")) {
    database.ref("messages/" + currentRoom).remove();
  }
}

function listenForAlerts() {
  database.ref("system_alerts").on("child_added", (snapshot) => {
    const data = snapshot.val();
    const statusBox = document.getElementById("status-msg");
    statusBox.innerText = data.message;
    setTimeout(() => { statusBox.innerText = ""; }, 4000);
  });
}

document.addEventListener("keypress", function(e) {
  if (e.key === 'Enter') {
    const msgInput = document.getElementById("msg-input");
    if (document.activeElement === msgInput) {
      sendMessage();
    }
  }
});

window.addEventListener("beforeunload", function () {
  if (currentUsername !== "") {
    database.ref("active_users/" + currentUsername).remove();
  }
});