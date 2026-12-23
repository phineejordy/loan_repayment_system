import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBeXPEMBacRtWgoSdj_1mamfKnnVF2Iwlk",
  authDomain: "salcraloan-30aed.firebaseapp.com",
  projectId: "salcraloan-30aed",
  storageBucket: "salcraloan-30aed.firebasestorage.app",
  messagingSenderId: "205879581582",
  appId: "1:205879581582:web:a9df1455c4611541e2e2df",
  measurementId: "G-W3JWV9TMNR"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
