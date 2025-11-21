import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { getStorage, ref, uploadString, getDownloadURL } from 'firebase/storage';
import { Session, GeneratedImage } from '../types';

// TODO: PASTE YOUR FIREBASE CONFIG HERE
// 1. Go to console.firebase.google.com
// 2. Create a project -> Add Web App
// 3. Copy the config object below
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.firebasestorage.app",
  messagingSenderId: "...",
  appId: "..."
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

/**
 * Uploads a base64 string to Firebase Storage and returns the public download URL.
 * If the input is already a URL (starts with http), it returns it as is.
 */
const uploadImage = async (sessionId: string, imageName: string, dataUrl: string | null): Promise<string | null> => {
  if (!dataUrl) return null;
  
  // If it's already a remote URL, don't re-upload
  if (dataUrl.startsWith('http')) {
    return dataUrl;
  }

  try {
    // Create a reference to 'sessions/<sessionId>/<imageName>.jpg'
    const storageRef = ref(storage, `sessions/${sessionId}/${imageName}.jpg`);
    
    // Upload the base64 string
    // Note: We assume dataUrl is in format "data:image/jpeg;base64,..."
    await uploadString(storageRef, dataUrl, 'data_url');
    
    // Get the download URL
    return await getDownloadURL(storageRef);
  } catch (error) {
    console.error(`Error uploading ${imageName}:`, error);
    return null;
  }
};

export const saveSessionToCloud = async (session: Session): Promise<Session> => {
  try {
    // 1. Upload Original Image
    const originalImageUrl = await uploadImage(session.id, 'original', session.originalImage);
    
    // 2. Upload Generated Images
    // We map over them to handle uploads in parallel
    const updatedGeneratedImages = await Promise.all(
      session.generatedImages.map(async (img) => {
        if (img.imageUrl) {
          const url = await uploadImage(session.id, `style_${img.styleId}`, img.imageUrl);
          return { ...img, imageUrl: url };
        }
        return img;
      })
    );

    // 3. Construct the data object to save to Firestore
    // We explicitly update the session object with the new Cloud URLs
    const cloudSession: Session = {
      ...session,
      originalImage: originalImageUrl,
      generatedImages: updatedGeneratedImages
    };

    // 4. Save Metadata to Firestore
    await setDoc(doc(db, "sessions", session.id), cloudSession);
    
    return cloudSession;
  } catch (error) {
    console.error("Error saving session to cloud:", error);
    throw error;
  }
};

export const getSessionFromCloud = async (id: string): Promise<Session | undefined> => {
  try {
    const docRef = doc(db, "sessions", id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return docSnap.data() as Session;
    } else {
      return undefined;
    }
  } catch (error) {
    console.error("Error fetching session:", error);
    return undefined;
  }
};

export const getRecentSessionsFromCloud = async (limitCount = 10): Promise<Session[]> => {
  try {
    const sessionsRef = collection(db, "sessions");
    const q = query(sessionsRef, orderBy("timestamp", "desc"), limit(limitCount));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => doc.data() as Session);
  } catch (error) {
    console.error("Error fetching recent sessions:", error);
    return [];
  }
};
