import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBRjk58J2lcKvZMEweqxPJu6CB_RWFK5Aw",
    authDomain: "roeverquiz.firebaseapp.com",
    databaseURL: "https://roeverquiz-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "roeverquiz",
    storageBucket: "roeverquiz.firebasestorage.app",
    messagingSenderId: "591295790500",
    appId: "1:591295790500:web:76f32dca34257e5d205531",
    measurementId: "G-1W5JFBF5MT"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Export services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
