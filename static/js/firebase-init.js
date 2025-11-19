import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCFQP4P42XwrbAsrR-yZa9Yq3sH8fEy4qg",
  authDomain: "hedge-machine.firebaseapp.com",
  databaseURL: "https://hedge-machine-default-rtdb.firebaseio.com",
  projectId: "hedge-machine",
  storageBucket: "hedge-machine.firebasestorage.app",
  messagingSenderId: "260607172694",
  appId: "1:260607172694:web:42ab3630a6f472faa21bf7",
  measurementId: "G-W1JYBGX54E"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

export { app, auth, db };
