// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, signInWithCustomToken } from "firebase/auth";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries
//
// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyABIT0Afsu8bgXj1Yza8eIlwaFnnjYNiHQ",
  authDomain: "music-g-649ea.firebaseapp.com",
  projectId: "music-g-649ea",
  databaseURL: "https://music-g-649ea-default-rtdb.asia-southeast1.firebasedatabase.app/",
  storageBucket: "music-g-649ea.appspot.com",
  messagingSenderId: "767460951414",
  appId: "1:767460951414:web:7eb4b835f04f4caf442657",
  measurementId: "G-NB16DCLZSZ"
};


// const firebaseConfig = {
//   apiKey: "AIzaSyD-xdvK4rbjAXbaZh85suOqn9rXRRbuOtc",
//   authDomain: "logingo-4d97c.firebaseapp.com",
//   projectId: "logingo-4d97c",
//   storageBucket: "logingo-4d97c.appspot.com",
//   messagingSenderId: "646989480913",
//   appId: "1:646989480913:web:ea6572aac0f2dd355916f0"
// };

// Initialize Firebase
const app = initializeApp(firebaseConfig);  // Initialize Firebase app with configuration
const auth = getAuth(app);            // Get a reference to Firebase Authentication


export { app, auth, signInWithCustomToken };
